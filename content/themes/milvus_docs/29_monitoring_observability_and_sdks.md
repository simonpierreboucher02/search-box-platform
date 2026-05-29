# Milvus
## 29. Monitoring, Observability, and SDKs

Operating Milvus reliably requires **observability** — metrics, dashboards, alerts, and logs — and productive development depends on the **client SDKs**. This topic covers both the operations and developer surfaces.

### Metrics with Prometheus

Each Milvus component exposes Prometheus metrics at `:9091/metrics`. **Prometheus** scrapes these and **Grafana** visualizes them.

```bash
# Inspect raw metrics from a component
curl http://<query-node-host>:9091/metrics | head -40
```

In Kubernetes, the Operator/Helm chart can create a **ServiceMonitor** so the Prometheus Operator auto-discovers Milvus targets:

```yaml
# values.yaml (Helm)
metrics:
  serviceMonitor:
    enabled: true
```

### Key Metrics to Watch

| Area | Metric examples | Signal |
|------|-----------------|--------|
| Query | `milvus_proxy_search_vectors_count`, search latency | QPS, p99 latency |
| Ingestion | insert rate, flush/compaction backlog | Write health |
| Index | index build progress / queue | Build lag |
| Resources | CPU, memory per node, GC | Saturation |
| Storage | object storage ops, segment count | Capacity/health |
| Dependencies | etcd fsync latency, MQ lag | Infra health |

### Grafana Dashboards

Milvus publishes an official Grafana dashboard JSON. Import it to get pre-built panels for QPS, latency, memory, and component health. Build alerts on p99 latency, memory pressure, failed requests, and compaction backlog.

```bash
# Deploy Prometheus + Grafana (kube-prometheus-stack) then import the Milvus dashboard
helm install monitoring prometheus-community/kube-prometheus-stack -n monitoring --create-namespace
```

### Logging and Tracing

- **Logs**: each component writes structured logs; aggregate with Loki/ELK. Set log level via config (`log.level: info`).
- **Tracing**: Milvus supports **OpenTelemetry** tracing (e.g., to Jaeger) to follow a request across proxy and worker nodes.

```yaml
trace:
  exporter: otlp
  otlp:
    endpoint: otel-collector:4317
  sampleFraction: 0.1
```

### The Client SDKs

Milvus offers official SDKs sharing the same concepts (collections, fields, indexes, search):

| SDK | Package | Notes |
|-----|---------|-------|
| **Python (PyMilvus)** | `pip install pymilvus` | Most complete; `MilvusClient` API; includes Milvus Lite |
| **Java** | `io.milvus:milvus-sdk-java` | Enterprise JVM apps |
| **Go** | `github.com/milvus-io/milvus/client/v2` | High-performance services |
| **Node.js** | `@zilliz/milvus2-sdk-node` | JavaScript/TypeScript apps |
| **C#** | `Milvus.Client` | .NET applications |
| **REST API** | HTTP | Any language without an SDK |

### Equivalent Operations Across SDKs

```python
# Python
from pymilvus import MilvusClient
client = MilvusClient("http://localhost:19530")
client.search("c", data=[[...]], limit=10)
```

```javascript
// Node.js
import { MilvusClient } from "@zilliz/milvus2-sdk-node";
const client = new MilvusClient({ address: "localhost:19530" });
await client.search({ collection_name: "c", data: [[/*...*/]], limit: 10 });
```

```go
// Go
import "github.com/milvus-io/milvus/client/v2/milvusclient"
cli, _ := milvusclient.New(ctx, &milvusclient.ClientConfig{Address: "localhost:19530"})
```

### REST API

For languages without an SDK, the RESTful v2 API exposes the same operations:

```bash
curl -X POST http://localhost:19530/v2/vectordb/entities/search \
  -H "Authorization: Bearer root:Milvus" \
  -H "Content-Type: application/json" \
  -d '{"collectionName":"articles","data":[[0.1,0.2,0.3]],"limit":10}'
```

### Key Takeaways

- Scrape component metrics (`:9091/metrics`) with Prometheus; visualize and alert in Grafana.
- Watch QPS, p99 latency, memory, compaction/index backlog, and dependency health.
- Use OpenTelemetry tracing and aggregated logs for deep diagnosis.
- Official SDKs (Python, Java, Go, Node, C#) plus a REST API share one consistent model; PyMilvus is the most complete.
