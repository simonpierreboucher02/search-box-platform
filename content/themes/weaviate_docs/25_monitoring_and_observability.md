# Weaviate
## 25. Monitoring and Observability

Running Weaviate in production requires visibility into its health, resource usage, and query behavior. Weaviate exposes **Prometheus metrics**, structured **logs**, and **health endpoints**, which integrate with standard observability stacks (Prometheus, Grafana, Loki, OpenTelemetry-compatible collectors).

### Health and Readiness Endpoints

Weaviate provides well-known endpoints for liveness/readiness probes — essential for Kubernetes.

```bash
curl http://localhost:8080/v1/.well-known/live    # process is alive
curl http://localhost:8080/v1/.well-known/ready   # ready to serve traffic
```

```yaml
# Kubernetes probes
livenessProbe:
  httpGet: { path: /v1/.well-known/live, port: 8080 }
readinessProbe:
  httpGet: { path: /v1/.well-known/ready, port: 8080 }
```

### Enabling Prometheus Metrics

```yaml
environment:
  PROMETHEUS_MONITORING_ENABLED: 'true'
  PROMETHEUS_MONITORING_PORT: '2112'
  PROMETHEUS_MONITORING_GROUP: 'true'   # group metrics by collection
```

Scrape config:

```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'weaviate'
    static_configs:
      - targets: ['weaviate:2112']
```

### Key Metrics to Watch

| Metric area | What it tells you |
|-------------|-------------------|
| `object_count` | Number of objects per collection/shard. |
| Query latency histograms | p50/p95/p99 search latency. |
| `requests_total` | Throughput and error counts by operation. |
| Import / batch durations | Ingestion performance. |
| `vector_index_*` | HNSW size, tombstones, async-index queue. |
| Heap / memory usage | Memory pressure (HNSW is in-RAM). |
| `startup_*` | Time to load indexes after restart. |
| LSM / compaction metrics | Disk and compaction behavior. |

### Cluster and Node Status

```python
import weaviate

client = weaviate.connect_to_local()

# Node-level info: status, shard counts, versions
nodes = client.cluster.nodes(output="verbose")
for n in nodes:
    print(n.name, n.status, n.version)

# Cluster statistics (Raft leader, peers)
stats = client.cluster.query_cluster_statistics()
print(stats)
client.close()
```

### REST Nodes Endpoint

```bash
curl http://localhost:8080/v1/nodes?output=verbose
```

Returns per-node status, shard counts, object counts, and the Weaviate version — useful for detecting unbalanced shards or lagging replicas.

### Logging

Weaviate emits structured logs controlled by environment variables.

```yaml
environment:
  LOG_LEVEL: 'info'      # debug | info | warning | error
  LOG_FORMAT: 'json'     # json (for log aggregators) or text
```

Ship JSON logs to Loki, Elasticsearch, or a cloud logging service for searchability and alerting.

### Grafana Dashboards

Weaviate publishes reference **Grafana dashboards** covering query latency, import throughput, object counts, heap usage, and index health. Import them and point them at your Prometheus data source for instant visibility.

### Alerting Recommendations

Set alerts on:

- **Readiness** failing or pods restarting.
- **p99 latency** breaching your SLO.
- **Memory** approaching node limits (risk of OOM).
- **Error rate** on read/write operations.
- **Async index queue** growth (indexing falling behind).
- **Raft leader** instability / frequent elections.
- **Disk usage** approaching capacity (compaction needs headroom).

### Distributed Tracing

For end-to-end latency analysis across services, instrument your application's calls to Weaviate with your tracing system; correlate spans with Weaviate's latency metrics to localize bottlenecks (network, vectorization, search, or generation).

### Best Practices

- Enable Prometheus metrics and import the official Grafana dashboards from day one.
- Use JSON logs into a central aggregator.
- Configure K8s liveness/readiness probes on the well-known endpoints.
- Watch memory closely — HNSW lives in RAM; OOM kills are the most common failure mode.
- Alert on latency, errors, memory, async-index lag, and Raft health.

### Key Takeaways

- Weaviate exposes Prometheus metrics, structured logs, and health endpoints.
- Enable metrics via `PROMETHEUS_MONITORING_ENABLED` and scrape port 2112.
- Use `client.cluster.nodes()` / the nodes REST endpoint for shard and node status.
- Alert on memory, latency, errors, indexing lag, and Raft leader stability.

### References

- Monitoring: https://docs.weaviate.io/deploy/configuration/monitoring
- Nodes API: https://docs.weaviate.io/weaviate/api/rest
