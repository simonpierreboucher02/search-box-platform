# RocksDB
## 8. Tuning and Configuration (Block Cache, Bloom Filters, Options)

RocksDB exposes hundreds of options. This chapter focuses on the ones that matter most in practice: the **block cache**, **bloom filters**, **block-based table options**, **memtable/compression** settings, and the convenience helpers RocksDB provides. The golden rule of tuning is to **benchmark with your real workload** while watching the three amplification factors.

### The Two Option Levels

| Struct                  | Scope                | Examples                                      |
|-------------------------|----------------------|-----------------------------------------------|
| **`DBOptions`**         | Whole database       | `max_background_jobs`, `wal_dir`, `statistics`|
| **`ColumnFamilyOptions`** | Per column family  | compaction, compression, memtable, table opts |

The combined **`Options`** struct inherits from both for the simple single-CF case.

### Block Cache

The **block cache** holds **uncompressed data blocks** (and optionally index/filter blocks) in memory, serving repeated reads without touching disk. It is the most important read-performance lever.

```cpp
#include <rocksdb/table.h>
#include <rocksdb/cache.h>

rocksdb::BlockBasedTableOptions table_options;

// Create an explicit cache; default is only 32 MB (too small for most apps).
std::shared_ptr<rocksdb::Cache> cache = rocksdb::NewLRUCache(512 << 20); // 512 MB
table_options.block_cache = cache;

options.table_factory.reset(rocksdb::NewBlockBasedTableFactory(table_options));
```

Guidelines:
- Set the block cache to roughly **one third of total memory budget**, leaving the rest for the OS **page cache** (which holds compressed blocks).
- The default LRU cache is only **32 MB** — almost always too small; create your own.
- **`HyperClockCache`** (`HyperClockCacheOptions::MakeSharedCache()`) is a newer, lock-light cache that scales better under high concurrency than `NewLRUCache`. Prefer it for read-heavy, many-core workloads.

```cpp
rocksdb::HyperClockCacheOptions hcc(512 << 20, /*estimated_entry_charge=*/0);
table_options.block_cache = hcc.MakeSharedCache();
```

### Caching Index and Filter Blocks

By default, each open SST file's **index and filter blocks** are loaded into memory outside the block cache and stay resident — which can consume large amounts of RAM with many files. Move them into the (bounded) block cache:

```cpp
table_options.cache_index_and_filter_blocks = true;
table_options.pin_l0_filter_and_index_blocks_in_cache = true; // keep hot L0 pinned
table_options.cache_index_and_filter_blocks_with_high_priority = true;
```

This bounds total memory but means index/filter blocks can be evicted; pinning L0's keeps the hottest level fast.

### Bloom Filters

A **bloom filter** is a compact probabilistic structure that answers "is this key *definitely not* in this SST file?" — letting `Get` skip files entirely without reading data blocks. This is the key defense against read amplification.

```cpp
// 10 bits per key ~= 1% false-positive rate (recommended starting point).
table_options.filter_policy.reset(rocksdb::NewBloomFilterPolicy(10, false));

// Reduce filter memory fragmentation:
table_options.optimize_filters_for_memory = true;

// Whole-key filters are default; for prefix lookups add a prefix extractor:
options.prefix_extractor.reset(rocksdb::NewFixedPrefixTransform(8));
```

| `bits_per_key` | Approx false-positive rate | Memory          |
|----------------|----------------------------|-----------------|
| 10             | ~1%                        | baseline        |
| 16             | ~0.1%                      | higher          |
| 20             | ~0.01%                     | highest         |

> Bloom filters help **point lookups** (`Get`), not range scans. For range/prefix workloads, configure a **prefix extractor** and prefix bloom filters. The newer **ribbon filter** (`NewRibbonFilterPolicy`) offers better space efficiency than bloom at equivalent FPR for the same CPU budget.

### Block Size and Compression

```cpp
table_options.block_size = 16 << 10;      // 16 KB (default 4 KB); 64KB+ for scans
table_options.whole_key_filtering = true;

options.compression = rocksdb::kLZ4Compression;          // fast, good ratio
options.bottommost_compression = rocksdb::kZSTD;          // densest on cold data
```

- Larger **block size** (16-64 KB+) reduces index size and helps scans; smaller blocks help random point reads when compression is on (less to decompress).
- Use a **fast compressor (LZ4/Snappy)** for upper levels and a **strong compressor (ZSTD)** for the **bottommost** (largest, coldest) level via `bottommost_compression`.

### Memtable and Write Buffer Tuning

