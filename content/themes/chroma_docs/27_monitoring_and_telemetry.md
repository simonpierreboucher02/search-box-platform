# Chroma
## 27. Monitoring And Telemetry

Operating Chroma in production requires visibility. Chroma distinguishes two related but separate concepts: **telemetry** (anonymous product usage data Chroma collects) and **observability** (metrics, logs, and traces *you* collect to operate your deployment). This topic covers both, and how to disable the former.

### Telemetry vs Observability

| Concept | Who it's for | Direction |
|---------|--------------|-----------|
| **Telemetry** | The Chroma project | Anonymous usage stats sent back to Chroma |
| **Observability** | You, the operator | Metrics/logs/traces stay in your stack |

Observability data is **never** sent to Chroma; it exists so operators can understand how their deployment behaves.

### Anonymous Telemetry

Chroma includes a telemetry feature that collects **anonymous** usage information to help prioritize features and improve stability. No document content or embeddings are sent.

#### Opting Out

There are two ways to disable it:

```python
# 1. Via client Settings
import chromadb
from chromadb.config import Settings

client = chromadb.PersistentClient(
    path="./chroma_data",
    settings=Settings(anonymized_telemetry=False),
)
```

```bash
# 2. Via environment variable (server, Docker, CI)
export ANONYMIZED_TELEMETRY=FALSE
```

For `docker-compose`, set it in the service environment or an `.env` file:

```yaml
environment:
  - ANONYMIZED_TELEMETRY=FALSE
```

Disabling telemetry is common in privacy-sensitive, air-gapped, or CI environments.

### Observability With OpenTelemetry

Chroma is instrumented with **OpenTelemetry** hooks. The server can export **traces**, letting operators see how requests flow through the system and identify bottlenecks.

#### Enabling OpenTelemetry Tracing

Configure the OTLP endpoint and service name via environment variables on the server:

```bash
CHROMA_OTEL_COLLECTION_ENDPOINT=http://otel-collector:4317
CHROMA_OTEL_SERVICE_NAME=chroma
CHROMA_OTEL_COLLECTION_HEADERS={}
CHROMA_OTEL_GRANULARITY=all
```

Traces flow to your OpenTelemetry collector, then on to a backend such as Jaeger, Tempo, Honeycomb, or Datadog. This reveals per-request latency across filtering, ANN search, and hydration stages.

### Application-Level Health Checks

Use the heartbeat endpoint for liveness/readiness probes:

```bash
curl -f http://localhost:8000/api/v2/heartbeat || exit 1
```

```python
import chromadb
client = chromadb.HttpClient(host="localhost", port=8000)
assert client.heartbeat() > 0
```

In Kubernetes, wire this into liveness/readiness probes; in Docker, into a `HEALTHCHECK`.

### Metrics to Watch

| Signal | Why it matters |
|--------|----------------|
| Query latency (p50/p95/p99) | User-facing responsiveness |
| Write/ingest throughput | Pipeline keeping up |
| Error rate (4xx/5xx) | Auth/validation/availability issues |
| Host RAM usage | Index must fit in memory |
| Disk usage / growth | Capacity for SQLite + indexes + WAL |
| CPU utilization | ANN search and embedding load |
| `collection.count()` over time | Data growth and unexpected drops |

### Logging

Run the server with appropriate log levels and ship logs to your aggregation stack (e.g., Loki, ELK, CloudWatch). Watch for SQLite locking errors (concurrency misuse), batch-size errors, and authentication failures.

### Putting It Together

A production monitoring stack typically combines:

1. **Liveness/readiness probes** on the heartbeat endpoint.
2. **OpenTelemetry traces** to an OTLP collector for latency breakdowns.
3. **Host/container metrics** (RAM, CPU, disk) via your infra monitoring.
4. **Application metrics** (query rate, errors, recall sampling) emitted by your app.
5. **Log aggregation** with alerting on error spikes and resource thresholds.

### Key Takeaways

- **Telemetry** (anonymous usage) is separate from **observability** (your ops data) and can be disabled with `Settings(anonymized_telemetry=False)` or `ANONYMIZED_TELEMETRY=FALSE`.
- Chroma exports **OpenTelemetry traces**; configure `CHROMA_OTEL_*` env vars to send them to your collector.
- Use the **heartbeat** endpoint for health probes.
- Monitor query latency, throughput, errors, **RAM**, disk, and data counts; aggregate logs and alert.
