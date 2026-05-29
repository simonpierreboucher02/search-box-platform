# TimescaleDB
## 5. Core Concepts and Terminology

This chapter is a reference glossary tying together the vocabulary used throughout the rest of the documentation.

### Hypertable

A virtual table that the application reads and writes. It transparently partitions data into chunks. Created with `create_hypertable`.

### Chunk

A physical child table holding one partition range of a hypertable's data. Chunks are created automatically and are the unit of compression, retention (drop), reorder, and tiering.

```sql
SELECT show_chunks('metrics', older_than => INTERVAL '7 days');
```

### Dimension

A column used to partition a hypertable. The **range dimension** (time) is required; **space (hash) dimensions** are optional. Listed via `dimensions` view.

```sql
SELECT * FROM timescaledb_information.dimensions
WHERE hypertable_name = 'metrics';
```

### Hypercore (Rowstore + Columnstore)

The hybrid storage engine. **Rowstore** holds recent, frequently mutated data as a normal heap. **Columnstore** holds older chunks in compressed, columnar form for analytics. A chunk transitions row → column when compressed.

### Continuous Aggregate

An automatically and incrementally refreshed materialized view over a hypertable, used for precomputed rollups (e.g., hourly averages). Built on `time_bucket`.

```sql
CREATE MATERIALIZED VIEW metrics_hourly
WITH (timescaledb.continuous) AS
SELECT time_bucket('1 hour', time) AS bucket, device_id, avg(value)
FROM metrics GROUP BY bucket, device_id;
```

### Policy

A managed background job that automates a lifecycle action. The main policies:

| Policy | Function | Action |
|--------|----------|--------|
| Compression / columnstore | `add_columnstore_policy` | Compress chunks older than X |
| Retention | `add_retention_policy` | Drop chunks older than X |
| Continuous aggregate refresh | `add_continuous_aggregate_policy` | Refresh rollups |
| Reorder | `add_reorder_policy` | Cluster chunks on an index |
| Tiering (Cloud) | `add_tiering_policy` | Move chunks to object storage |

### Job

The scheduler unit. Every policy is implemented as a job; you can also create custom jobs that call any procedure.

```sql
SELECT * FROM timescaledb_information.jobs;
SELECT * FROM timescaledb_information.job_stats;
CALL run_job(1000);   -- run a job immediately by id
```

### Hyperfunctions

Time-series-specific SQL functions. Core examples:

| Function | Purpose |
|----------|---------|
| `time_bucket()` | Floor timestamps into fixed buckets |
| `time_bucket_gapfill()` | Buckets + fill missing intervals |
| `first()` / `last()` | First/last value ordered by another column |
| `locf()` / `interpolate()` | Fill gaps via carry-forward / linear interpolation |
| `histogram()` | Bucketed distribution |

Advanced hyperfunctions (percentile approximation, time-weighted averages, counter aggregates) come from the **`timescaledb_toolkit`** extension.

### Informational Schemas

TimescaleDB exposes metadata through the `timescaledb_information` schema:

```sql
SELECT * FROM timescaledb_information.hypertables;
SELECT * FROM timescaledb_information.chunks;
SELECT * FROM timescaledb_information.continuous_aggregates;
SELECT * FROM timescaledb_information.compression_settings;
```

### Watermark and Materialization

Continuous aggregates track a **materialization watermark**, the boundary up to which data has been materialized. Data after the watermark can be served live via **real-time aggregation** if enabled.

### Key Takeaways

- Hypertable → chunks → dimensions form the partitioning hierarchy.
- Hypercore = rowstore (hot) + columnstore (compressed, cold).
- Policies are automated jobs for compression, retention, refresh, reorder, and tiering.
- Hyperfunctions (and the Toolkit) provide time-series-native SQL.
- The `timescaledb_information` schema is your window into metadata and job health.
