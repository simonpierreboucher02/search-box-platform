# Valkey
## 5. Persistence: RDB & AOF

Although Valkey is an in-memory store, it offers two complementary **persistence** mechanisms so data can survive restarts and crashes: **RDB snapshots** and the **AOF (Append-Only File)**. You can use either, both, or neither.

### 5.1 RDB — Point-in-Time Snapshots

**RDB** writes a compact binary snapshot of the entire dataset to a single file (default `dump.rdb`) at configured intervals.

How it works:

1. The parent process **forks** a child.
2. The **child** serializes the dataset to a temp file and atomically renames it.
3. The **parent never performs the disk I/O**, so latency impact is minimal.
4. **Copy-on-write** lets the parent keep serving writes during the snapshot.

Configuration:

```conf
dir /var/lib/valkey
dbfilename dump.rdb

# save <seconds> <changes> — trigger BGSAVE when both are met
save 3600 1        # after 1 hour if >=1 key changed
save 300 100       # after 5 min if >=100 keys changed
save 60 10000      # after 1 min if >=10000 keys changed

rdbcompression yes
rdbchecksum yes
stop-writes-on-bgsave-error yes   # refuse writes if snapshot fails (safety)
```

Manual snapshots:

```bash
valkey-cli BGSAVE     # background fork-based snapshot (preferred)
valkey-cli SAVE       # synchronous, BLOCKS the server — emergencies only
valkey-cli LASTSAVE   # unix timestamp of last successful save
```

**Pros:** compact files, fast restarts with large datasets, minimal runtime overhead, ideal for backups.
**Cons:** you lose all writes since the last snapshot if the process dies — **not** suitable when minimal data loss is required.

### 5.2 AOF — Append-Only File

**AOF** logs every write command to a file; on restart the log is replayed to reconstruct the dataset, giving much stronger durability.

Configuration:

```conf
appendonly yes
appenddirname "appendonlydir"     # 8.x uses a multi-file layout in this dir

# fsync policy — durability vs performance trade-off
appendfsync everysec              # default: at most ~1s of data loss
# appendfsync always              # fsync every write: safest, slowest
# appendfsync no                  # let the OS flush: fastest, least safe
```

Valkey 7.x/8.x uses a **Multi-Part AOF** layout inside `appenddirname`: a base RDB-format file plus incremental AOF files, tracked by a manifest. This makes rewrites cheaper and more robust.

`appendfsync` options:

| Policy | Durability | Performance | Max data loss |
|--------|-----------|-------------|---------------|
| `always` | Strongest | Lowest | ~0 (single write) |
| `everysec` (default) | Strong | High | ~1 second |
| `no` | Weakest | Highest | OS buffer window (~30s) |

### 5.3 AOF Rewrite (Compaction)

The AOF grows unbounded as commands accumulate. **Rewrite** compacts it into the smallest set of commands that recreate the current state, via a background fork.

```conf
auto-aof-rewrite-percentage 100   # rewrite when AOF doubles since last rewrite
auto-aof-rewrite-min-size 64mb    # but only above this floor
```

```bash
valkey-cli BGREWRITEAOF
valkey-cli INFO persistence       # aof_rewrite_in_progress, aof_last_bgrewrite_status
```

### 5.4 Using RDB and AOF Together

The two methods can be **enabled simultaneously without conflict** — a common production pattern. On restart, if AOF is enabled, **Valkey loads the AOF** because it offers better durability guarantees; RDB is still produced for fast backups.

```conf
appendonly yes
save 3600 1 300 100 60 10000
aof-use-rdb-preamble yes          # AOF base in fast RDB format (default)
```

Recommended combination: **AOF `everysec` for durability + periodic RDB for backups/disaster recovery.**

### 5.5 Inspecting & Validating Files

```bash
# Validate / repair files
valkey-check-rdb /var/lib/valkey/dump.rdb
valkey-check-aof  /var/lib/valkey/appendonlydir/appendonly.aof.manifest

# Repair a truncated AOF (e.g., after an unclean shutdown)
valkey-check-aof --fix /var/lib/valkey/appendonlydir/appendonly.aof.manifest
```

```conf
aof-load-truncated yes   # tolerate a truncated tail on load instead of failing
```

### 5.6 Backups & Restore

```bash
# Backup: RDB files are safe to copy atomically once written
valkey-cli BGSAVE
cp /var/lib/valkey/dump.rdb /backups/dump-$(date +%F).rdb

# Restore: stop server, place dump.rdb in 'dir', start server
sudo systemctl stop valkey-server
cp /backups/dump-2026-05-29.rdb /var/lib/valkey/dump.rdb
sudo systemctl start valkey-server
```

Because Valkey shares the RDB/AOF formats with Redis 7.2, **Redis dump files restore directly into Valkey**.

### 5.7 Disabling Persistence

For pure ephemeral cache nodes you may disable both:

```conf
save ""            # no RDB snapshots
appendonly no      # no AOF
```

This maximizes performance but means a restart loses all data — acceptable only when the data is reconstructable from a source of truth.

### 5.8 Persistence & Replication Interaction

Replicas perform a **full sync** by loading an RDB stream from the primary, then apply a continuous command stream. Disabling persistence entirely on a primary that has replicas is risky: an auto-restart with an empty dataset can wipe replicas via resync. Keep at least RDB enabled on primaries with replicas.

### Key Takeaways

- **RDB** = compact point-in-time snapshots via fork; fast restarts and great backups, but loses writes since the last save.
- **AOF** = a replayable command log; with **`appendfsync everysec`** you cap data loss at ~1 second.
- The 8.x **Multi-Part AOF** layout (base + incremental files in `appenddirname`) makes rewrites cheaper.
- **Enable both** for production: AOF for durability, periodic RDB for backups; on restart AOF is preferred.
- Validate/repair with **`valkey-check-rdb`** and **`valkey-check-aof --fix`**; set `aof-load-truncated yes`.
- RDB/AOF formats are **compatible with Redis 7.2**, so dump files migrate directly.
