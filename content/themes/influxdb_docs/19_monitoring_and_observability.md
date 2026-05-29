# InfluxDB
## 19. Monitoring and Observability

### Monitoring the Monitor

InfluxDB is often the backbone of an observability stack, so monitoring InfluxDB itself is essential. You need visibility into ingest health, query performance, storage growth, compaction, and resource usage.

### Health and Readiness Endpoints

InfluxDB 3 exposes HTTP health endpoints suitable for load balancers and orchestration probes:

```bash
# Liveness/health
curl http://localhost:8181/health

# Readiness (ready to serve)
curl http://localhost:8181/ping
```

A healthy response (HTTP 200) confirms the server is up. Use these in Kubernetes liveness/readiness probes and LB health checks.

### Prometheus Metrics

InfluxDB 3 exposes internal metrics in **Prometheus exposition format**, typically at `/metrics`:

```bash
curl http://localhost:8181/metrics
```

Scrape these with Prometheus and visualize in Grafana. Key metric categories:

| Category | What to watch |
|----------|---------------|
| Ingest | write request rate, bytes/points ingested, write errors |
| WAL | flush rate, flush latency, buffer size |
| Query | query count, latency percentiles, errors |
| Compaction | files compacted, compaction duration, backlog |
| Object store | read/write operations, latency, errors |
| Resources | CPU, memory (Arrow buffer), goroutine/thread counts |

A minimal Prometheus scrape config:

```yaml
scrape_configs:
  - job_name: influxdb3
    metrics_path: /metrics
    static_configs:
      - targets: ['influxdb-host:8181']
    authorization:
      type: Bearer
      credentials: 'apiv3_your_token'
```

### Self-Monitoring with InfluxDB

You can also write InfluxDB's own metrics back into InfluxDB using **Telegraf**, then dashboard them in Grafana/Explorer. Telegraf input plugins can scrape the Prometheus endpoint:

```toml
[[inputs.prometheus]]
  urls = ["http://localhost:8181/metrics"]
  [inputs.prometheus.http_headers]
    Authorization = "Bearer apiv3_your_token"

[[outputs.influxdb_v2]]
  urls = ["http://localhost:8181"]
  token = "apiv3_your_token"
  bucket = "monitoring"
```

### Logs

InfluxDB 3 logs structured output to stdout/stderr. Control verbosity with the log level:

```bash
influxdb3 serve --node-id host01 --object-store file --data-dir ~/.influxdb3 \
  --log-filter info     # or debug, warn, error
```

```bash
# Under systemd
journalctl -u influxdb3 -f
```

Ship logs to a central system (Loki, Elasticsearch, CloudWatch) for retention and correlation.

### Key Signals and Alerts

Set alerts on leading indicators of trouble:

| Signal | Alert when... |
|--------|---------------|
| Write error rate | > 0 sustained (ingest failing) |
| Query latency p99 | exceeds SLO |
| WAL flush latency | rising (slow object store) |
| Compaction backlog | growing (small-files problem returning) |
| Object store errors | non-zero |
| Memory usage | near limit (buffer pressure) |
| Disk (WAL dir) | filling up |
| Node health check | failing |

### Monitoring in InfluxDB 2.x

v2 ships built-in monitoring: an internal `_monitoring` bucket, alerting via **Checks and Notification Rules** in the UI, and a Prometheus `/metrics` endpoint. You can build dashboards directly in the v2 UI or Grafana.

### Monitoring in InfluxDB 1.x

v1 exposes internal statistics via `SHOW STATS` and `SHOW DIAGNOSTICS`, and the `_internal` database records runtime metrics:

```sql
SHOW STATS
SHOW DIAGNOSTICS
SELECT * FROM "_internal"."monitor"."write" WHERE time > now() - 1h
```

### Building an Observability Dashboard

A practical InfluxDB monitoring dashboard (in Grafana) includes:

1. Ingest rate (points/sec) and write error rate.
2. Query throughput and latency percentiles.
3. WAL flush latency and buffer size.
4. Compaction duration and backlog.
5. Object-store operation latency and errors.
6. Host CPU, memory, disk.

### Key Takeaways

- Use `/health` and `/ping` for probes and the **Prometheus `/metrics`** endpoint for detailed telemetry.
- Watch **ingest errors, query latency, WAL flush latency, compaction backlog, and memory** as primary signals.
- Self-monitor by scraping `/metrics` with **Telegraf/Prometheus** and dashboarding in **Grafana**.
- v2 has built-in checks/notifications; v1 exposes `SHOW STATS`/`_internal` metrics.
