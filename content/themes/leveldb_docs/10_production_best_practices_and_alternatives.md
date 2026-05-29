# LevelDB
## 10. Production Best Practices & When to Choose LevelDB vs Alternatives

This final chapter distills operational guidance for running LevelDB in production and provides a clear-eyed comparison with the most common alternatives, so you can decide when LevelDB is the right tool and when to reach for something else.

### Production Best Practices

#### 1. Always Check Status

Every fallible call returns a `Status`. Treat `IsCorruption()` and `IsIOError()` as serious; distinguish them from the benign `IsNotFound()`.

```cpp
leveldb::Status s = db->Put(w, key, value);
if (!s.ok()) {
  log_error(s.ToString());
  // back off, retry, or fail the request — do not ignore
}
```

#### 2. Manage Object Lifetimes Rigorously

LevelDB hands you raw pointers you must free, and several must outlive the `DB`:

```cpp
leveldb::Options options;
options.block_cache   = leveldb::NewLRUCache(256 << 20);
options.filter_policy = leveldb::NewBloomFilterPolicy(10);

leveldb::DB* db = nullptr;
leveldb::DB::Open(options, path, &db);
// ... run ...
delete db;                       // 1. close the DB first
delete options.block_cache;      // 2. then free the cache
delete options.filter_policy;    // 3. and the filter
```

Delete **iterators** and **release snapshots** promptly — leaks pin SSTables and block compaction cleanup, silently inflating the database.

#### 3. Choose Durability Deliberately

Use `sync = false` for high-throughput, loss-tolerant data; use `sync = true` (ideally on a `WriteBatch`) for data that must survive power loss. Decide per write class, not globally.

#### 4. Batch Aggressively

Fold related and bulk mutations into `WriteBatch` for both atomicity and throughput. Cap batch size (~1 MB) to bound memory and WAL record size.

#### 5. Always Configure a Bloom Filter

`NewBloomFilterPolicy(10)` should be considered mandatory in production — it slashes disk reads for absent keys.

#### 6. Plan Backups (the dataset is a directory)

LevelDB has no built-in hot backup. Options:
- **Cold copy**: close the DB, then `cp -r`/`rsync` the directory. Simplest and safest.
- **Filesystem snapshot**: use ZFS/btrfs/LVM snapshots for a consistent point-in-time copy while running, then archive the snapshot.
- Never copy a live directory with a plain `cp` while writes are in flight — you may capture a torn state.

#### 7. Detect and Recover From Corruption

Enable stronger checks where the risk warrants:

```cpp
options.paranoid_checks = true;          // fail fast on internal inconsistency
leveldb::ReadOptions r; r.verify_checksums = true;
```

If a database fails to open due to corruption, attempt repair:

```cpp
leveldb::Status s = leveldb::RepairDB(path, leveldb::Options());
```

`RepairDB` salvages what it can from intact SSTables and logs; treat it as a last resort and validate the result.

#### 8. Manage Space Proactively

After large deletions, force cleanup with `CompactRange(nullptr, nullptr)` to reclaim tombstoned space rather than waiting for organic compaction.

#### 9. Respect the Single-Process Rule

Architect around the `LOCK`: exactly one process owns the database. For multi-process designs, put one process in front of the DB and have others talk to it (IPC/RPC) — or choose a different store.

#### 10. Monitor and Size for Compaction

Compaction competes with foreground I/O. Provision headroom on disk (LSM trees need free space to compact) and watch for L0 file buildup, which throttles writes at ~8 files and stalls them at ~12.

### LevelDB vs Alternatives

| Engine | Relationship / Niche | Choose it over LevelDB when |
|---|---|---|
| **RocksDB** | Facebook fork of LevelDB, LSM | You need multi-threaded compaction, column families, transactions, backups/checkpoints, finer tuning, or larger datasets |
| **LMDB** | Memory-mapped B+tree | You need many concurrent readers, multi-process access, fastest reads, and zero-copy memory-mapped values |
| **SQLite** | Embedded relational | You need SQL, schemas, secondary indexes, or multi-table joins |
| **BoltDB / bbolt** | Go B+tree (mmap) | You are in Go and want a single-file mmap'd store with ACID transactions |
| **Berkeley DB** | Classic embedded KV | You need mature multi-access, replication, and a long support history |

#### LevelDB vs RocksDB (the closest comparison)

RocksDB is built on LevelDB's codebase and is a near-superset:

- **Concurrency**: RocksDB supports multi-threaded compaction and multiple writer threads; LevelDB effectively serializes writes and compacts on one background thread.
- **Features**: RocksDB adds **column families**, **transactions** (optimistic and pessimistic), **backups/checkpoints**, merge operators, multiple table/format options, and far more tuning.
- **Workloads**: RocksDB is tuned for both read- and write-heavy workloads and large datasets; LevelDB shines on smaller, read-leaning, embedded workloads.
- **Footprint**: LevelDB is dramatically **smaller and simpler** — fewer dependencies, less to configure, easier to embed and reason about.
- **Disk usage**: LevelDB often wins on raw disk-space utilization; RocksDB often wins on read/delete throughput.

Rule of thumb: **start with LevelDB for simple embedded needs; move to RocksDB when you hit its limits** (write concurrency, dataset size, transactions, column families, backups).

#### LevelDB vs LMDB

LMDB is a memory-mapped **B+tree**, not an LSM tree. It excels at concurrent reads (true MVCC, lock-free readers), supports **multiple processes**, and gives zero-copy reads — but its write path is single-writer with copy-on-write pages and can use more disk for write-heavy workloads. Choose LMDB for read-dominant, multi-process, or mmap-friendly scenarios; choose LevelDB for write-heavy, single-process, ordered storage.

### Decision Checklist

Choose **LevelDB** when all of these hold:
- Single process, embedded in your application.
- Ordered key-value access with range scans.
- Write-leaning or balanced workload that tolerates background compaction.
- You want a tiny, dependency-light, low-maintenance engine.

Choose **something else** when you need any of:
- Multi-process or networked access → server, LMDB, or a fronting process.
- Transactions, column families, or hot backups → RocksDB.
- SQL, schemas, or secondary indexes → SQLite.
- Maximum concurrent read throughput with mmap → LMDB.

### Key Takeaways

- In production: check every `Status`, manage raw-pointer lifetimes, and free iterators/snapshots promptly.
- Make durability a deliberate per-write decision; **batch** writes and **always** enable a Bloom filter.
- LevelDB has no hot backup — use a cold copy or a filesystem snapshot; use `RepairDB` only as a last resort.
- Respect the single-process `LOCK`; provision disk headroom and watch L0 buildup for compaction stalls.
- **RocksDB** is the upgrade path for concurrency, transactions, column families, and large datasets; **LMDB** for concurrent multi-process reads; **SQLite** for relational queries.
- Pick LevelDB for small, embedded, single-process, ordered storage; pick alternatives when you outgrow those constraints.
