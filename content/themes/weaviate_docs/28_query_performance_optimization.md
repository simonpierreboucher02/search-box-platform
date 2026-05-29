# Weaviate
## 28. Query Performance Optimization

Achieving low latency and high throughput requires tuning across the whole stack: index parameters, quantization, filters, query shape, and infrastructure. This topic consolidates the levers that most affect Weaviate query performance.

### The Core Trade-off Triangle

Every optimization moves along three axes — **recall**, **latency**, and **memory/cost**. Improving one usually costs another; the goal is the best balance for your SLOs.

### 1. Tune HNSW Parameters

| Lever | Raise to improve | Effect |
|-------|------------------|--------|
| `ef` (query) | recall | higher latency |
| `ef_construction` | graph quality/recall | slower import |
| `max_connections` | recall | more memory |

```python
from weaviate.classes.config import Configure

vector_index_config=Configure.VectorIndex.hnsw(
    ef=64,              # lower for speed, higher for recall
    ef_construction=256,
    max_connections=32,
)
```

Use **dynamic ef** (`ef=-1`) so `ef` scales with the requested `limit` automatically.

### 2. Apply Quantization

Quantization (topic 10) shrinks vectors so more fit in RAM and distance math is faster. Use **8-bit RQ** (default) for near-lossless 4x savings, or **BQ/1-bit RQ** with **rescoring** for maximum compression.

```python
vector_index_config=Configure.VectorIndex.hnsw(
    quantizer=Configure.VectorIndex.Quantizer.rq(bits=8),
)
```

### 3. Right-Size the Result Set

- Request only the `limit` you need; large limits cost more.
- Use `return_properties` to fetch only required fields.
- Avoid `include_vector=True` unless you actually need the vectors.

```python
res = col.query.near_text(
    "topic", limit=10,
    return_properties=["title", "url"],   # skip large body field
)
```

### 4. Optimize Filters

- Mark filtered fields with `index_filterable=True` and numeric/date ranges with `index_range_filters=True`.
- Weaviate **pre-filters**, so selective filters speed up and sharpen results.
- Avoid leading-wildcard `like` on large collections — it scans broadly.

### 5. Reduce Indexing Overhead

- Disable `index_searchable`/`index_filterable` on properties you never query.
- Skip vectorization (`skip_vectorization=True`) on non-semantic fields.
- Fewer indexed properties = smaller indexes and faster writes.

### 6. Use Pagination Wisely

- `limit` + `offset` works for shallow pages but degrades for deep pagination.
- For large exports, use the **cursor API** (`iterator`) instead of deep offsets.

```python
for obj in col.iterator(include_vector=False):
    process(obj)   # cursor-based, memory-efficient full scan
```

### 7. Leverage gRPC and Batching

The v4 clients use **gRPC**, which is significantly faster than REST/GraphQL for queries and bulk imports. Always batch writes (topic 12).

### 8. Reranking Cost Control

Reranking improves precision but adds latency. Limit candidates (e.g., 50–100) and apply rerank only where top-k precision matters (RAG, user search).

### 9. Infrastructure Tuning

- **Memory**: keep the HNSW working set in RAM; OOM/swap destroys latency.
- **CPU**: more cores raise query concurrency and import speed.
- **Async indexing**: lets imports proceed while the graph builds in the background.
- **Sharding/replication**: shard for capacity, replicate for read throughput.

### 10. Measure Before and After

Use Prometheus latency histograms (p95/p99) and the nodes endpoint to verify changes. Always **evaluate recall** on a labeled query set when changing `ef`/quantization — raw latency wins are worthless if relevance drops.

### Quick Diagnostic Checklist

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| High p99 latency | `ef` too high, large limits | Lower `ef`, trim limit/properties |
| Low recall | `ef`/`ef_construction` too low, aggressive quantization | Raise ef, add rescoring |
| OOM / swapping | HNSW exceeds RAM | Quantize, add nodes, scale up RAM |
| Slow imports | unbatched writes, REST | Use gRPC dynamic batching |
| Slow filtered queries | unindexed filter fields | Enable filterable/range indexes |
| Slow deep pagination | large `offset` | Use cursor iterator |

### Key Takeaways

- Balance recall, latency, and memory; tune HNSW `ef` and quantization first.
- Fetch only needed properties/results; avoid returning vectors unnecessarily.
- Index only the fields you filter/search; pre-filtering keeps results accurate.
- Use gRPC + batching, cursor pagination, and right-sized infrastructure.
- Always measure latency and recall together when tuning.

### References

- Performance: https://docs.weaviate.io/weaviate/more-resources/performance
- Resource planning: https://docs.weaviate.io/weaviate/starter-guides/managing-resources
