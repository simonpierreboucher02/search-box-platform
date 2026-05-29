# LanceDB
## 10. Vector Index: IVF_PQ Creation and Tuning

To make vector search fast on large datasets, LanceDB builds an **ANN index**. The default and most widely used is **IVF_PQ** — Inverted File index with Product Quantization. It combines coarse partitioning (IVF) with vector compression (PQ) to deliver low-latency, memory-efficient search over millions to billions of vectors. This topic explains how IVF_PQ works and how to create and tune it.

### How IVF_PQ Works

IVF_PQ has two stages:

1. **IVF (Inverted File)** — During indexing, all vectors are clustered into **partitions** (Voronoi cells) using k-means. Each partition has a centroid. At query time, only the partitions whose centroids are closest to the query are scanned (`nprobes` of them), drastically reducing the number of comparisons.

2. **PQ (Product Quantization)** — Within partitions, vectors are **compressed**. Each vector is split into `num_sub_vectors` sub-vectors, and each sub-vector is quantized to a small code from a learned codebook. This shrinks memory dramatically and speeds up distance computation. The lost precision is recovered with `refine_factor` at query time.

### Creating an IVF_PQ Index

```python
import lancedb

db = lancedb.connect("./my_lancedb")
table = db.open_table("docs")

table.create_index(
    metric="cosine",          # or "l2", "dot"
    num_partitions=256,        # number of IVF clusters
    num_sub_vectors=96,        # PQ sub-vectors (must divide the dimension)
    index_type="IVF_PQ",
)
```

With the **async** client:

```python
from lancedb.index import IvfPq

async def build():
    table = await db.open_table("docs")
    await table.create_index(
        "vector",
        config=IvfPq(num_partitions=256, num_sub_vectors=96, distance_type="cosine"),
    )
```

### Choosing num_partitions

`num_partitions` controls IVF granularity. A common heuristic is roughly **sqrt(num_rows)**, often expressed as `num_rows // 1_048_576` rounded up for very large tables, then tuned.

| Dataset size | Suggested starting num_partitions |
|--------------|-----------------------------------|
| 100k–1M | 256 |
| 1M–10M | 1,024 |
| 10M–100M | 4,096 |
| 100M+ | 8,192+ |

More partitions = finer cells = fewer vectors scanned per probe (faster), but each cell holds fewer vectors so you may need more `nprobes` for recall.

### Choosing num_sub_vectors

`num_sub_vectors` must **evenly divide** the vector dimension. More sub-vectors = better accuracy but larger index and slower distance computation.

- A common default is **dimension / 16** (so 768-dim → 48, or use 96).
- Each sub-vector is typically quantized to 8 bits (256 codes).
- For small dimensions, prefer accuracy: choose IVF_PQ for accuracy rather than maximal compression.

### Querying a PQ Index with Refinement

Because PQ is lossy, always pair it with `refine_factor` for accurate top-k:

```python
results = (
    table.search(query_vec)
         .nprobes(20)
         .refine_factor(10)
         .limit(10)
         .to_pandas()
)
```

### Indexing Performance

- **Build the index after bulk loading**, not before — building over a full dataset is far more efficient than incremental updates.
- Indexing is CPU- and memory-intensive (k-means + codebook training). Use a machine with adequate RAM.
- On **LanceDB Cloud/Enterprise**, indexing (and re-indexing after new data) is handled automatically in the background.
- New data added after indexing is initially **unindexed** and searched via a flat scan of the new fragments; periodically re-create/optimize the index to fold it in.

### Tuning Workflow

1. Build IVF_PQ with `num_partitions ≈ sqrt(rows)` and `num_sub_vectors ≈ dim/16`.
2. Create a labeled set of queries with known ground-truth neighbors.
3. Sweep `nprobes` (and `refine_factor`) and measure recall@k vs. latency.
4. Pick the **smallest `nprobes`** that meets your recall target.
5. If recall plateaus too low, increase `num_sub_vectors` or rebuild with more partitions.

### IVF_PQ vs. Other IVF Variants

| Index | Storage | Recall | Notes |
|-------|---------|--------|-------|
| IVF_FLAT | Largest | Highest | No compression; exact within probed cells. |
| **IVF_PQ** | Small | Good (+refine) | Default; great memory/latency balance. |
| IVF_SQ / IVF_RQ | Medium | High | Scalar/residual quantization alternatives. |
| IVF_HNSW_* | Medium | High | HNSW graph inside IVF cells (Topic 11). |

### Key Takeaways

- **IVF_PQ** partitions vectors (IVF) and compresses them (PQ) for fast, memory-efficient ANN.
- Key build params: **`num_partitions`** (≈ sqrt(rows)) and **`num_sub_vectors`** (must divide the dim).
- Always pair PQ with **`refine_factor`** to recover accuracy.
- **Build after bulk load**; re-optimize to fold in new data.
- Tune **`nprobes`** with a recall benchmark on your own data.

### References

- Vector index guide: https://docs.lancedb.com/indexing/vector-index
- IVF_PQ blog: https://www.lancedb.com/blog/benchmarking-lancedb-92b01032874a-2
