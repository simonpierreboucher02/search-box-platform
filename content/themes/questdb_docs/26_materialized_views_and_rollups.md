# QuestDB
## 26. Materialized Views And Rollups

**Materialized views** pre-compute and persist the result of an aggregation query, refreshing as base data changes. They are central to fast dashboards, tiered retention, and efficient rollups in QuestDB.

### What Is A Materialized View?

Unlike a regular view (a saved query executed on demand), a **materialized view** stores its results physically and keeps them up to date. Queries against the view read pre-aggregated data—orders of magnitude faster than recomputing from raw rows.

### Creating A Materialized View

```sql
CREATE MATERIALIZED VIEW trades_1h AS (
    SELECT ts, symbol,
           first(price) AS open, max(price) AS high,
           min(price)  AS low,  last(price) AS close,
           sum(amount) AS volume
    FROM trades
    SAMPLE BY 1h
) PARTITION BY DAY;
```

The view itself is a time-partitioned, WAL-backed table; you can apply `TTL`, indexes, and query it like any table.

### Refresh Modes

Recent QuestDB versions support several refresh strategies:

| Mode | Behavior | When to use |
|------|----------|-------------|
| **Incremental** | Auto-refreshes as new base data is committed | Real-time dashboards |
| **TIMER** | Refreshes on a fixed schedule | Periodic rollups |
| **MANUAL** | Refresh only on explicit command | Controlled/batch refreshes |
| **PERIOD** | Time-zone-aware, calendar-scheduled; includes only complete buckets | Daily/weekly reports respecting time zones |

```sql
-- Manual / full refresh
REFRESH MATERIALIZED VIEW trades_1h FULL;
```

Incremental refresh uses an efficient **replace commit** mechanism so only affected buckets are recomputed, and refreshes can be **deferred/delayed** to batch work.

### Querying A Materialized View

```sql
SELECT ts, symbol, close, volume
FROM trades_1h
WHERE ts IN '2026-05-29' AND symbol = 'BTC-USD';
```

Dashboards point at the view for snappy reads instead of scanning raw ticks.

### Tiered Retention With Views

Combine short raw retention with long-lived rollups:

```sql
-- Raw data: keep 7 days
ALTER TABLE trades SET TTL 7 DAYS;

-- Hourly rollup: keep 2 years
ALTER MATERIALIZED VIEW trades_1h SET TTL 2 YEARS;
```

This dramatically reduces storage while preserving long-term analytics.

### Chained Rollups

Build coarser views from finer ones:

```sql
CREATE MATERIALIZED VIEW trades_1d AS (
    SELECT ts, symbol,
           first(open) AS open, max(high) AS high,
           min(low)   AS low,  last(close) AS close,
           sum(volume) AS volume
    FROM trades_1h
    SAMPLE BY 1d
) PARTITION BY MONTH;
```

### Replication Of Materialized Views (Enterprise)

In Enterprise, materialized views are fully **replicated** and stay synchronized across primary/replica topologies. After a failover, the promoted replica already holds the same pre-computed views, ready to serve immediately.

### Managing Views

```sql
SHOW MATERIALIZED VIEWS;
SELECT * FROM materialized_views();
DROP MATERIALIZED VIEW trades_1h;
```

### Best Practices

- Roll up to the granularity your dashboards actually query (`1m`, `1h`, `1d`).
- Use **incremental** refresh for live dashboards; **PERIOD** for time-zone-correct daily/weekly reports.
- Give rollups longer **TTL** than raw data to enable cheap long-term analysis.
- Avoid over-creating views; each adds write/refresh overhead.
- Chain views (`1m → 1h → 1d`) to keep each refresh small.

### Key Takeaways

- **Materialized views** persist and auto-maintain aggregations for fast reads.
- Refresh modes: **Incremental**, **TIMER**, **MANUAL**, **PERIOD** (calendar/time-zone aware, complete buckets only).
- Power **tiered retention**: short raw TTL + long rollup TTL.
- **Chain** views for multi-granularity rollups; Enterprise **replicates** views across primary/replica.
- Match rollup granularity to dashboard needs and avoid view sprawl.
