# RocksDB
## 10. Production Best Practices

This final chapter consolidates operational guidance for running RocksDB in production: durability and crash safety, memory budgeting, monitoring, capacity planning, common pitfalls, and an operational checklist. RocksDB is powerful but unopinionated — these practices fill the gap between "it works" and "it works reliably at scale."

### Durability Strategy

Decide your durability contract explicitly and configure for it:

- **Maximum durability** (financial, metadata): `WriteOptions::sync = true` (fsync per commit) or batch writes and call `FlushWAL(true)` at commit boundaries. Use `wal_recovery_mode = kPointInTimeRecovery`.
- **Throughput-oriented** (most apps): keep the WAL on, `sync = false`. You may lose a few recent writes on power loss but not on a process crash. Use group commit by writing from many threads.
- **Rebuildable data only** (caches, derived state): `disableWAL = true` for max speed, accepting loss on crash.

```cpp
rocksdb::DBOptions dbo;
dbo.wal_recovery_mode = rocksdb::WALRecoveryMode::kPointInTimeRecovery;
dbo.max_total_wal_size = 1 << 30;       // bound WAL growth
dbo.bytes_per_sync = 1 << 20;           // incremental SST fsync to smooth I/O
dbo.recycle_log_file_num = 4;           // reuse WAL files to reduce fs churn
```

### Memory Budgeting

RocksDB consumes RAM from several pools; size them deliberately rather than letting them grow unbounded:

| Pool                        | Controlled by                                        |
|-----------------------------|------------------------------------------------------|
| **Memtables**               | `write_buffer_size` × `max_write_buffer_number` × CFs |
| **Block cache**             | `NewLRUCache` / `HyperClockCache` size               |
| **Index & filter blocks**   | `cache_index_and_filter_blocks` (charges block cache)|
| **Iterators/pinned blocks** | open iterators and snapshots                          |

Best practice: use **`WriteBufferManager`** to cap total memtable memory across all column families, and account index/filter blocks into the block cache so total memory is bounded by two numbers:

```cpp
auto cache = rocksdb::NewLRUCache(4ULL << 30);   // 4 GB block cache
options.write_buffer_manager =
    std::make_shared<rocksdb::WriteBufferManager>(2ULL << 30, cache); // 2 GB memtables, charged to cache

rocksdb::BlockBasedTableOptions t;
t.block_cache = cache;
t.cache_index_and_filter_blocks = true;
options.table_factory.reset(rocksdb::NewBlockBasedTableFactory(t));
```

A common rule of thumb: **block cache ≈ 1/3 of available RAM**, leaving room for the OS page cache (which holds compressed blocks) and the memtables.

### File Descriptors and max_open_files

Each open SST file uses a file descriptor and holds its index/filter in memory (unless cached). With large datasets this can exhaust FDs.

```cpp
options.max_open_files = -1;   // -1 = keep all open (fast, more FDs/RAM)
// or set a finite cap and raise the OS ulimit accordingly:
options.max_open_files = 50000;
```

- `-1` is fastest but requires a high OS `ulimit -n` and enough RAM for all index/filter blocks.
- A finite value bounds resources at the cost of reopening files; pair with `cache_index_and_filter_blocks = true`.

### Compaction Tuning for Stability

- Choose the **compaction style** to match the workload (chapter 7): leveled for general/read-heavy, universal for write-heavy with disk headroom, FIFO for time-series.
- Enable **`level_compaction_dynamic_level_bytes = true`** for leveled to keep space amplification low.
- Provision enough **`max_background_jobs`** and **`max_subcompactions`** so compaction keeps up and you avoid **write stalls**.
- Use a **rate limiter** (`NewGenericRateLimiter`) to prevent compaction I/O from spiking user-facing latency.

```cpp
options.max_background_jobs = 8;
options.max_subcompactions = 4;
options.level_compaction_dynamic_level_bytes = true;
options.rate_limiter.reset(rocksdb::NewGenericRateLimiter(128 << 20)); // 128 MB/s
```

### Monitoring and Observability

Always enable statistics in production and export them to your metrics system:

```cpp
options.statistics = rocksdb::CreateDBStatistics();
options.stats_dump_period_sec = 600;   // periodic LOG dump
```

Track these signals continuously:

| Metric / property                           | Why it matters                            |
|---------------------------------------------|-------------------------------------------|
| `rocksdb.block-cache-hit` / `-miss`         | Read efficiency; low hit rate → grow cache|
| `rocksdb.bloom-filter-useful`               | Filters skipping files (read amp control) |
| `rocksdb.stall-micros` / slowdown counts    | Write stalls → compaction can't keep up   |
| `rocksdb.compaction-pending` / pending bytes| Compaction backlog                        |
| `rocksdb.num-files-at-levelN`               | LSM shape; many L0 files → tune triggers  |
| `rocksdb.estimate-live-data-size`           | Capacity planning                         |
| `rocksdb.cur-size-all-mem-tables`           | Memtable memory                           |

