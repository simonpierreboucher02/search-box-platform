# LanceDB
## 11. HNSW and Other Vector Indexes

Beyond the default IVF_PQ, LanceDB supports **HNSW-backed indexes** and several quantization variants. Choosing the right index type depends on your dataset size, recall requirements, memory budget, and whether your workload includes heavy metadata filtering. This topic surveys HNSW in LanceDB and the family of IVF variants.

### HNSW in LanceDB: A Sub-Index Inside IVF

**HNSW (Hierarchical Navigable Small World)** is a graph-based ANN algorithm famous for excellent recall/latency. In LanceDB, HNSW is **not a standalone top-level index**. Instead, it is used as a **sub-index inside IVF partitions**: vectors are first partitioned by IVF, then each probed partition is searched using an HNSW graph. This combines IVF's partition pruning with HNSW's fast in-partition navigation.

The relevant index types are:

- **IVF_HNSW_FLAT** — IVF partitions, HNSW graph, uncompressed vectors (highest recall, larger storage).
- **IVF_HNSW_SQ** — IVF + HNSW with scalar quantization (smaller, fast).
- **IVF_HNSW_PQ** — IVF + HNSW with product quantization (smallest).

### Creating an HNSW-Backed Index

```python
import lancedb

db = lancedb.connect("./my_lancedb")
table = db.open_table("docs")

table.create_index(
    index_type="IVF_HNSW_SQ",
    metric="cosine",
    num_partitions=256,
)
```

Async client with explicit config:

```python
from lancedb.index import IvfHnswSq

async def build():
    table = await db.open_table("docs")
    await table.create_index(
        "vector",
        config=IvfHnswSq(num_partitions=256, distance_type="cosine"),
    )
```

### HNSW Tuning Parameters

| Parameter | Meaning | Effect |
|-----------|---------|--------|
| `num_partitions` | IVF cells; start at `num_rows // 1_048_576` (rounded) | More = faster probes, may need more nprobes |
| `ef_construction` | Candidate list size while building the graph (start ~150) | Higher = better recall, slower build |
| `m` / graph degree | Number of neighbors per node | Higher = better recall, more memory |
| `ef` (search) | Candidate list size at query time | Higher = better recall, slower query |

Start with `num_partitions ≈ num_rows // 1,048,576` and `ef_construction = 150`, then increase for better recall or decrease for faster indexing.

### IVF Quantization Variants Compared

| Index type | Compression | Recall | Build speed | Best for |
|------------|-------------|--------|-------------|----------|
| **IVF_FLAT** | None | Highest | Fast | Small/medium data, max accuracy |
| **IVF_PQ** | High | Good (+refine) | Medium | Default; large data, memory-tight |
| **IVF_SQ / IVF_RQ** | Medium | High | Medium | Balanced accuracy/size |
| **IVF_HNSW_FLAT** | None | Very high | Slower | High-recall low-latency, unfiltered |
| **IVF_HNSW_SQ** | Medium | High | Medium | Fast graph search, modest size |
| **IVF_HNSW_PQ** | High | Good | Slower | Massive data with tight memory |

### Filtered Workloads: A Key Caveat

If your vector searches **frequently include metadata filters** (`where(...)`), the HNSW-backed indexes (`IVF_HNSW_FLAT`, `IVF_HNSW_SQ`) can show **higher latency variance**. For filtered workloads, prefer **IVF_PQ** or **IVF_RQ**, which behave more predictably under pre-filtering. Pair vector filtering with **scalar indexes** (Topic 13) on the filter columns.

### Querying HNSW Indexes

The search API is identical regardless of index type; you tune with `nprobes` and (for graph search) the effective `ef`:

```python
results = (
    table.search(query_vec)
         .nprobes(20)
         .limit(10)
         .to_pandas()
)
```

### Choosing an Index: Decision Guide

```
Is the dataset < ~100k vectors?
   -> No index needed (exact search), or IVF_FLAT.

Do you filter heavily on metadata?
   -> IVF_PQ (or IVF_RQ) + scalar indexes on filter columns.

Do you need the highest recall with low latency and have memory?
   -> IVF_HNSW_FLAT or IVF_HNSW_SQ.

Is memory the tightest constraint at huge scale?
   -> IVF_PQ or IVF_HNSW_PQ with refine_factor.
```

### Rebuilding and Switching Index Types

You can drop and rebuild an index with a different type as your workload evolves. Re-indexing is also how new data gets folded into the index.

```python
# Re-create with a different index type
table.create_index(index_type="IVF_PQ", replace=True)
```

### Key Takeaways

- In LanceDB, **HNSW is a sub-index inside IVF partitions**, not standalone.
- Variants: **IVF_HNSW_FLAT / _SQ / _PQ** trade recall for storage.
- Tune **`num_partitions`**, **`ef_construction`**, graph degree, and search `ef`.
- For **filtered** searches, prefer **IVF_PQ/IVF_RQ** plus scalar indexes; HNSW variants can have higher latency variance.
- The search API is the same across index types; switch types by rebuilding.

### References

- Vector indexes (DeepWiki): https://deepwiki.com/lancedb/lancedb/7.2-vector-indexes
- Vector index guide: https://docs.lancedb.com/indexing/vector-index
