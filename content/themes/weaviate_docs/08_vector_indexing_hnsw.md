# Weaviate
## 8. Vector Indexing with HNSW

**HNSW (Hierarchical Navigable Small World)** is Weaviate's default and most widely used vector index. It is a custom, CRUD-capable implementation of the HNSW graph algorithm that delivers fast **approximate nearest neighbor (ANN)** search even on very large datasets.

### How HNSW Works

HNSW builds a **multi-layered graph** of vectors:

- Every object exists in the **bottom layer**, which is densely connected.
- Each higher layer contains **exponentially fewer** nodes and acts as an express lane.
- A search starts at the top layer, greedily hops toward the query vector, then descends layer by layer, refining the candidate set.

This gives **logarithmic query complexity**, so queries stay fast as the dataset grows. The trade-off: the graph lives **in memory** and is slower to build than a flat index.

```
Layer 2:   o---------------o
            \             /
Layer 1:   o---o-------o---o
            \ / \     / \ /
Layer 0:  o-o-o-o-o-o-o-o-o   (all objects, dense links)
```

### Key Tuning Parameters

| Parameter | Meaning | Default | Effect |
|-----------|---------|---------|--------|
| `ef_construction` | Candidate list size during build. | 128 | Higher = better graph, slower import. |
| `ef` | Candidate list size at query time. | -1 (dynamic) | Higher = better recall, slower query. |
| `max_connections` (M) | Max links per node per layer. | 32 (16 legacy) | Higher = better recall, more memory. |
| `dynamic_ef_min` / `dynamic_ef_max` / `dynamic_ef_factor` | Bounds for dynamic `ef`. | 100 / 500 / 8 | Auto-scales ef with `limit`. |
| `distance_metric` | Similarity function. | cosine | See topic 11. |
| `cleanup_interval_seconds` | Tombstone cleanup cadence. | 300 | Reclaims space from deletes. |

### Configuring HNSW (Python v4)

```python
import weaviate
from weaviate.classes.config import Configure, VectorDistances

client = weaviate.connect_to_local()

client.collections.create(
    "Article",
    vector_config=Configure.Vectors.text2vec_openai(
        vector_index_config=Configure.VectorIndex.hnsw(
            distance_metric=VectorDistances.COSINE,
            ef_construction=256,
            ef=128,
            max_connections=32,
            dynamic_ef_min=100,
            dynamic_ef_max=500,
            cleanup_interval_seconds=300,
        ),
    ),
)
client.close()
```

### Dynamic ef

When `ef = -1`, Weaviate automatically chooses a query-time `ef` based on the requested `limit`, bounded by `dynamic_ef_min` and `dynamic_ef_max` and scaled by `dynamic_ef_factor`. This balances recall and latency without manual tuning per query.

### The Recall / Latency / Memory Triangle

- Increase `ef` / `ef_construction` / `max_connections` to raise **recall**.
- Lower them to reduce **latency** and **memory**.
- Apply **quantization** (topic 10) to cut memory at a small recall cost.

### Deletes and Tombstones

HNSW marks deleted vectors with **tombstones** rather than removing them immediately. A background cleanup process (every `cleanup_interval_seconds`) rebuilds affected graph regions and reclaims memory. Heavy delete workloads benefit from a shorter interval.

### Persistence

The in-memory HNSW graph is reconstructed at startup from a **commit log** plus periodic **snapshots**. Large graphs can take time to load on restart; snapshots accelerate recovery.

### When HNSW Is the Right Choice

- Large or growing datasets (millions to billions of vectors).
- Latency-sensitive, high-QPS workloads.
- When memory is available (or quantization is acceptable).

For very small per-shard datasets (e.g., one tenant per shard with few objects), a **flat index** may be better — see topic 9.

### Key Takeaways

- HNSW is the default in-memory ANN index with logarithmic query time.
- Tune `ef`, `ef_construction`, and `max_connections` for the recall/latency/memory trade-off.
- `ef = -1` enables automatic dynamic ef scaling.
- Deletes use tombstones cleaned up on an interval.
- The graph is rebuilt from commit logs and snapshots on restart.

### References

- Vector index concepts: https://docs.weaviate.io/weaviate/concepts/vector-index
- HNSW config: https://docs.weaviate.io/weaviate/config-refs/indexing/vector-index