The **LOG** file in the DB directory records flushes, compactions, stalls, and the effective `OPTIONS-*` — invaluable for postmortems.

### Backup and Recovery Operations

- Run scheduled backups with the **`BackupEngine`** (incremental, deduplicated) or fast local **checkpoints** (chapter 9), with `flush_before_backup = true`.
- **Test restores regularly** — an untested backup is not a backup. Use `VerifyBackup()`.
- Keep a sensible retention with `PurgeOldBackups(N)`.
- For point-in-time recovery, enable WAL archival (`WAL_ttl_seconds > 0`) if your scheme requires replaying WAL beyond the last backup.

### Storage and Filesystem

- Prefer **SSD/NVMe**; RocksDB is designed for low-latency random reads.
- Consider placing the **WAL on a separate device** (`wal_dir`) to isolate sequential WAL writes from random SST I/O.
- Leave **disk headroom**: leveled needs ~10-15%, **universal can transiently need up to 2×** during full compactions — never run a universal-compaction DB near a full disk.
- Use a modern filesystem (ext4/XFS); ensure checksums are on (`paranoid_checks`, block checksums) to catch corruption early.

### Safe Operations

- **Always close the DB** (`delete db` / try-with-resources in Java) so the final flush completes cleanly.
- **Release snapshots and delete iterators promptly** — they pin SST files and inflate space/memory.
- Use **`DestroyColumnFamilyHandle`** after dropping a CF and free `ColumnFamilyHandle`s before closing.
- For bulk loads, use `disableWAL=true` + a final `Flush()`, or the **SstFileWriter** + `IngestExternalFile()` path to add pre-built SST files without going through the memtable.

```cpp
// Bulk ingest pre-built SST files (no memtable, minimal write amplification):
rocksdb::IngestExternalFileOptions ifo;
db->IngestExternalFile({"/data/bulk1.sst", "/data/bulk2.sst"}, ifo);
```

### Common Pitfalls

| Pitfall                                   | Consequence                         | Fix                                              |
|-------------------------------------------|-------------------------------------|--------------------------------------------------|
| Default 32 MB block cache                 | Poor read performance               | Set an explicit cache (~1/3 RAM)                 |
| Long-lived snapshots/iterators            | Space blowup, disk full             | Release/close promptly                           |
| Too few background threads                | Write stalls under load             | Raise `max_background_jobs`/`max_subcompactions` |
| Universal compaction on a near-full disk  | Out-of-disk during compaction       | Keep ≥2× headroom or switch styles               |
| `disableWAL` on durable data              | Data loss on crash                  | Keep WAL on for non-rebuildable data             |
| Rarely-flushed CF pinning WALs            | WAL/disk growth                     | `max_total_wal_size`, periodic flush             |
| Ignoring the LOG / no statistics          | Blind to stalls and corruption      | Enable statistics; ship the LOG                  |

### Production Readiness Checklist

- [ ] Durability contract chosen; `sync`/`disableWAL`/`wal_recovery_mode` set accordingly.
- [ ] Memory bounded via block cache + `WriteBufferManager` + cached index/filters.
- [ ] Compaction style and threads sized; rate limiter configured; dynamic level bytes on.
- [ ] Bloom filters enabled (~10 bits/key); appropriate compression (LZ4 + ZSTD bottommost).
- [ ] `max_open_files` and OS `ulimit -n` aligned.
- [ ] Statistics enabled and exported; LOG collected; alerts on stalls and cache hit rate.
- [ ] Backups scheduled (BackupEngine/checkpoint) **and restores tested**.
- [ ] Disk headroom verified for the chosen compaction style.
- [ ] Clean shutdown path closes the DB and flushes.

### Key Takeaways

- Make the **durability contract explicit** and configure `sync`, `disableWAL`, and `wal_recovery_mode` to match it.
- **Bound memory** with an explicit block cache (~1/3 RAM), a **`WriteBufferManager`**, and cached index/filter blocks.
- Provision **enough compaction threads** and a **rate limiter** to avoid write stalls and latency spikes.
- **Monitor** cache hit rate, bloom usefulness, stalls, and compaction backlog; always collect the **LOG** and **statistics**.
- Run **incremental backups/checkpoints** and **test restores**; ensure adequate **disk headroom** (especially for universal compaction).
- **Release snapshots/iterators**, close the DB cleanly, and use **`IngestExternalFile`** for efficient bulk loads.
- Most production incidents trace back to a small set of pitfalls — the checklist above prevents them.
