# InfluxDB
## 11. Storage Engine Internals

### Two Generations of Storage Engines

InfluxDB has used two fundamentally different storage architectures:

- **TSM (Time-Structured Merge Tree)** — used by **1.x and 2.x**, written in Go. Optimized for the series model with an inverted index (TSI).
- **InfluxDB 3 engine (IOx)** — used by **3.x**, written in Rust, columnar, built on **Arrow + Parquet + object storage**.

### The InfluxDB 3 Storage Pipeline

InfluxDB 3 processes line protocol and persists data to an **object store** in **Apache Parquet** format. The flow:

```
Writes ──► Ingester ──► WAL (object store, ~1s flush)
                │
                ├─► In-memory buffer (Apache Arrow)
                │
                └─► Persisted Parquet files (object store)
                              │
                         Compactor merges small files
                              │
                          Catalog tracks file locations
                              │
                         Querier reads buffer + Parquet via DataFusion
```

### The Write-Ahead Log (WAL)

The **Ingester** maintains a short-term **WAL** to prevent data loss during service interruptions. The WAL is **flushed roughly every second** as a new file to the object store. Once data is durably persisted as Parquet and the Catalog is updated, the corresponding WAL segments can be cleaned up.

- WAL guarantees durability of recently written, not-yet-persisted points.
- The `no_sync` write option trades WAL fsync acknowledgment for throughput.

### Partitions and Parquet Files

Each **Parquet file represents a partition** — a logical grouping of data, by default partitioned by **time** (commonly day-aligned) and table. By default, InfluxDB 3 generates a **new Parquet file roughly every 15 minutes** of buffered data.

Parquet is **columnar**: each column is stored contiguously with its own encoding and compression. Parquet files carry **row-group statistics** (min/max per column), which the query engine uses for **pruning**.

### Compaction

Because frequent flushes create many small files (the "small files problem"), the **Compactor** periodically merges them:

- Coalesces small Parquet files into **larger, optimized files** (often one file per day per measurement).
- Improves **compression ratios** and **query performance** (fewer files to open, better statistics).
- File sizes are bounded (around **100 MB** per file by default), so very high-volume tables may have multiple files per day.
- After compaction, the Compactor **updates the Catalog** with the locations of the new files and marks old files for removal.

### The Catalog

The **Catalog** is the authoritative **metadata store**. It records:

- Databases and tables
- Column schemas and types
- Partitions and their time ranges
- The set of Parquet files and their object-store locations
- Compaction state

The Querier consults the Catalog first to determine which files could contain relevant data before reading the object store.

### Query-Time File Pruning

When a query runs, DataFusion uses **time predicates** and **column statistics** to skip files that cannot match:

1. Filter candidate partitions by the query's time range.
2. Use Parquet row-group min/max statistics to skip non-matching row groups.
3. Read only the **projected columns**.
4. Merge results from persisted Parquet **and** the in-memory Arrow buffer (so very recent, unpersisted data is included).

This is why bounding time and projecting columns are the highest-impact query optimizations.

### Compression and Encoding

Columnar layout enables aggressive, type-aware encoding:

- **Dictionary encoding** for low-cardinality string/tag columns.
- **Run-length and delta encoding** for sorted/repetitive data (timestamps compress extremely well).
- **General compression** (e.g., Zstd/Snappy) applied per column chunk.

InfluxData reports roughly **10x better compression** versus TSM, largely from the columnar Parquet format.

### Object Storage as the Source of Truth

Persisted Parquet lives in S3/GCS/Azure/local file. This decouples **compute from storage**:

- Storage scales independently and cheaply for long retention.
- Multiple query nodes (Enterprise) can read the same Parquet files.
- Durability is delegated to the object store's replication guarantees.

### Legacy: The TSM Engine (1.x / 2.x)

For context, TSM organizes data into **shards** (time-bounded), each containing:

- **TSM files** — compressed column blocks keyed by series.
- **WAL** — for durability before compaction into TSM.
- **TSI (Time Series Index)** — an inverted index mapping tags to series, kept on disk/memory.

TSM's index grew with **series cardinality**, which is why high-cardinality tag values could exhaust memory — the central limitation that InfluxDB 3's columnar design eliminates.

### Key Takeaways

- InfluxDB 3 persists data as **columnar Parquet in object storage**, fronted by an **Arrow in-memory buffer** and a **~1s WAL**.
- The **Compactor** merges small files into larger day-aligned files (capped ~100 MB) for compression and speed.
- The **Catalog** tracks all metadata and file locations; the **Querier** prunes files via time predicates and Parquet statistics.
- The legacy **TSM** engine (1.x/2.x) used a series-keyed index whose memory cost scaled with cardinality — the limitation v3 removed.
