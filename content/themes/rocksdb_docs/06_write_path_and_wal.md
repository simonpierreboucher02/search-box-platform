# RocksDB
## 6. The Write Path and Write-Ahead Log

This chapter traces a write from the moment your application calls `Put` until it is durably stored, focusing on the **Write-Ahead Log (WAL)**, **group commit**, durability options, and recovery. Understanding the write path is essential for reasoning about durability, throughput, and crash behavior.

### Anatomy of a Write

When you call `Put`, `Delete`, `Merge`, or `Write(batch)`, RocksDB does the following:

1. The operation is encoded into a **WriteBatch** (a single `Put` becomes a one-entry batch internally).
2. The batch joins a **write group** managed by the **WriteThread** coordinator.
3. One thread in the group becomes the **leader** (group commit).
4. The leader **appends the combined batches to the WAL** on disk.
5. The leader (and/or helper threads) **insert the entries into the active memtable**.
6. Each write is assigned a monotonically increasing **sequence number**.
7. Control returns to the callers; the write is now visible to subsequent reads.

```
   Thread A ─┐
   Thread B ─┼─► WriteThread group ─► leader: WAL append ─► memtable insert ─► done
   Thread C ─┘        (group commit)
```

### The Write-Ahead Log (WAL)

The **WAL** is an on-disk, append-only log of every write, recorded **before** the write is acknowledged. Its sole purpose is **durability and crash recovery**: the memtable lives in volatile RAM, so without a WAL any writes not yet flushed to SST files would be lost on a crash.

- WAL files are written **sequentially**, which is fast even on spinning disks.
- Each database (across all column families) shares the WAL, enabling atomic cross-CF batches.
- After a memtable is flushed to an SST file, the WAL segment covering it can be **deleted or archived**.

### Group Commit (Write Batching)

Multiple concurrent writers do not each pay the full cost of a WAL write. RocksDB's **group commit** elects one **leader** that writes the WAL for the whole group in a single I/O, dramatically improving throughput under concurrency. This is automatic; you benefit simply by writing from multiple threads or by using larger `WriteBatch` objects.

### Durability: WriteOptions

The durability of a write is controlled by **`WriteOptions`**:

```cpp
rocksdb::WriteOptions wo;

wo.sync = false;        // default: rely on OS to flush WAL to disk eventually
wo.sync = true;         // fsync/fdatasync the WAL before returning (durable)

wo.disableWAL = false;  // default: write to WAL (recoverable)
wo.disableWAL = true;   // SKIP the WAL: fastest, but data lost on crash
```

| Setting                    | Durability                                  | Speed   |
|----------------------------|---------------------------------------------|---------|
| `sync=false, WAL on`       | Survives process crash; may lose recent writes on OS/power loss | Fast |
| `sync=true,  WAL on`       | Survives power loss (fsync'd)               | Slowest |
| `disableWAL=true`          | No crash recovery for these writes          | Fastest |

> **`disableWAL=true`** is appropriate only for data you can fully rebuild (e.g., a rebuildable cache, or bulk loads you can replay). Combine bulk loads with an explicit `Flush()` afterward.

### WAL Recovery Modes

On open, RocksDB **replays** any WAL files whose data was not yet flushed, reconstructing the memtable. The behavior when the tail of a WAL is corrupt (common after a crash mid-write) is governed by **`DBOptions::wal_recovery_mode`**:

| Mode                                | Behavior                                                  |
|-------------------------------------|----------------------------------------------------------|
| `kTolerateCorruptedTailRecords`     | (default) Ignore a corrupt record at the very end of the WAL |
| `kAbsoluteConsistency`              | Fail to open if **any** corruption is present            |
| `kPointInTimeRecovery`             | Replay up to the first corruption, then stop (consistent point) |
| `kSkipAnyCorruptedRecords`          | Skip all corrupt records (may lose data; most permissive)|

`kPointInTimeRecovery` is a common production choice: it recovers a consistent prefix and tolerates a torn final write.

### Controlling WAL Lifetime and Size

```cpp
rocksdb::DBOptions dbo;
dbo.max_total_wal_size = 1 << 30;  // 1 GB: trigger flushes to cap WAL growth
dbo.WAL_ttl_seconds = 0;           // 0 = delete WAL ASAP; >0 = archive for N secs
dbo.WAL_size_limit_MB = 0;         // cap on archived WAL size
dbo.wal_dir = "/fast/disk/wal";    // place WAL on a separate (often faster) device
```

- **`max_total_wal_size`**: when total WAL exceeds this, RocksDB flushes the column families holding the oldest data so the WAL can be trimmed. This prevents a rarely-flushed CF from pinning WALs indefinitely.
- **`wal_dir`**: putting the WAL on a separate device isolates sequential WAL writes from random SST I/O.
- **WAL archival** (`WAL_ttl_seconds > 0`) keeps old WAL files, which is required for some replication and point-in-time recovery schemes.

### Manual Flush and Sync

```cpp
db->FlushWAL(true /*sync*/);                 // flush + fsync the WAL buffer
db->Flush(rocksdb::FlushOptions());          // force memtable -> SST flush
db->SyncWAL();                               // fsync the WAL without flushing memtable
```

`FlushWAL(true)` is useful when you batch many `sync=false` writes for speed but want a durability checkpoint at the end. `Flush()` forces memtables to SST files (e.g., before backup or shutdown).

### Atomic Flush

By default, column families flush independently. **Atomic flush** (`DBOptions::atomic_flush = true`) makes all column families flush together as a unit, which keeps their on-disk states mutually consistent. This matters when CFs have cross-family invariants enforced via shared WriteBatches.

### Write Stalls and Backpressure

If writes arrive faster than flush and compaction can keep up, RocksDB applies **backpressure** to protect itself:

- **Slowdown (soft limit)**: when pending compaction bytes exceed `soft_pending_compaction_bytes_limit`, or too many L0 files / immutable memtables accumulate, writes are rate-limited.
- **Stop (hard limit)**: when `hard_pending_compaction_bytes_limit` or `level0_stop_writes_trigger` is hit, writes block until the backlog clears.

These are signs the LSM is overloaded; the fix is usually more flush/compaction threads, faster storage, or tuning (see chapters 7-8).

### Java Example

```java
try (WriteOptions wo = new WriteOptions().setSync(true)) {
  db.put(wo, "k".getBytes(), "v".getBytes());   // durable write
}

try (WriteOptions fast = new WriteOptions().setDisableWAL(true)) {
  db.put(fast, "cache:1".getBytes(), "x".getBytes());  // fast, non-durable
}

db.flushWal(true);   // fsync the WAL
```

### Key Takeaways

- A write is appended to the **WAL** before being inserted into the **memtable** and assigned a **sequence number**.
- **Group commit** batches concurrent writers behind one **leader** thread for high throughput.
- **`WriteOptions::sync`** controls fsync durability; **`disableWAL`** trades durability for speed.
- **`wal_recovery_mode`** governs how corrupt WAL tails are handled on open; `kPointInTimeRecovery` is a safe production default.
- Bound WAL growth with **`max_total_wal_size`**; isolate WAL I/O with **`wal_dir`**; archive with `WAL_ttl_seconds`.
- Use **`FlushWAL`/`SyncWAL`/`Flush`** for explicit durability and shutdown checkpoints.
- **Write stalls** are backpressure from an overloaded LSM — address with more threads, faster disks, or tuning.
