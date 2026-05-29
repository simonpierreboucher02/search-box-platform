# Pinecone
## 30. Production Best Practices

This final chapter consolidates the operational, performance, cost, and reliability practices from across this guide into a concrete checklist for running Pinecone in production. Treat it as a pre-launch and ongoing-operations reference.

### Architecture and Index Design

- **Use serverless** for all new indexes; migrate legacy pod-based indexes.
- **Match dimension to your model** exactly; remember dimension and metric are immutable.
- **Pick the right metric**: cosine for normalized text, dotproduct for hybrid, euclidean for distance-based use cases.
- **Co-locate** the index with your app and embedding calls (same cloud/region) for latency and compliance.
- **One index, namespace per tenant** for multitenant SaaS; reserve index/project-per-tenant for few, high-isolation cases.

### Data Modeling

- **Keep metadata lean** — only fields you filter on or must return; large metadata raises storage and per-query cost.
- **Normalize metadata values** (casing, units) so filters match reliably.
- **Use stable, structured IDs** (`{doc_id}#{chunk_index}`) to enable prefix listing and clean per-document deletes.
- **Design namespaces** up front for tenants/environments; they are hard partitions that cut cost and latency.

### Ingestion

- **Batch upserts** (100–500 vectors) and **parallelize**; use the **gRPC client** for high throughput.
- **Use bulk import** from object storage for large initial/periodic loads (cheaper and faster than streaming).
- **Pre-embed offline** in batch jobs; cache embeddings of unchanged content.
- **Upsert deltas only**; do not re-upsert an unchanged corpus.
- **Validate after load** with `describe_index_stats()` per-namespace counts.

### Querying and Relevance

- **Filter and scope** (metadata + namespace) to shrink the search space — better latency and fewer read units.
- **Right-size `top_k`**: small for direct use; larger only when reranking trims results.
- **Set `include_values=False`** unless raw vectors are needed.
- **Add reranking** (`pinecone-rerank-v0` or others) when first-stage precision is insufficient; evaluate the lift.
- **Use hybrid (sparse-dense)** when exact terms (codes, names) matter.
- **Embed queries and passages consistently** (same model; correct `input_type`).

### Consistency and Correctness

- Treat Pinecone as **eventually consistent**: a query right after an upsert may not see the new record.
- **Verify writes with `fetch`** (by ID), discover with `query`.
- **Retry with backoff** where a fresh read is functionally required.
- Keep a **system of record** elsewhere; Pinecone is a retrieval layer, not OLTP.

### Reliability and Resilience

- **Handle 429s** with exponential backoff + jitter; honor `Retry-After`.
- **Handle 5xx** with retries and circuit breakers; watch the status page.
- **Reuse clients/index handles**; do not reconstruct per request.
- **Pin SDK and API versions**; test upgrades in staging.
- **Smooth traffic bursts** with client-side rate limiting/queues.
- Consider **dedicated read nodes** for steady high-QPS, latency-sensitive workloads (also bypass read-unit limits).

### Security

- **Least-privilege, role-restricted API keys**; rotate regularly; store in a secret manager.
- **RBAC** for members; separate environments into distinct **projects**.
- **Enable deletion protection** on critical indexes.
- **CMEK, audit logs, PrivateLink/BYOC** for regulated workloads.
- **Bind tenant -> namespace from the authenticated identity**, never client input.

### Cost Management

- Lean metadata, tight filters, modest `top_k`, `include_values=False`.
- Batch/bulk writes; cache embeddings and hot query results.
- Right-size dimensions; delete stale data; drop offboarded namespaces.
- **Attribute usage by namespace/index**; monitor RU/WU/storage trends.

### Observability

- Scrape the **Prometheus metrics endpoint** into Grafana/Datadog.
- Alert on **p95 latency**, rising **429s**, **5xx**, and unexpected **count drops**.
- Instrument **client-side latency/errors** tagged by index/namespace/endpoint.
- Track **storage growth** for capacity and cost forecasting.

### Lifecycle and DR

- **Back up before risky operations** (re-embedding, schema changes, mass deletes).
- **Test restores** periodically — an untested backup is not a backup.
- **Name backups with timestamps**; enforce a retention policy.
- Document a **runbook** for incidents, migrations, and tenant offboarding.

### Pre-Launch Checklist

| Area | Confirmed |
|------|-----------|
| Serverless index, correct dimension/metric/region | [ ] |
| Namespace strategy (per tenant/env) | [ ] |
| Lean, normalized metadata; structured IDs | [ ] |
| Batched/bulk ingestion; validated counts | [ ] |
| Filters + right-sized top_k; reranking evaluated | [ ] |
| Backoff/retry for 429/5xx; client reuse | [ ] |
| Least-privilege keys, RBAC, deletion protection | [ ] |
| PrivateLink/CMEK/audit logs (if regulated) | [ ] |
| Metrics, dashboards, alerts in place | [ ] |
| Backups scheduled and a restore tested | [ ] |

### Key Takeaways

- Default to serverless; design dimension, metric, region, and namespaces deliberately and early.
- Batch/bulk ingest, filter and right-size queries, and rerank when it measurably helps.
- Engineer for eventual consistency and for 429/5xx with backoff and client reuse.
- Lock down with least-privilege keys, RBAC, deletion protection, and network controls.
- Monitor RU/WU/storage and latency; back up before risky changes and test restores.

### References

- Production guide: https://docs.pinecone.io/guides/production/production-checklist
- Architecture: https://docs.pinecone.io/reference/architecture/serverless-architecture