```cpp
options.write_buffer_size = 64 << 20;            // memtable size
options.max_write_buffer_number = 4;             // memtables allowed
options.min_write_buffer_number_to_merge = 1;
options.level0_file_num_compaction_trigger = 4;
options.level0_slowdown_writes_trigger = 20;     // soft backpressure
options.level0_stop_writes_trigger = 36;         // hard backpressure
options.target_file_size_base = 64 << 20;
options.max_bytes_for_level_base = 256 << 20;
```

### Built-In Convenience Tuners

RocksDB ships helpers that set many options coherently from a single budget — a great starting point before fine-tuning:

```cpp
// Size memtables/levels from a total memtable memory budget.
options.OptimizeLevelStyleCompaction(512 << 20);     // leveled
options.OptimizeUniversalStyleCompaction(512 << 20); // universal

// Small-DB convenience.
options.OptimizeForSmallDb();

// Latency-sensitive point lookups: sets up block cache + bloom filter.
options.OptimizeForPointLookup(/*block_cache_size_mb=*/1024);
```

### Parallelism and I/O

```cpp
options.IncreaseParallelism(8);          // sets background threads to N
options.max_background_jobs = 8;
options.bytes_per_sync = 1 << 20;        // incrementally sync SST writes (1 MB)
options.use_direct_reads = false;        // bypass OS cache for reads (specialized)
options.use_direct_io_for_flush_and_compaction = false;
options.allow_mmap_reads = false;
```

### Loading Options from a File / String

RocksDB can persist and reload an options set, which is invaluable for reproducible configuration:

```cpp
// Load from a key=value options string (e.g. from config):
rocksdb::GetDBOptionsFromString(rocksdb::DBOptions(),
    "max_background_jobs=8;max_open_files=-1", &db_options);

// Persist current options next to the DB and reload them later:
// rocksdb::LoadLatestOptions(...); rocksdb::LoadOptionsFromFile(...);
```

RocksDB also auto-writes an **`OPTIONS-<n>`** file into the DB directory on open, recording the effective configuration — useful for auditing.

### Monitoring Tuning Effectiveness

```cpp
options.statistics = rocksdb::CreateDBStatistics();
// ... later ...
std::cout << options.statistics->ToString() << std::endl;

std::string val;
db->GetProperty("rocksdb.estimate-table-readers-mem", &val); // index/filter RAM
db->GetProperty("rocksdb.cur-size-all-mem-tables", &val);     // memtable RAM
db->GetProperty("rocksdb.block-cache-usage", &val);          // cache RAM
db->GetProperty("rocksdb.num-files-at-level0", &val);
```

Watch **block cache hit rate**, **bloom filter useful/full positive counts**, **stall/slowdown counts**, and **compaction bytes** to know whether your tuning is working.

### A Sensible Starting Configuration

```cpp
rocksdb::Options o;
o.create_if_missing = true;
o.IncreaseParallelism(8);
o.OptimizeLevelStyleCompaction(512 << 20);
o.compression = rocksdb::kLZ4Compression;
o.bottommost_compression = rocksdb::kZSTD;
o.level_compaction_dynamic_level_bytes = true;

rocksdb::BlockBasedTableOptions t;
t.block_cache = rocksdb::NewLRUCache(512 << 20);
t.block_size = 16 << 10;
t.cache_index_and_filter_blocks = true;
t.pin_l0_filter_and_index_blocks_in_cache = true;
t.filter_policy.reset(rocksdb::NewBloomFilterPolicy(10, false));
t.optimize_filters_for_memory = true;
o.table_factory.reset(rocksdb::NewBlockBasedTableFactory(t));
```

### Key Takeaways

- Tune at two levels: **`DBOptions`** (whole DB) and **`ColumnFamilyOptions`** (per CF).
- Set an explicit **block cache** (~1/3 of memory); the 32 MB default is too small. Consider **`HyperClockCache`** for high concurrency.
- Move index/filter blocks into the bounded cache with **`cache_index_and_filter_blocks`** and pin L0's.
- **Bloom filters** (~10 bits/key) make point lookups skip files; set `optimize_filters_for_memory`; consider **ribbon filters**. They don't help range scans (use a prefix extractor).
- Use **LZ4** for hot levels and **ZSTD** for `bottommost_compression`; pick block size by access pattern.
- Start from **`Optimize*`** helpers and **`IncreaseParallelism`**, then refine with **statistics and DB properties**.
- Always **benchmark with your real workload** and track the three amplification factors.
