# TimescaleDB
## 27. Real-Time Analytics and Dashboards

### Goal: Fresh Data, Fast Queries

Real-time analytics demands two things at once: **low query latency** and **up-to-the-second freshness**. TimescaleDB delivers both by combining **continuous aggregates** (precomputed history), **real-time aggregation** (live newest data), **compression** (fast columnar scans), and **chunk exclusion** (touch only relevant data).

### Real-Time Continuous Aggregates

A real-time aggregate merges materialized buckets with the latest unmaterialized rows so a query is always current without waiting for a refresh. In **2.13+ it is opt-in**:

```sql
ALTER MATERIALIZED VIEW dashboard_1m
SET (timescaledb.materialized_only = false);   -- enable real-time
```

Now a dashboard query reads cheap materialized buckets plus a small on-the-fly computation over the most recent interval.

### A Dashboard-Ready Rollup

```sql
CREATE MATERIALIZED VIEW dashboard_1m
WITH (timescaledb.continuous) AS
SELECT time_bucket('1 minute', time) AS bucket,
       service,
       count(*)                   AS requests,
       avg(latency_ms)            AS avg_latency,
       percentile_agg(latency_ms) AS lat_agg
FROM requests
GROUP BY bucket, service
WITH NO DATA;

SELECT add_continuous_aggregate_policy('dashboard_1m',
    start_offset => INTERVAL '15 minutes',
    end_offset   => INTERVAL '1 minute',
    schedule_interval => INTERVAL '1 minute');

ALTER MATERIALIZED VIEW dashboard_1m
SET (timescaledb.materialized_only = false);
```

### Multi-Resolution Dashboards

Serve different zoom levels from different rollups (1m, 1h, 1d) to keep every query cheap. Build them hierarchically so coarse views derive from finer ones.

```sql
-- Coarse view from the 1m rollup
CREATE MATERIALIZED VIEW dashboard_1h
WITH (timescaledb.continuous) AS
SELECT time_bucket('1 hour', bucket) AS hour, service,
       sum(requests) AS requests,
       rollup(lat_agg) AS lat_agg
FROM dashboard_1m
GROUP BY hour, service
WITH NO DATA;
```

### Grafana Integration

Grafana's TimescaleDB/PostgreSQL source supports time macros so the same panel adapts resolution to the selected range:

```sql
SELECT time_bucket('$__interval', bucket) AS time,
       service,
       sum(requests) AS requests
FROM dashboard_1m
WHERE $__timeFilter(bucket)
GROUP BY 1, service
ORDER BY 1;
```

Use a panel-level threshold to pick the right rollup (raw vs 1m vs 1h) based on `$__interval`.

### Keeping Latency Low

| Technique | Benefit |
|-----------|---------|
| Continuous aggregates | Avoid recomputing history per query |
| Real-time mode | Freshness without refresh waits |
| Compression | Faster columnar scans of cold data |
| Tight time filters | Chunk exclusion limits scanned data |
| Proper indexes | Fast filtered/latest lookups |
| Read replica | Isolate dashboards from ingest load |

### Live "Latest State" Panels

```sql
SELECT service, last(avg_latency, bucket) AS current_latency
FROM dashboard_1m
WHERE bucket > now() - INTERVAL '5 minutes'
GROUP BY service;
```

### Trade-offs of Real-Time Mode

Real-time aggregation computes the newest interval on the fly, which adds a little cost per query. If a few minutes of staleness is acceptable, leave `materialized_only = true` for the lowest latency; enable real-time when sub-minute freshness matters.

### Key Takeaways

- Combine continuous aggregates (history) with real-time mode (latest data) for fresh, fast dashboards.
- Real-time aggregation is opt-in since 2.13 via `materialized_only = false`.
- Build multi-resolution hierarchical rollups and let Grafana pick resolution with `$__interval`.
- Keep time filters tight and compress cold data for low latency.
- Offload dashboards to read replicas to protect ingest performance.
