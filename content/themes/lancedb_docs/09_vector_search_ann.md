# LanceDB
## 9. Vector Search (Approximate Nearest Neighbors)

Vector search is the core capability of LanceDB. Given a **query vector**, it finds the rows whose stored vectors are closest under a chosen distance metric. For small datasets LanceDB can do an exact brute-force scan; for large datasets it uses an **Approximate Nearest Neighbor (ANN)** index to return results in milliseconds. This topic covers the search API, exact vs. approximate search, and tuning knobs.

### The search API

```python
import lancedb

db = lancedb.connect("./my_lancedb")
table = db.open_table("docs")

query_vec = [0.1, 0.2, 0.3]

results = (
    table.search(query_vec)
         .limit(10)               # top-k
         .to_pandas()
)
print(results[["id", "text", "_distance"]])
```

The special column **`_distance`** is added to every result — smaller means closer (for distance metrics).

### Exact (Flat) vs. Approximate Search

- **Exact / brute-force (KNN)**: LanceDB scans every vector and computes exact distances. Always 100% recall, but cost grows linearly with rows. Fine up to ~100k vectors.
- **Approximate (ANN)**: With a vector index built, LanceDB only examines a subset of candidates, trading a small amount of recall for a large speedup. Essential for millions+ of vectors.

If no index exists, `search` automatically falls back to exact search.

### Tuning ANN Recall and Latency

Two parameters dominate the recall/latency trade-off for IVF-based indexes:

```python
results = (
    table.search(query_vec)
         .limit(10)
         .nprobes(20)          # how many IVF partitions to scan
         .refine_factor(10)    # re-rank top (limit * refine_factor) exactly
         .to_pandas()
)
```

- **`nprobes`**: Number of partitions to probe. Higher = better recall, slower. A common rule of thumb is to scan partitions covering **5–10% of the dataset**, then benchmark to find the smallest value that meets your recall target.
- **`refine_factor`**: After the ANN step finds `limit * refine_factor` candidates, LanceDB re-reads their full vectors and re-ranks them exactly in memory. This recovers accuracy lost to quantization. With `refine_factor=10` and `limit=10`, the top 100 candidates are re-ranked down to 10.

### Combining with Filters

You can attach a SQL `where` predicate to restrict the search space (covered in depth in Topic 14).

```python
results = (
    table.search(query_vec)
         .where("category = 'news' AND year >= 2024")
         .limit(10)
         .to_pandas()
)
```

By default the filter is applied **after** the ANN step (post-filter). You can request **pre-filtering** to apply the predicate before the vector search, which improves recall when filters are very selective:

```python
results = (
    table.search(query_vec)
         .where("category = 'news'", prefilter=True)
         .limit(10)
         .to_pandas()
)
```

### Selecting and Limiting Columns

```python
results = (
    table.search(query_vec)
         .select(["id", "text"])   # return only these columns + _distance
         .limit(5)
         .to_list()
)
```

### Output Formats

LanceDB results can be materialized in several shapes:

| Method | Returns |
|--------|---------|
| `.to_pandas()` | Pandas DataFrame |
| `.to_arrow()` | Arrow Table |
| `.to_list()` | List of dicts |
| `.to_polars()` | Polars DataFrame |
| `.to_pydantic(Model)` | List of Pydantic objects |

### Batch Queries

You can search many query vectors at once for throughput:

```python
import numpy as np
queries = np.random.rand(100, 3).astype("float32")
for q in queries:
    table.search(q).limit(5).to_list()
# Or use the async client to overlap I/O across queries.
```

### Choosing limit and top-k

- Retrieve a few more than you need (e.g., `limit=20` to later keep 10) so reranking or downstream filtering has headroom.
- For RAG, typical `k` is 3–10 passages after reranking.

### Performance Checklist

- Build a **vector index** for datasets larger than ~100k rows (Topic 10).
- Tune **`nprobes`** and **`refine_factor`** against your own data with a recall benchmark.
- Use **pre-filtering** for highly selective predicates; index those filter columns (Topic 13).
- Select only the columns you need to reduce I/O.

### Key Takeaways

- `table.search(vector).limit(k)` returns the top-k nearest rows with a `_distance` column.
- Without an index, search is **exact**; with one, it is **approximate (ANN)**.
- Tune recall vs. latency with **`nprobes`** and **`refine_factor`**.
- Combine with **`where(...)`** filters; use `prefilter=True` for selective predicates.
- Results materialize to Pandas, Arrow, Polars, lists, or Pydantic.

### References

- Vector search docs: https://docs.lancedb.com/search/
- Vector indexes: https://docs.lancedb.com/indexing/vector-index
