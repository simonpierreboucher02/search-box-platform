# RocksDB
## 7. Compaction Styles (Leveled, Universal, FIFO)

**Compaction** is the background process that merges SST files, discards obsolete data (overwritten keys, expired entries, and tombstones), and reorganizes data for efficient reads. RocksDB offers three compaction styles, each striking a different balance between **write, read, and space amplification**. Choosing and tuning the right style is the single most impactful decision for LSM performance.

### Why Compaction Exists

Memtable flushes constantly produce new L0 SST files. Without merging, reads would have to consult an ever-growing pile of files (read amplification), obsolete versions and tombstones would accumulate forever (space amplification), and data would never become sorted across files. Compaction continuously:

- Merges overlapping files into fewer, sorted, non-overlapping files.
- **Drops overwritten values, deleted keys (tombstones), and expired TTL data**.
- Moves data down the level hierarchy or merges tiers.

Set the style per database or per column family:

```cpp
options.compaction_style = rocksdb::kCompactionStyleLevel;     // default
// rocksdb::kCompactionStyleUniversal;
// rocksdb::kCompactionStyleFIFO;
```

### Leveled Compaction (Default)

**Leveled compaction** organizes data into levels L0..Lmax where each level (below L0) contains **sorted, non-overlapping** SST files, and each level is ~10× larger than the one above. It is internally a **tiered+leveled** scheme (tiered at L0, leveled below).

How it works:
- L0 files (from flushes) overlap; when **`level0_file_num_compaction_trigger`** files accumulate, L0 is compacted into L1.
- When a level exceeds its size target (`max_bytes_for_level_base` × multiplier per level), some of its files are picked and merged with the overlapping range in the next level down.

```cpp
options.compaction_style = rocksdb::kCompactionStyleLevel;
options.level0_file_num_compaction_trigger = 4;
options.max_bytes_for_level_base = 256 << 20;   // L1 target
options.max_bytes_for_level_multiplier = 10;    // each level 10x
options.target_file_size_base = 64 << 20;       // SST size in L1
options.level_compaction_dynamic_level_bytes = true;  // recommended
```

> **`level_compaction_dynamic_level_bytes = true`** sizes levels from the bottom up, keeping space amplification low (~11%) and is the recommended modern default for leveled compaction.

**Profile:** low **space amplification**, low **read amplification**, higher **write amplification**. Best general-purpose choice, especially for read-heavy and space-sensitive workloads.

### Universal Compaction (Tiered)

**Universal compaction** (a **tiered** strategy) keeps all files essentially as sorted runs and merges them by **size ratio** rather than into a strict level hierarchy. It minimizes write amplification at the cost of higher space and read amplification.

Key behavior:
- Sorted runs are merged when their sizes are within a configurable ratio of each other.
- A full compaction can temporarily **double space usage**: compacting a 10 GB dataset may need an extra 10 GB transiently, because the output is written before the inputs are deleted.

```cpp
options.compaction_style = rocksdb::kCompactionStyleUniversal;
options.compaction_options_universal.size_ratio = 1;          // % size diff to merge
options.compaction_options_universal.min_merge_width = 2;     // min runs per merge
options.compaction_options_universal.max_merge_width = UINT_MAX;
options.compaction_options_universal.max_size_amplification_percent = 200;
options.num_levels = 7;   // universal still uses the level array internally
```

**Profile:** low **write amplification**, higher **space** (up to ~2× transiently) and **read amplification**. Best for write-heavy workloads where SSD endurance and write throughput matter more than disk space — but ensure you have headroom for the transient space spike.

### FIFO Compaction

**FIFO compaction** treats the database as a **time-ordered queue**. All files stay in L0; when total size or age limits are exceeded, the **oldest SST files are simply deleted** rather than merged.

```cpp
options.compaction_style = rocksdb::kCompactionStyleFIFO;
options.compaction_options_fifo.max_table_files_size = 10ULL << 30;  // 10 GB cap
options.compaction_options_fifo.allow_compaction = false;            // pure delete-oldest
options.compaction_options_fifo.age_for_warm = 0;
options.ttl = 7 * 24 * 3600;   // drop SST files older than 7 days
```

