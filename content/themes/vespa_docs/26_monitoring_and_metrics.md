# Vespa
## 26. Monitoring And Metrics

Operating Vespa in production means continuously watching latency, throughput, resource utilization, and data health. Vespa exposes a rich set of **metrics** and **health endpoints**, and integrates with the common observability stacks — **Prometheus/Grafana, Datadog, and CloudWatch** — plus a JSON HTTP API for custom pipelines.

### Health And Status Endpoints

Every node exposes state endpoints; the container's are the primary application-level checks:

```bash
# Per-service health
curl http://localhost:8080/state/v1/health

# All metrics for a node (JSON)
curl http://localhost:8080/state/v1/metrics

# Application readiness
curl http://localhost:8080/ApplicationStatus

# Cluster-wide metrics aggregation
curl http://localhost:8080/metrics/v2/values
curl http://localhost:8080/prometheus/v1/values   # Prometheus format
```

### Metric Categories

| Category | Example metrics | Tells you |
|----------|-----------------|-----------|
| **Query latency** | `query_latency.95percentile`, `.99percentile` | Tail responsiveness |
| **Throughput** | `queries.rate`, `feed.operations.rate` | Load levels |
| **Matching/ranking** | `content.proton.documentdb.matching.*` | Where ranking time goes |
| **Resources** | `cpu.util`, `memory.rss`, `disk.util` | Capacity headroom |
| **Content health** | `content.proton.resource_usage.*`, `vds.idealstate.merge_bucket.*` | Rebalancing, feed-block risk |
| **Coverage** | `degraded_queries.rate`, coverage in responses | Graceful degradation rate |
| **Documents** | `content.proton.documentdb.documents.active` | Corpus size per node |

### Integrations

Vespa provides metric integration with **CloudWatch, Datadog, and Prometheus/Grafana**, plus the JSON HTTP API — giving multiple options for monitoring.

**Prometheus** — scrape the Prometheus endpoint:

```yaml
scrape_configs:
  - job_name: vespa
    metrics_path: /prometheus/v1/values
    static_configs:
      - targets: ['vespa-container:8080']
```

**Vespa Cloud** ships metrics to your tenant console and can forward to Datadog/CloudWatch with provided integrations and dashboards.

### Custom Metric Sets

Define which metrics are exposed via a **consumer** configuration so external systems get exactly the set they need:

```xml
<admin version="2.0">
  <metrics>
    <consumer id="prometheus">
      <metric id="query_latency.95percentile"/>
      <metric id="content.proton.resource_usage.memory.average"/>
    </consumer>
  </metrics>
</admin>
```

### Key Dashboards To Build

1. **Query latency** (p50/p95/p99) and **QPS** per container cluster.
2. **Feed throughput** and **feed latency**, plus error rate.
3. **Resource usage** (CPU, memory, disk) per content node, with **feed-block** thresholds marked.
4. **Coverage / degraded queries** to catch silent recall loss.
5. **Rebalancing / merge** activity during topology changes.
6. **ANN recall proxies** if running vector search (e.g., distance distributions).

### Alerting Guidelines

| Alert on | Why |
|----------|-----|
| p99 latency above SLA | User-facing slowness |
| Memory/disk near feed-block limit | Imminent write blocking |
| Sustained degraded/coverage < 100% | Capacity or node issues |
| Feed error rate spike | Ingestion failures |
| Node down / cluster state change | Reduced redundancy |

### Logs And Tracing

Vespa centralizes logs through its log server (self-hosted) or the Cloud console. Combine logs with **query tracing** (`trace.level`) for deep latency diagnosis on specific slow requests. Access logs capture per-query timing, status, and the rank profile used.

### Distributed Tracing And LLM Observability

For RAG/LLM workloads, propagate request IDs through container searchers and correlate Vespa query traces with downstream LLM-call latency. Pair Vespa metrics with an LLM observability tool to attribute end-to-end RAG latency between retrieval and generation.

### Health-Check Automation

Wire `state/v1/health` into your orchestrator (Kubernetes liveness/readiness, load balancer health checks) so unhealthy container nodes are removed from rotation automatically.

```bash
curl -fsS http://localhost:8080/state/v1/health | grep '"code":"up"'
```

### Key Takeaways

- Vespa exposes **`/state/v1/metrics`**, **`/metrics/v2/values`**, and a **Prometheus** endpoint; health via **`/state/v1/health`**.
- Built-in integrations for **Prometheus/Grafana, Datadog, CloudWatch**.
- Track **latency percentiles, throughput, resource usage, coverage/degraded, and rebalancing**; alert before **feed-block** limits.
- Combine metrics with **query tracing** and **access logs** for per-request diagnosis; correlate with LLM observability for RAG.

### References

- Monitoring: https://docs.vespa.ai/en/operations/self-managed/monitoring.html
- Metrics: https://docs.vespa.ai/en/reference/metrics.html
