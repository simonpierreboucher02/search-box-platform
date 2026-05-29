# TimescaleDB
## 23. Metrics and Application Monitoring Use Case

### TimescaleDB as a Metrics Backend

Infrastructure and application metrics, CPU, memory, request rates, latencies, are time-series by nature. TimescaleDB serves as a durable, SQL-queryable metrics store, often as a long-term backend for **Prometheus** or as the primary store fed by **Telegraf**, with **Grafana** on top.

### Wide vs Narrow Schema

Two common models:

**Narrow (tag/value) model**, flexible for arbitrary metrics:

```sql
CREATE TABLE metrics (
    time   TIMESTAMPTZ NOT NULL,
    name   TEXT        NOT NULL,   -- metric name
    host   TEXT        NOT NULL,
    value  DOUBLE PRECISION,
    labels JSONB
);
SELECT create_hypertable('metrics', by_range('time', INTERVAL '6 hours'));
CREATE INDEX ON metrics (name, host, time DESC);
CREATE INDEX ON metrics USING GIN (labels);
```

**Wide model**, one column per metric, efficient when the metric set is fixed:

```sql
CREATE TABLE host_stats (
    time     TIMESTAMPTZ NOT NULL,
    host     TEXT        NOT NULL,
    cpu_pct  DOUBLE PRECISION,
    mem_pct  DOUBLE PRECISION,
    disk_pct DOUBLE PRECISION
);
SELECT create_hypertable('host_stats', by_range('time', INTERVAL '6 hours'));
```

### Prometheus Remote Write

Configure Prometheus to remote-write into TimescaleDB via an adapter so you keep Prometheus collection but gain durable, SQL-queryable long-term storage.

```yaml
# prometheus.yml
remote_write:
  - url: "http://prom-adapter:9201/write"
remote_read:
  - url: "http://prom-adapter:9201/read"
```

### Telegraf Direct Ingestion

```toml
[[outputs.postgresql]]
  connection = "host=tsdb user=telegraf dbname=metrics sslmode=require"
```

### Rollups and Percentiles

Latency monitoring needs percentiles. Use the Toolkit's `percentile_agg` in a continuous aggregate.

```sql
CREATE MATERIALIZED VIEW request_latency_1m
WITH (timescaledb.continuous) AS
SELECT time_bucket('1 minute', time) AS bucket,
       service,
       count(*)                       AS reqs,
       percentile_agg(latency_ms)     AS lat_agg
FROM requests
GROUP BY bucket, service
WITH NO DATA;

-- Query p95/p99 cheaply from the rollup
SELECT bucket, service,
       approx_percentile(0.95, lat_agg) AS p95,
       approx_percentile(0.99, lat_agg) AS p99
FROM request_latency_1m
WHERE bucket > now() - INTERVAL '6 hours';
```

### Counter Rates

Monotonic counters (requests, bytes) need reset-aware rate math via `counter_agg`.

```sql
SELECT service,
       rate(counter_agg(time, total_requests)) AS req_per_sec
FROM requests
WHERE time > now() - INTERVAL '5 minutes'
GROUP BY service;
```

### Lifecycle for Metrics

Metrics are extremely compressible (repetitive labels, smooth numeric series).

```sql
ALTER TABLE metrics SET (
  timescaledb.compress,
  timescaledb.compress_segmentby = 'name, host',
  timescaledb.compress_orderby   = 'time DESC');

SELECT add_columnstore_policy('metrics', after => INTERVAL '1 day');
SELECT add_retention_policy('metrics', drop_after => INTERVAL '14 days');
SELECT add_retention_policy('request_latency_1m', drop_after => INTERVAL '1 year');
```

### Grafana Dashboards

Grafana's TimescaleDB/PostgreSQL source supports `$__timeGroup`/`time_bucket` macros and template variables:

```sql
SELECT time_bucket('$__interval', time) AS time,
       host,
       avg(cpu_pct) AS cpu
FROM host_stats
WHERE $__timeFilter(time)
GROUP BY 1, host
ORDER BY 1;
```

### Key Takeaways

- Use a narrow tag/value schema for flexible metrics or a wide schema for fixed metric sets.
- Integrate via Prometheus remote-write or Telegraf; visualize in Grafana.
- Precompute percentiles with `percentile_agg` in continuous aggregates; use `counter_agg` for rates.
- Metrics compress exceptionally well, set `segmentby` to label columns.
- Aggressive short retention on raw + long retention on rollups controls cost.
