# TimescaleDB
## 19. Monitoring and Observability

### What To Monitor

A healthy TimescaleDB deployment needs visibility into three areas: **database health** (connections, locks, replication, vacuum), **time-series internals** (chunks, compression, jobs, CAGGs), and **workload** (slow queries, ingest rate).

### TimescaleDB Information Views

The `timescaledb_information` schema is the primary introspection surface.

```sql
-- Hypertables overview
SELECT hypertable_name, num_chunks,
       pg_size_pretty(hypertable_size(format('%I.%I', hypertable_schema, hypertable_name)::regclass)) AS size
FROM timescaledb_information.hypertables;

-- Chunk detail
SELECT hypertable_name, count(*) AS chunks,
       count(*) FILTER (WHERE is_compressed) AS compressed
FROM timescaledb_information.chunks
GROUP BY hypertable_name;
```

### Monitoring Background Jobs

Policies are jobs, watch them for failures (a silently failing compression or retention job is a common incident).

```sql
SELECT job_id, application_name,
       last_run_status, last_successful_finish,
       total_runs, total_failures, next_start
FROM timescaledb_information.job_stats
JOIN timescaledb_information.jobs USING (job_id)
ORDER BY total_failures DESC;
```

Alert if `total_failures` grows or `last_successful_finish` falls far behind `next_start`.

### Compression Effectiveness

```sql
SELECT * FROM hypertable_compression_stats('metrics');
```

Track the compression ratio over time; a falling ratio may indicate poor `segmentby` choices or low-cardinality drift.

### Continuous Aggregate Lag

Watch how far behind the materialization watermark is relative to now, large lag means dashboards show stale rollups.

```sql
SELECT view_name, materialization_hypertable_name
FROM timescaledb_information.continuous_aggregates;
```

### Standard PostgreSQL Metrics

```sql
-- Connections
SELECT count(*), state FROM pg_stat_activity GROUP BY state;

-- Replication lag
SELECT client_addr, replay_lag FROM pg_stat_replication;

-- Cache hit ratio (aim > 0.99)
SELECT sum(blks_hit)::float / nullif(sum(blks_hit + blks_read),0) AS cache_hit_ratio
FROM pg_stat_database;

-- Bloat / vacuum
SELECT relname, n_dead_tup, last_autovacuum
FROM pg_stat_user_tables ORDER BY n_dead_tup DESC LIMIT 10;
```

### Slow Query Analysis

```sql
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

SELECT substring(query,1,60) AS q, calls,
       round(mean_exec_time::numeric,2) AS avg_ms, rows
FROM pg_stat_statements
ORDER BY mean_exec_time DESC LIMIT 15;
```

### Prometheus + Grafana

The common stack exports PostgreSQL metrics via **postgres_exporter** and visualizes them in **Grafana**. Grafana has first-class PostgreSQL/TimescaleDB data sources, so you can also dashboard the time-series data itself.

```yaml
# prometheus.yml scrape job
scrape_configs:
  - job_name: postgres
    static_configs:
      - targets: ['postgres-exporter:9187']
```

Add custom queries to postgres_exporter to surface `timescaledb_information` metrics (chunk counts, job failures, compression ratio).

### Alerting Priorities

| Alert | Condition |
|-------|-----------|
| Job failures | `total_failures` increasing |
| Disk usage | > 80% of volume |
| Replication lag | `replay_lag` > threshold |
| Low cache hit | `< 0.95` sustained |
| CAGG staleness | watermark far behind now |
| Long-running queries | duration > N seconds |

### Tiger Cloud Observability

Tiger Cloud provides built-in dashboards for CPU, memory, IOPS, storage tiers, query insights, and job status, plus exportable metrics, reducing the need to assemble the stack yourself.

### Key Takeaways

- Use `timescaledb_information` views for chunks, jobs, compression, and CAGG state.
- Monitoring background job failures is essential, broken policies cause silent disk/staleness issues.
- Track standard PostgreSQL health: connections, replication lag, cache hit ratio, bloat.
- Use pg_stat_statements for slow queries and Prometheus+Grafana for dashboards/alerts.
- Tiger Cloud bundles observability out of the box.