- When total data exceeds **`max_table_files_size`**, the oldest file is dropped.
- With **`ttl`** set, SST files older than the TTL are deleted regardless of size.
- Optionally enable light intra-L0 compaction with `allow_compaction = true` to reduce read amplification.

**Profile:** near-zero **write amplification** (no merging), but **no support for updates/deletes of arbitrary keys** semantically — old data just ages out. Ideal for **time-series, logs, metrics, and caches** where the newest data matters and old data can expire. Not suitable when you need arbitrary keys to persist indefinitely.

### Comparison Table

| Style       | Write Amp | Read Amp | Space Amp        | Best For                                  |
|-------------|-----------|----------|------------------|-------------------------------------------|
| **Leveled** | High      | Low      | Low (~11%)       | General purpose, read-heavy, space-tight  |
| **Universal** | Low     | Medium-High | High (up to 2x) | Write-heavy, SSD endurance, has disk room |
| **FIFO**    | Lowest    | Medium   | Bounded by size/TTL | Time-series, logs, expiring caches    |

### Tuning Compaction Throughput

Regardless of style, you control how much background work RocksDB does:

```cpp
options.max_background_jobs = 4;          // flush + compaction threads
options.max_subcompactions = 4;           // parallelize a single compaction
// Rate-limit compaction/flush I/O to avoid starving foreground reads/writes:
options.rate_limiter.reset(rocksdb::NewGenericRateLimiter(64 << 20)); // 64 MB/s
options.compaction_pri = rocksdb::kMinOverlappingRatio;  // which files to pick
```

- **`max_background_jobs`**: more threads clear backlogs faster but compete for I/O/CPU.
- **`max_subcompactions`**: splits one large compaction across threads to reduce its wall-clock time.
- A **rate limiter** smooths compaction I/O so it does not cause latency spikes for user reads/writes.

### Triggering and Observing Compaction

```cpp
// Force a full manual compaction of the entire key range:
db->CompactRange(rocksdb::CompactRangeOptions(), nullptr, nullptr);

// Inspect what compaction is doing:
std::string stats;
db->GetProperty("rocksdb.stats", &stats);
db->GetProperty("rocksdb.levelstats", &stats);    // per-level file count/size
db->GetProperty("rocksdb.compaction-pending", &stats);
```

> Manual `CompactRange` is occasionally useful (e.g., after a huge bulk delete to reclaim space), but routine reliance on it usually signals a tuning problem — let background compaction do its job.

### Periodic and TTL Compaction

Both leveled and universal styles support time-based compaction so cold data is eventually rewritten/cleaned:

```cpp
options.periodic_compaction_seconds = 30 * 24 * 3600;  // rewrite files older than 30d
options.ttl = 0;  // delete data older than ttl (0 = disabled for leveled)
```

Files older than `periodic_compaction_seconds` are picked up and rewritten, which lets tombstones and expired entries be cleaned even in cold regions of the key space.

### Key Takeaways

- **Compaction** merges SST files, drops obsolete/deleted/expired data, and keeps reads efficient.
- **Leveled** (default): non-overlapping sorted levels ~10× apart; **low read/space amp, high write amp** — best general choice. Enable `level_compaction_dynamic_level_bytes`.
- **Universal** (tiered): merges by size ratio; **low write amp** but up to **2× transient space** and higher read amp — best for write-heavy, endurance-sensitive workloads with disk headroom.
- **FIFO**: deletes oldest files by **size or TTL**; near-zero write amp; ideal for **time-series/logs/caches**, not for permanent arbitrary-key storage.
- Tune throughput with **`max_background_jobs`**, **`max_subcompactions`**, and a **rate limiter**; use `periodic_compaction_seconds`/`ttl` to clean cold data.
- Choose the style by which **amplification** your workload can least afford.
