# LanceDB
## 13. Scalar, Bitmap, and Label-List Indexes

Vector indexes accelerate similarity search, but real workloads also **filter** on scalar columns — categories, timestamps, tenant IDs, tags. To make these filters fast (especially as a pre-filter before vector search), LanceDB supports **scalar indexes**: BTREE, BITMAP, and LABEL_LIST. Building the right scalar index dramatically reduces I/O and improves filtered-search latency.

### Why Scalar Indexes Matter

Without an index, a `where` predicate forces LanceDB to scan column values across fragments. A scalar index lets the query engine **prune fragments and rows** that cannot match, so a selective filter reads only relevant data. This is especially important when combined with **pre-filtered** vector search (Topic 9).

### Index Types

| Index | Best for | Example column |
|-------|----------|----------------|
| **BTREE** | High-cardinality, range/ordered queries | `timestamp`, `price`, `id` |
| **BITMAP** | Low-cardinality categorical columns | `category`, `status`, `country` |
| **LABEL_LIST** | List/array columns of tags (multi-value) | `tags: list<string>` |

### BTREE Index

A B-tree index suits columns with **many distinct values** and supports equality and **range** predicates efficiently.

```python
import lancedb

db = lancedb.connect("./my_lancedb")
table = db.open_table("docs")

# Create a scalar BTREE index
table.create_scalar_index("timestamp", index_type="BTREE")

# Range filter now uses the index
results = (
    table.search(query_vec)
         .where("timestamp >= '2025-01-01' AND timestamp < '2025-07-01'", prefilter=True)
         .limit(10)
         .to_pandas()
)
```

### BITMAP Index

A bitmap index is ideal for **low-cardinality** categorical columns (a handful to a few thousand distinct values). It stores a bitmap per value, making equality and set-membership filters extremely fast.

```python
table.create_scalar_index("category", index_type="BITMAP")

results = (
    table.search(query_vec)
         .where("category IN ('news', 'sports')", prefilter=True)
         .limit(10)
         .to_pandas()
)
```

### LABEL_LIST Index

When a column holds a **list of labels/tags** per row, a label-list index accelerates "contains" style filters over the array.

```python
# Schema: tags is list<string>
table.create_scalar_index("tags", index_type="LABEL_LIST")

results = (
    table.search(query_vec)
         .where("array_contains(tags, 'machine-learning')", prefilter=True)
         .limit(10)
         .to_pandas()
)
```

### The Full Index Family in LanceDB

LanceDB supports a broad set of index types across vector and scalar columns:

```
IVF_PQ, IVF_HNSW_PQ, IVF_HNSW_SQ   (vector)
FTS                                 (full-text)
BTREE, BITMAP, LABEL_LIST           (scalar)
NO_INDEXING                         (explicitly skip)
```

### Choosing the Right Scalar Index

```
Column is a numeric/temporal range or high-cardinality key?
   -> BTREE

Column is a small set of categories (low cardinality)?
   -> BITMAP

Column is a list/array of tags?
   -> LABEL_LIST
```

A rough cardinality guideline: use **BITMAP** below a few thousand distinct values, **BTREE** above that or when you need range queries.

### Combining Scalar and Vector Indexes

For filtered vector search, build **both**: the vector index for similarity and a scalar index on each frequently filtered column. Then use `prefilter=True` so the selective scalar predicate narrows candidates before the ANN step.

```python
table.create_index(index_type="IVF_PQ", metric="cosine")
table.create_scalar_index("category", index_type="BITMAP")
table.create_scalar_index("created_at", index_type="BTREE")
```

### Maintenance

- Scalar indexes, like vector indexes, must fold in **new data**; re-create or optimize after large appends.
- On **LanceDB Cloud/Enterprise**, scalar index maintenance is automatic.
- Inspect existing indexes:

```python
print(table.list_indices())   # shows index name, type, columns
```

### Key Takeaways

- Scalar indexes (**BTREE**, **BITMAP**, **LABEL_LIST**) make `where` filters fast and enable efficient **pre-filtered** vector search.
- Use **BTREE** for ranges/high cardinality, **BITMAP** for low-cardinality categories, **LABEL_LIST** for tag arrays.
- Build **both** vector and scalar indexes for filtered search workloads.
- Re-optimize indexes after bulk writes (automatic on Cloud/Enterprise).

### References

- Indexing concepts: https://www.lancedb.com/documentation/concepts/indexing.html
- Index API (JS): https://lancedb.github.io/lancedb/js/classes/Index/
