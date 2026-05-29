# Pinecone
## 27. Rate Limits and Quotas

Pinecone enforces **rate limits** and **quotas** to protect shared serverless infrastructure and ensure reliable performance for all users. Knowing these limits — and how to handle and raise them — is essential for production reliability.

### Rate Limits vs Quotas

- **Rate limits** cap the *frequency* of operations (requests per second, read units, write throughput) over time.
- **Quotas** cap *totals* (e.g. max indexes per project, max namespaces, record/metadata sizes).

Rate limits apply to **serverless indexes** and vary by **pricing plan** (Starter, Standard, Enterprise). Many limits can be increased on request.

### Categories of Limits

| Limit type | Applies to |
|------------|-----------|
| Requests per second (per namespace) | Data-plane ops: query, upsert, update, delete |
| Read units | Query, fetch, list (metered consumption) |
| Write throughput | Upsert/update/delete volume |
| Object/value sizes | Vector dimension, metadata size per record, batch size |
| Resource counts | Indexes per project, namespaces, backups |
| Inference | Tokens/requests per model |

Pinecone enforces request-per-second limits at the **namespace level** for data-plane operations, so spreading load across namespaces can help distribute throughput.

### Dedicated Read Nodes and Limits

Indexes backed by **dedicated read nodes** are **not** subject to read-unit rate limits for query, fetch, and list operations — they have provisioned capacity instead. This is a reason to choose dedicated read nodes for sustained high-QPS workloads.

### Typical Per-Record Limits

| Item | Approximate limit |
|------|-------------------|
| Metadata size per record | ~40 KB |
| Vector dimension | up to ~20,000 |
| Upsert batch size | ~2 MB per request (or ~1000 vectors) |
| IDs per fetch/delete request | bounded; batch large sets |

Always check current docs for exact, plan-specific values.

### Handling Rate Limits in Code

Rate-limited requests return HTTP **429**. Implement exponential backoff with jitter and retry.

```python
import time, random
from pinecone.exceptions import PineconeApiException

def with_retries(fn, max_attempts=6, base=0.5):
    for attempt in range(max_attempts):
        try:
            return fn()
        except PineconeApiException as e:
            status = getattr(e, "status", None)
            if status == 429 and attempt < max_attempts - 1:
                sleep = base * (2 ** attempt) + random.uniform(0, 0.25)
                time.sleep(sleep)
                continue
            raise

with_retries(lambda: index.upsert(namespace="ns", vectors=batch))
```

Respect any `Retry-After` header the API returns rather than guessing the delay.

### Designing Within Limits

- **Batch** writes and reads to reduce request count.
- **Parallelize across namespaces** to spread per-namespace RPS limits.
- **Smooth bursts** with a client-side queue/rate limiter instead of spiking.
- **Use bulk import** for large loads to avoid hammering the upsert path.
- **Cache** hot reads to cut RU consumption and request volume.
- **Pre-warm** before known traffic spikes; consider dedicated read nodes for steady high load.

### Requesting Higher Limits

Most rate limits are adjustable. If your workload needs more headroom, contact Pinecone **Support** with your use case (expected QPS, write volume, namespace count). For predictable high throughput, dedicated read nodes provide provisioned capacity outside the standard read-unit limits.

### Quotas to Plan Around

- **Indexes per project** — request increases or use additional projects.
- **Namespaces per index** — serverless supports very many; design tenant partitioning accordingly.
- **Backups** — manage retention to stay within limits.

### Key Takeaways

- Rate limits (frequency) and quotas (totals) protect shared serverless infrastructure and vary by plan.
- Data-plane RPS limits are enforced per namespace; read units meter query/fetch/list.
- Dedicated read nodes bypass read-unit rate limits with provisioned capacity.
- Handle 429s with exponential backoff + jitter and honor `Retry-After`.
- Batch, parallelize across namespaces, cache, and bulk-import to stay within limits; request increases via Support.

### References

- Quotas and rate limits: https://docs.pinecone.io/reference/quotas-and-rate-limits
- Database limits: https://docs.pinecone.io/reference/api/database-limits
