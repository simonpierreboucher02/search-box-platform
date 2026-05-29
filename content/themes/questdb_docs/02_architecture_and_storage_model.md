# QuestDB
## 2. Architecture And Storage Model

QuestDB's performance comes from a deliberate architecture: a **column-oriented, time-partitioned storage engine** built on **memory-mapped files**, fed by a **row-based write path** and read by a **vectorized, JIT-compiled query engine**. Understanding this architecture explains why QuestDB ingests and queries time-series data so efficiently.

### The Dual Path: Row Write, Column Read

QuestDB separates concerns between writing and reading:

- **Write path (row-oriented)**: incoming data lands in a Write-Ahead Log (WAL) optimized for sequential, append-heavy writes. Each connection/writer maintains its own WAL segment, so concurrent ingestion does not require table-wide locking.
- **Read path (column-oriented)**: a background process (the WAL **apply job**) sorts, deduplicates, and merges WAL data into the native columnar store, where queries run with maximum scan efficiency.

This split lets QuestDB sustain high ingestion throughput while still serving fast analytical reads.

### Columnar On-Disk Layout

Each table is stored as a directory; each column is stored as one or more files:

- **Fixed-width types** (`LONG`, `DOUBLE`, `TIMESTAMP`, `INT`) → a single contiguous file. Row `N` lives at a fixed offset, so random access is `O(1)`.
- **Variable-width types** (`VARCHAR`, `STRING`, `BINARY`) → two files: a **data file** holding the bytes and an **index/offset file** pointing to each value's start.

```
db/
  trades/
    2026-05-29/
      symbol.d        # symbol column data
      price.d         # double column data
      amount.d
      ts.d            # designated timestamp
    2026-05-30/
      ...
```

Because columns are stored separately, a query that touches only `price` and `ts` never reads the `symbol` or `amount` files. This **column pruning** plus **partition pruning** drastically cuts I/O.

### Memory-Mapped Files

QuestDB maps column files directly into virtual memory using `mmap`. The operating system page cache transparently keeps hot data in RAM, and QuestDB reads/writes through pointers rather than syscalls. This yields near-zero-copy access and lets the OS manage caching across the working set.

### Time Partitioning

Data is physically split into partitions by the designated timestamp:

```sql
CREATE TABLE sensors (
    device SYMBOL,
    temp   DOUBLE,
    ts     TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL;
```

Available partition units: `HOUR`, `DAY`, `WEEK`, `MONTH`, `YEAR`, or `NONE`. Partitioning enables:

- **Pruning**: a `WHERE ts IN '2026-05'` query only opens May partitions.
- **Lifecycle management**: old partitions can be detached, dropped (TTL), or converted to Parquet independently.

### Vectorized, JIT Query Engine

The query engine processes data in **page frames** (chunks of columnar data) and applies **SIMD** instructions to operate on many values per CPU cycle. For filters, a **JIT compiler** turns `WHERE` predicates into native machine code at runtime. As of recent releases, JIT compilation is also available on **ARM64** (Apple Silicon, Graviton), not just x86.

### Three-Tier Storage Lifecycle

Modern QuestDB organizes storage into three tiers across the data lifecycle:

| Tier | Format | Role |
|------|--------|------|
| **Hot** | WAL segments | Fresh writes; per-writer, lock-free ingestion. |
| **Warm** | Native columnar | Time-ordered, deduplicated, query-optimized. |
| **Cold** | Parquet (optionally on object store) | Compressed, archival, externally readable. |

In Enterprise, WAL segments are also shipped to **object storage** (S3, Azure Blob, GCS, NFS) for replication and fast replica bootstrap.

### Out-Of-Order (O3) Ingestion

Real-world time-series data arrives out of order (network jitter, batched sources). QuestDB handles **out-of-order writes** natively: the apply job merges late-arriving rows into the correct time position in the columnar store. The `cairo.o3.*` configuration knobs tune the memory used during this merge.

### The Cairo Engine

Internally, the storage and execution core is known as **Cairo**. It manages table readers/writers, the page-frame model, memory pools, and the columnar files. Many tuning parameters in `server.conf` are prefixed `cairo.` (e.g., `cairo.o3.column.memory.size`).

### Key Takeaways

- QuestDB uses a **row write path** (WAL) and a **column read path** (native columnar store), connected by a background apply job.
- Each column is a separate **memory-mapped file**; fixed-width types use one file, variable-width types use two.
- **Time partitioning** plus **column pruning** minimize I/O per query.
- A **vectorized, JIT-compiled** engine (Cairo) processes page frames with SIMD.
- Storage tiers (WAL → native columnar → Parquet/object store) span the full data lifecycle.
