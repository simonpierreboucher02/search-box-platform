# LevelDB
## 9. Configuration, Performance & Limitations

LevelDB exposes its tuning surface through the `leveldb::Options`, `ReadOptions`, and `WriteOptions` structs defined in `include/leveldb/options.h`. This chapter catalogs the important knobs, gives a tuning playbook, and is honest about the engine's hard limitations.

### The Options Struct

```cpp
leveldb::Options options;
options.create_if_missing  = true;
options.error_if_exists    = false;
options.paranoid_checks    = false;
options.write_buffer_size  = 4 * 1024 * 1024;     // 4 MB MemTable
options.max_open_files     = 1000;
options.block_size         = 4 * 1024;            // 4 KB data block
options.block_restart_interval = 16;
options.max_file_size      = 2 * 1024 * 1024;     // 2 MB SSTable target
options.compression        = leveldb::kSnappyCompression;
options.block_cache        = leveldb::NewLRUCache(8 * 1024 * 1024);  // 8 MB default
options.filter_policy      = leveldb::NewBloomFilterPolicy(10);      // 10 bits/key
options.comparator         = leveldb::BytewiseComparator();
```

### Option Reference

| Option | Default | Effect of increasing |
|---|---|---|
| `write_buffer_size` | 4 MB | Larger MemTable → fewer flushes, more recovery time, more RAM |
| `max_open_files` | 1000 | More SSTables cached open → faster reads, more file descriptors |
| `block_size` | 4 KB | Larger blocks → better compression & scan, worse point-read amplification |
| `block_restart_interval` | 16 | More keys per restart → smaller index, slower in-block seek |
| `max_file_size` | 2 MB | Larger SSTables → fewer files, coarser compaction |
| `compression` | Snappy | `kNoCompression` or `kZstdCompression` available |
| `block_cache` | 8 MB LRU | Bigger cache → higher read hit rate, more RAM |
| `filter_policy` | none (set Bloom) | Bloom filter → far fewer disk reads for missing keys |
| `paranoid_checks` | false | Stricter corruption detection, slightly slower |
| `reuse_logs` | false | Reuse the last log on open → faster restart |

### The Block Cache

Reads load **data blocks** into an LRU cache. The default is small; a larger cache dramatically improves random-read performance on working sets that fit in RAM.

```cpp
options.block_cache = leveldb::NewLRUCache(256 * 1024 * 1024);   // 256 MB
// ... use the DB ...
delete db;
delete options.block_cache;   // free the cache after the DB is closed
```

### Bloom Filters

Without a filter, a `Get` for a missing key may touch one file per level on disk. A **Bloom filter** lets LevelDB skip an SSTable that provably lacks the key. Ten bits per key gives roughly a 1% false-positive rate and is the standard recommendation.

```cpp
options.filter_policy = leveldb::NewBloomFilterPolicy(10);
// ... use the DB ...
delete db;
delete options.filter_policy;   // outlive the DB, then free
```

### Custom Comparators

The default `BytewiseComparator` sorts keys by raw byte order. Supply your own to get domain-specific ordering. The name is persisted, so it must stay stable for the life of the data.

```cpp
class TwoPartComparator : public leveldb::Comparator {
 public:
  int Compare(const leveldb::Slice& a, const leveldb::Slice& b) const override {
    // ... custom ordering ...
    return 0;
  }
  const char* Name() const override { return "TwoPartComparator"; }
  void FindShortestSeparator(std::string*, const leveldb::Slice&) const override {}
  void FindShortSuccessor(std::string*) const override {}
};

TwoPartComparator cmp;
options.comparator = &cmp;
```

### Durability vs Throughput

`WriteOptions.sync` is the central durability dial:

```cpp
leveldb::WriteOptions w;
w.sync = false;   // default: fast, survives process crash, risks power-loss loss
w.sync = true;    // durable: fsync per write, much slower
```

Pair `sync = true` with `WriteBatch` (chapter 6) to get durability while amortizing the fsync cost across many operations.

### Performance Playbook

- **Batch writes** with `WriteBatch` — the highest-impact write optimization.
- **Enable a Bloom filter** — the highest-impact optimization for point reads of absent keys.
- **Grow the block cache** to fit the hot read set in memory.
- **Increase `write_buffer_size`** for write-heavy bulk loads (fewer flushes/compactions).
- **Disable `fill_cache`** during one-shot bulk scans to protect the cache.
- **Use sequential / sorted key insertion** when bulk loading to minimize compaction churn.
- **Keep compression on** unless your values are already compressed or incompressible.

### Hard Limitations

These are architectural, not tunable:

- **Single process only.** A `LOCK` file restricts the database to one process at a time. There is no multi-process access mode.
- **No server / no network.** LevelDB is a library; there is no daemon, no client protocol, no remote access.
- **No built-in replication, sharding, or backup.** You must copy the directory (cold) or build these yourself.
- **No secondary indexes, no SQL, no relational queries.** Only key lookups and ordered scans.
- **No multi-statement transactions** with rollback or compare-and-swap (only atomic `WriteBatch`).
- **Single writer effectively.** Writes are serialized internally; concurrency helps reads far more than writes.
- **Write amplification.** Leveled compaction rewrites data several times as it descends levels.
- **Large values are awkward.** Very large values inflate compaction cost; store blobs externally and key by reference if they are big.

### Concurrency Model (within one process)

- One `leveldb::DB` object is safe to share across threads for `Get`/`Put`/`Delete`/`Write`.
- Iterators, `WriteBatch`, and snapshots are per-use objects; do not share an iterator across threads.
- Best **write** throughput typically comes from a **single** writer thread; best **read** throughput scales with cores (e.g., ~4 reader threads on a 4-core machine).

### Custom Env

All OS calls route through a `leveldb::Env`. You can subclass it to inject rate limiting, instrumentation, or an alternative filesystem.

```cpp
options.env = leveldb::Env::Default();   // or your custom subclass
```

### Key Takeaways

- Tune through `Options`: `write_buffer_size`, `block_cache`, `filter_policy`, `block_size`, `compression`, `max_open_files`.
- The two biggest wins are **batched writes** and a **Bloom filter** (10 bits/key); a larger **block cache** helps random reads.
- `WriteOptions.sync` trades throughput for power-loss durability; combine with `WriteBatch` to amortize fsync.
- Remember to `delete` heap options objects (`block_cache`, `filter_policy`) **after** the DB is closed.
- Hard limits: **single process**, no server/network, no replication/sharding, no SQL/indexes, no multi-statement transactions.
- One `DB` is thread-safe; best write throughput is single-threaded, best read throughput scales with cores.
