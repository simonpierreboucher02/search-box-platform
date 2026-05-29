# Pinecone
## 26. Cost Optimization and Capacity

Serverless Pinecone bills on three axes: **storage**, **read units (RU)**, and **write units (WU)**, plus **inference tokens** if you use hosted models and optional **dedicated read node** capacity. Understanding the cost model lets you keep spend predictable while meeting performance targets.

### The Serverless Cost Model

| Dimension | Driven by |
|-----------|-----------|
| **Storage** | GB of vectors + metadata stored per month |
| **Read units (RU)** | Compute/IO/network for query, fetch, list |
| **Write units (WU)** | Records upserted/updated/deleted |
| **Inference** | Tokens embedded + documents reranked |
| **Dedicated read nodes** | Provisioned read capacity (optional) |

Read units scale with how much data a request must scan and return; larger `top_k`, returning vector values, and bigger metadata all increase RU per query.

### Reduce Storage Cost

- **Keep metadata lean.** Store only fields you filter on or must return. Large free-text metadata inflates storage and per-query memory.
- **Use smaller dimensions** where quality allows (e.g. Matryoshka truncation of `llama-text-embed-v2` to 512), reducing per-vector bytes.
- **Delete stale data.** Purge expired records by filter or drop whole namespaces for offboarded tenants.
- **Consider quantization-friendly models**; fewer bits per vector means less storage.

### Reduce Read-Unit Cost

- **Filter to shrink the search space.** A tight metadata filter or a targeted namespace means less data scanned -> fewer RUs and lower latency.
- **Right-size `top_k`.** Retrieve broadly only when a reranker will trim results.
- **Set `include_values=False`** unless you truly need raw vectors back.
- **Cache hot queries** in your application to avoid repeated identical reads.
- **Use namespaces** to partition so each query searches only relevant data.

### Reduce Write-Unit Cost

- **Batch upserts** and avoid redundant re-writes of unchanged records.
- **Use bulk import** for large initial/periodic loads — typically far cheaper than the upsert path.
- **Upsert only deltas;** do not re-upsert an entire corpus when a few records changed.

### Reduce Inference Cost

- **Cache embeddings** of stable content; never re-embed unchanged text.
- **Cap rerank candidates** (stage-1 `top_k`); each candidate costs rerank tokens.
- **Choose efficient models/dimensions** appropriate to your quality needs.

### Capacity Planning

Serverless removes manual capacity sizing, but you still plan for:

- **Growth in vector count** -> storage forecasting (track the storage slope).
- **Query concurrency/latency** -> consider **dedicated read nodes** for steady high-QPS, latency-sensitive workloads (they also bypass read-unit rate limits for query/fetch/list).
- **Namespace count** -> serverless supports very many namespaces; plan tenant partitioning accordingly.

```python
# Provisioning dedicated read capacity (sketch; exact API per SDK version)
pc.configure_index(
    "products",
    read_capacity={"mode": "Dedicated", "node_type": "...", "replicas": 2},
)
```

### Pod-Based Capacity (Legacy)

On pod-based indexes you pay per pod-hour regardless of traffic and scale via pod size/type and replicas, monitoring `index_fullness` to decide when to scale. This always-on cost is a primary reason serverless is usually cheaper — and a strong motivation to migrate.

### A Cost-Optimization Checklist

- Lean metadata; only what you filter/return.
- Filters + namespaces to minimize scanned data.
- Modest `top_k`; rerank only when needed; `include_values=False`.
- Batch writes; bulk import for big loads; upsert deltas only.
- Cache embeddings and hot query results.
- Right-size dimensions; delete stale data.
- Use dedicated read nodes only when steady high QPS justifies it.
- Monitor RU/WU/storage trends and attribute by namespace.

### Key Takeaways

- Serverless costs = storage + read units + write units + inference (+ optional dedicated nodes).
- Read units grow with `top_k`, returned values, and data scanned — filter and trim aggressively.
- Keep metadata lean, batch/bulk writes, and cache embeddings and hot queries.
- Use dedicated read nodes for steady high-QPS, latency-sensitive workloads.
- Pod-based always-on cost is why serverless is usually cheaper.

### References

- Pricing and cost: https://www.pinecone.io/pricing/
- Cost best practices: https://docs.pinecone.io/guides/production/cost-optimization
