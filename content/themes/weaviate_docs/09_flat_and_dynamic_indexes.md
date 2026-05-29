# Weaviate
## 9. Flat and Dynamic Indexes

Besides HNSW, Weaviate offers a **flat index** and a **dynamic index**. Each targets a different scale of data, and the right choice has a large impact on memory use and latency — especially in **multi-tenant** deployments where each tenant has its own shard.

### The Flat Index

A **flat index** stores vectors in a simple, disk-friendly structure and performs a **brute-force** scan (exact search) over them. There is no graph to build or hold in memory.

Characteristics:

- **Exact results** (100% recall) — no approximation.
- **Minimal memory** — vectors can be read from disk; great for tiny shards.
- **Linear query time** — cost grows with the number of vectors.
- Ideal when a shard holds only **a few thousand vectors or fewer**.

```python
import weaviate
from weaviate.classes.config import Configure, VectorDistances

client = weaviate.connect_to_local()

client.collections.create(
    "SmallTenantData",
    vector_config=Configure.Vectors.text2vec_openai(
        vector_index_config=Configure.VectorIndex.flat(
            distance_metric=VectorDistances.COSINE,
            quantizer=Configure.VectorIndex.Quantizer.bq(),  # BQ pairs well with flat
        ),
    ),
)
client.close()
```

### The Dynamic Index

A **dynamic index** starts as a **flat** index and **automatically upgrades to HNSW** once the number of objects crosses a configurable **threshold**. This gives you the best of both worlds:

- **Low memory and exact search** while a shard is small.
- **Automatic HNSW conversion** when it grows, preserving fast ANN at scale.

This is especially valuable for **multi-tenancy**, where you may have thousands of tenants of wildly different sizes. Each tenant's shard stays flat until it earns the cost of an HNSW graph.

```python
from weaviate.classes.config import Configure, VectorDistances

client.collections.create(
    "MultiTenant",
    vector_config=Configure.Vectors.text2vec_openai(
        vector_index_config=Configure.VectorIndex.dynamic(
            distance_metric=VectorDistances.COSINE,
            threshold=10000,   # switch to HNSW above 10k objects
            hnsw=Configure.VectorIndex.hnsw(ef_construction=256),
            flat=Configure.VectorIndex.flat(
                quantizer=Configure.VectorIndex.Quantizer.bq()),
        ),
    ),
)
```

> The dynamic index requires gRPC and async indexing to be available; once a shard converts to HNSW it does **not** revert to flat.

### Choosing an Index Type

| Scenario | Recommended index |
|----------|-------------------|
| Large single collection (millions+) | **HNSW** |
| Tiny per-tenant shards | **Flat** |
| Many tenants of varying size | **Dynamic** |
| Need exact (100% recall) results | **Flat** |
| Latency-critical at scale | **HNSW** |

### Memory Comparison

| Index | Memory | Query time | Recall |
|-------|--------|-----------|--------|
| Flat | Very low (disk-resident) | Linear | Exact (100%) |
| Dynamic | Low → grows on upgrade | Linear → log | Exact → approximate |
| HNSW | High (in-memory graph) | Logarithmic | Approximate (tunable) |

### Multi-Tenancy Synergy

In Weaviate's multi-tenancy model, inactive tenants can be **offloaded to cold storage**. Combining the **dynamic index** with multi-tenancy means small/inactive tenants cost almost nothing, while large active tenants get full HNSW performance — a core reason Weaviate scales to very high tenant counts efficiently.

### Key Takeaways

- Flat index = brute-force, exact, low memory; best for tiny shards.
- Dynamic index = flat that auto-upgrades to HNSW past a threshold.
- HNSW = in-memory ANN for large data.
- Dynamic indexes shine in multi-tenancy with many variable-size tenants.
- Pair flat/dynamic with BQ for further memory savings.

### References

- Vector index types: https://docs.weaviate.io/weaviate/concepts/vector-index
- Dynamic index config: https://docs.weaviate.io/weaviate/config-refs/indexing/vector-index
