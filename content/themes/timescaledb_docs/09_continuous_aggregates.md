# TimescaleDB
## 9. Continuous Aggregates

### The Problem They Solve

Recomputing `avg`/`sum`/`count` over millions of rows on every dashboard refresh is wasteful. A **continuous aggregate (CAGG)** is a materialized view over a hypertable that is **incrementally and automatically refreshed**, only newly changed time ranges are recomputed, not the whole dataset.

### Creating a Continuous Aggregate

```sql
CREATE MATERIALIZED VIEW conditions_hourly
WITH (timescaledb.continuous) AS
SELECT time_bucket('1 hour', time) AS bucket,
       device_id,
       avg(temperature) AS avg_temp,
       max(temperature) AS max_temp,
       min(temperature) AS min_temp,
       count(*)         AS samples
FROM conditions
GROUP BY bucket, device_id
WITH NO DATA;
```

`WITH NO DATA` creates the structure without materializing history immediately (fast); you materialize later via the refresh policy or a manual refresh.

### Refresh Policies

A **refresh policy** keeps the CAGG current in the background. The three parameters:

| Parameter | Meaning |
|-----------|---------|
| `start_offset` | How far back from now to refresh (older boundary) |
| `end_offset` | How recent to refresh (leave very recent data alone) |
| `schedule_interval` | How often the job runs |

```sql
SELECT add_continuous_aggregate_policy('conditions_hourly',
    start_offset      => INTERVAL '3 hours',
    end_offset        => INTERVAL '1 hour',
    schedule_interval => INTERVAL '1 hour');
```

Set `end_offset` to at least one bucket width so you never materialize a still-filling bucket.

### Manual Refresh

```sql
CALL refresh_continuous_aggregate('conditions_hourly',
     '2026-05-01', '2026-05-29');
```

### Real-Time Aggregation

**Real-time aggregates** transparently combine materialized data with the most recent, not-yet-materialized rows from the source, giving up-to-the-second results. In **TimescaleDB 2.13+ it is disabled by default** and enabled per view:

```sql
ALTER MATERIALIZED VIEW conditions_hourly
SET (timescaledb.materialized_only = false);  -- enable real-time
```

When `materialized_only = true`, queries return only materialized buckets (faster, but excludes the newest interval).

### Querying a Continuous Aggregate

Query it like any view, with the planner only scanning relevant buckets:

```sql
SELECT bucket, device_id, avg_temp
FROM conditions_hourly
WHERE bucket > now() - INTERVAL '7 days'
ORDER BY bucket;
```

### Hierarchical Continuous Aggregates

You can build a CAGG **on top of another CAGG**, e.g., daily rollups from hourly rollups, reducing recomputation cost.

```sql
CREATE MATERIALIZED VIEW conditions_daily
WITH (timescaledb.continuous) AS
SELECT time_bucket('1 day', bucket) AS day,
       device_id,
       avg(avg_temp) AS avg_temp,
       max(max_temp) AS max_temp
FROM conditions_hourly
GROUP BY day, device_id
WITH NO DATA;
```

### Compression and Retention on CAGGs

Continuous aggregates are themselves backed by hypertables, so you can compress them and apply retention, keeping fine-grained raw data short-lived while preserving long-term rollups.

```sql
ALTER MATERIALIZED VIEW conditions_hourly
  SET (timescaledb.compress = true);
SELECT add_retention_policy('conditions_hourly', INTERVAL '2 years');
```

### Restrictions To Remember

- Must use `time_bucket` on the hypertable's time column in the `GROUP BY`.
- Not every aggregate is supported directly; non-parallelizable or ordered-set aggregates may be restricted. Most common aggregates plus many Toolkit aggregates work.
- The retention on the source must be **longer than** the CAGG refresh window, or you may drop data before it materializes.

### Key Takeaways

- CAGGs are incrementally refreshed materialized rollups built on `time_bucket`.
- Tune `start_offset`/`end_offset`/`schedule_interval`; keep `end_offset` ≥ one bucket.
- Real-time aggregation is opt-in since 2.13 via `materialized_only = false`.
- Stack hierarchical CAGGs and apply compression/retention to them.
- Ensure source retention outlives the CAGG refresh window.
