# QuestDB
## 19. Monitoring And Metrics

Operating QuestDB in production requires visibility into ingestion rate, query latency, WAL apply lag, memory, and disk. QuestDB exposes a **Prometheus-compatible metrics endpoint**, a **health check**, structured logs, and informative **system tables**.

### The Metrics Endpoint (Port 9003)

QuestDB serves Prometheus metrics and a health check on **port 9003**:

```ini
metrics.enabled=true
```

```bash
# Scrape metrics
curl http://localhost:9003/metrics

# Health/readiness
curl http://localhost:9003/status
```

The `/metrics` endpoint returns engine, memory, query, and ingestion statistics in Prometheus exposition format.

### Key Metrics To Watch

| Metric area | What it tells you |
|-------------|-------------------|
| ILP/PGWire ingestion rate | Rows/bytes ingested per second |
| WAL apply lag | Gap between received and applied data |
| Query count / latency | Throughput and slow queries |
| JVM/native memory | Heap and off-heap usage |
| Page cache / mmap | Working-set residency |
| Open file descriptors | Risk of fd exhaustion |
| Disk usage per table/partition | Capacity planning |
| (Enterprise) replication lag | Replica freshness, upload/download bytes |

### Prometheus Scrape Configuration

```yaml
scrape_configs:
  - job_name: questdb
    metrics_path: /metrics
    static_configs:
      - targets: ['questdb-host:9003']
```

In Kubernetes, enable the metrics endpoint via Helm `values.yaml` and add a `ServiceMonitor` (Prometheus Operator) or annotation-based scrape.

### System Tables For Live Introspection

QuestDB exposes virtual tables you can query with SQL:

```sql
-- Tables and their WAL/partition/dedup settings
SELECT * FROM tables();

-- WAL apply progress: sequencerTxn vs writerTxn
SELECT * FROM wal_tables();

-- Partition sizes and row counts
SELECT * FROM table_partitions('trades');

-- Currently running / recent queries
SELECT * FROM query_activity();

-- Memory usage breakdown
SELECT * FROM memory_metrics();
```

`wal_tables()` is the go-to for apply-lag alerting: a persistently growing `(sequencerTxn - writerTxn)` gap means the apply job is behind.

### Logging

QuestDB writes structured logs to `log/`. Configure verbosity in `conf/log.conf`:

```ini
writers=stdout,file
w.file.class=io.questdb.log.LogFileWriter
w.file.location=log/questdb.log.${date:yyyyMMdd}
w.file.level=INFO,ERROR
```

Ship logs to Loki/Elasticsearch/CloudWatch for centralized search and alerting on `ERROR`/`CRITICAL` lines.

### Grafana For QuestDB Self-Monitoring

A common pattern: scrape QuestDB's own `/metrics` with Telegraf or Prometheus, store in QuestDB (or Prometheus), and visualize in Grafana. Community templates provide ready-made dashboards covering ingestion, query, and resource panels. You can also use Prometheus + Loki + Grafana to monitor QuestDB running in Kubernetes.

### Alerting Recommendations

| Alert | Condition |
|-------|-----------|
| Apply lag high | `wal_tables()` gap grows steadily |
| Disk pressure | Free space < threshold; partition growth spike |
| Ingestion stalled | ILP/PGWire rate drops to zero unexpectedly |
| Slow queries | p95 query latency above SLO |
| FD exhaustion | Open fds near OS limit |
| Replication lag (Enterprise) | Replica behind primary beyond RPO |
| Process down | `/status` non-OK or scrape failure |

### Capacity-Oriented Monitoring

Track disk growth per table/partition over time to forecast when to add storage, tighten TTL, or convert partitions to Parquet. Combine with ingestion-rate metrics to project future footprint.

### Key Takeaways

- Enable **`metrics.enabled=true`**; scrape **`/metrics`** on port 9003 with Prometheus and check **`/status`** for health.
- Watch **ingestion rate, WAL apply lag, query latency, memory, disk, and file descriptors**.
- Use **system tables** (`tables()`, `wal_tables()`, `table_partitions()`, `query_activity()`, `memory_metrics()`) for live SQL introspection.
- Centralize logs and build **Grafana** dashboards; alert on apply lag, disk, slow queries, and process health.
- In Enterprise, also monitor **replication lag** per table.
