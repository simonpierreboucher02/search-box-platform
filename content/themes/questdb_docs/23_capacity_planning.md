# QuestDB
## 23. Capacity Planning

Sizing a QuestDB deployment means projecting **storage**, **memory**, **CPU**, and **I/O** from your ingestion rate, retention, query patterns, and concurrency. This section provides a practical framework and the configuration levers that matter.

### Inputs To Estimate

1. **Ingestion rate** — rows/sec and average row width (bytes).
2. **Retention** — how long data stays (drives total storage; control with TTL).
3. **Schema** — column types, symbol cardinality, indexes.
4. **Query workload** — concurrency, time ranges scanned, aggregation heaviness.
5. **HA requirements** — replicas multiply storage/compute (Enterprise).

### Storage Estimation

Approximate raw on-disk size:

```
daily_bytes ≈ rows_per_day × avg_bytes_per_row
total_bytes ≈ daily_bytes × retention_days × (1 + index_overhead)
```

Refinements:

- **Columnar compression**: native columnar storage is compact; converting cold partitions to **Parquet** compresses further (often several-fold), so cold-tier storage is much smaller than hot.
- **SYMBOL savings**: categorical columns shrink dramatically vs `VARCHAR` (4-byte key + one dictionary entry per distinct value).
- **Index overhead**: each indexed symbol adds index files—budget extra.
- **WAL**: transient WAL segments add temporary space; large segments (>4 GiB) supported in Enterprise.

Always provision headroom (e.g., 30–50%) above the raw estimate for WAL, O3 merge scratch, snapshots, and Parquet conversion working space.

### Memory Estimation

QuestDB relies heavily on the **OS page cache** for hot data; more RAM means more of the working set stays resident. Budget for:

- **Page cache**: ideally enough to hold the actively queried time range per table.
- **O3 merge buffers**: `cairo.o3.column.memory.size` (default 8M) → the writer uses ~2× this per column during out-of-order writes. With many columns/tables, this can dominate—reduce it (range ~128K–8M) if O3 memory is high.
- **Query execution**: aggregations, joins, and window frames consume working memory proportional to cardinality/frame size.

```ini
# Lower per-column O3 memory for wide/many-table O3-heavy workloads
cairo.o3.column.memory.size=1M
```

### CPU And Worker Sizing

QuestDB parallelizes ingestion apply and query execution across a shared worker pool:

```ini
shared.worker.count=8          # ~ available cores, leaving headroom
wal.apply.worker.count=4       # parallel WAL apply across tables
line.tcp.writer.worker.count=4 # ILP/TCP write workers
```

- Size `shared.worker.count` near the core count.
- Balance between **ingestion apply** (keeping WAL lag low) and **query** parallelism.
- JIT-compiled, vectorized execution means fewer cores go further than in row-store databases.

### I/O Sizing

- Prefer **NVMe SSDs**; columnar scans and WAL writes are I/O-heavy but largely sequential.
- Separate volumes for WAL vs data can help under extreme write load.
- Object storage (Enterprise cold tier / replication) needs sufficient bandwidth for WAL upload/download.

### Symbol Capacity Planning

Pre-size high-cardinality symbols to avoid runtime rehash slowdowns:

```sql
CREATE TABLE events (
    user_id SYMBOL CAPACITY 10000000,
    ts TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL;
```

From 9.1.0 symbol capacity **auto-scales**, but setting `CAPACITY` near expected distinct count still prevents ingestion hiccups during scale-up.

### Partition Sizing

Aim for partitions large enough to amortize overhead, small enough for granular lifecycle ops. Tens to a few hundred million rows per partition is a healthy target. Pick the partition unit accordingly:

| Ingestion volume | Suggested unit |
|------------------|----------------|
| Very high (M rows/hour) | `HOUR` |
| Typical | `DAY` |
| Low | `MONTH` |

### Scaling Strategies

- **Vertical**: bigger instance (more RAM/cores/NVMe)—often the simplest first move.
- **Read scale (Enterprise)**: add **read replicas** for query load.
- **Write scale (Enterprise)**: **multi-primary** ingestion for higher write throughput.
- **Tier cold data**: TTL + Parquet/object storage to cap hot-tier cost.

### Worked Example

- 50,000 rows/sec, ~60 bytes/row, 30-day retention:
  - daily ≈ 50,000 × 86,400 × 60 B ≈ **259 GB/day**
  - 30 days ≈ **~7.8 TB** raw (before compression), plus indexes/headroom.
- Mitigations: convert partitions >7 days to Parquet, keep raw TTL short, serve dashboards from a `1m`/`1h` materialized view, provision NVMe with ~50% headroom and RAM sized to the hot query window.

### Key Takeaways

- Estimate storage from **rows/day × bytes/row × retention**, then apply compression, SYMBOL savings, index overhead, and headroom.
- Size **RAM** for the OS page cache and O3 buffers; tune `cairo.o3.column.memory.size` for O3-heavy workloads.
- Size **`shared.worker.count`** to cores; use **NVMe**; budget object-store bandwidth for Enterprise tiers.
- Pre-size **symbol CAPACITY** and choose a partition unit yielding large-but-granular partitions.
- Scale vertically first, then read replicas / multi-primary; cap cost with TTL, Parquet, and materialized views.
