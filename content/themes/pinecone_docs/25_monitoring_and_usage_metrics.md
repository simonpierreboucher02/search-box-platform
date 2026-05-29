# Pinecone
## 25. Monitoring and Usage Metrics

Operating Pinecone in production requires visibility into **performance** (latency, throughput, errors), **capacity** (vector counts, storage), and **cost drivers** (read units, write units, inference tokens). Pinecone exposes metrics through the console, an API, and a Prometheus-compatible endpoint for integration with your observability stack.

### What to Monitor

| Category | Key metrics |
|----------|-------------|
| Performance | Query latency (p50/p95/p99), error rate, throughput (QPS) |
| Capacity | Total vector count, per-namespace counts, storage size, `index_fullness` (pod-based) |
| Cost | Read units, write units, storage GB, inference tokens |
| Reliability | 429 rate-limit responses, 5xx errors |

### Index Stats via SDK

`describe_index_stats` gives live counts you can log or alert on.

```python
index = pc.Index("products")
stats = index.describe_index_stats()
print("total:", stats["total_vector_count"])
for ns, info in stats["namespaces"].items():
    print(ns, info["vector_count"])
```

Use this to track growth, detect ingestion stalls, and verify deletes.

### Metrics Endpoint (Prometheus)

Pinecone provides a metrics endpoint that exposes index-level time series in Prometheus format. Scrape it into Prometheus/Grafana, Datadog, or any compatible system.

```yaml
# prometheus.yml (sketch)
scrape_configs:
  - job_name: pinecone
    metrics_path: /metrics
    scheme: https
    authorization:
      credentials: "YOUR_PINECONE_API_KEY"
    static_configs:
      - targets: ["metrics.<region>.pinecone.io"]
```

Typical exported series include request counts, request latency, vector counts, and storage. Build dashboards for p95 latency, QPS, and error ratios; alert on latency spikes and rising 429s.

### Console Dashboards

The Pinecone console shows per-index and per-project usage: query/upsert volume, latency, storage, and read/write unit consumption. Use it for at-a-glance health and cost trends without standing up your own stack.

### Application-Side Instrumentation

Wrap calls to capture client-perceived latency and errors, which include network time the server metrics do not.

```python
import time, logging

def timed_query(index, **kwargs):
    t0 = time.perf_counter()
    try:
        res = index.query(**kwargs)
        return res
    finally:
        ms = (time.perf_counter() - t0) * 1000
        logging.info("pinecone.query.ms=%0.1f topk=%s", ms, kwargs.get("top_k"))
```

Emit these to your APM (Datadog, OpenTelemetry) tagged by namespace, index, and endpoint.

### Alerting Recommendations

| Condition | Why it matters |
|-----------|----------------|
| p95 latency > target | Degraded UX; consider dedicated read nodes |
| Rising 429 responses | Hitting rate limits; back off or request higher limits |
| 5xx errors | Service/connectivity issues; check status page |
| Sudden vector-count drop | Unexpected deletes; investigate |
| Storage growth slope | Cost forecasting and capacity planning |

### Cost Attribution

Read units, write units, and inference tokens map to dollars. Tag usage by **index** and **namespace** so you can attribute cost to tenants or features and feed chargeback/optimization. Watch read units especially — large `top_k`, `include_values`, and reranking all increase them.

### Health and Status

Subscribe to Pinecone's **status page** for incident notifications, and surface `describe_index().status` readiness checks in your deploy pipelines so you do not route traffic to an index that is not ready.

### Key Takeaways

- Monitor performance (latency/errors), capacity (counts/storage), and cost (RU/WU/tokens).
- `describe_index_stats` gives live per-namespace counts for growth and verification.
- Scrape the Prometheus metrics endpoint into Grafana/Datadog for dashboards and alerts.
- Instrument client-side latency and errors for end-to-end visibility.
- Alert on p95 latency, rising 429s, 5xx, and unexpected count changes.

### References

- Monitoring: https://docs.pinecone.io/guides/production/monitoring
- Usage metrics: https://docs.pinecone.io/guides/production/measure-usage
