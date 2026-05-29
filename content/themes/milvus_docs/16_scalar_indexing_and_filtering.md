# Milvus
## 16. Scalar Indexing and Filtering

Beyond vectors, Milvus indexes **scalar fields** to accelerate the metadata filtering that powers **filtered (hybrid) search**. Without scalar indexes, filters require scanning; with them, Milvus prunes candidates efficiently.

### Why Scalar Indexes Matter

A typical query is "find vectors similar to X **where** `category == 'news' and views > 100`." The boolean predicate must be evaluated quickly over potentially billions of rows. **Scalar indexes** turn that evaluation from a scan into an index lookup.

### Scalar Index Types

| Index type | Field types | Best for |
|------------|-------------|----------|
| `INVERTED` | VARCHAR, INT, BOOL, JSON, etc. | General-purpose, the modern default |
| `BITMAP` | Low-cardinality scalars/arrays | Categorical fields with few distinct values |
| `STL_SORT` | Numeric scalars | Range queries on numbers (legacy/auto) |
| `Trie` | VARCHAR | Prefix matching on strings |

The **INVERTED index** (built on Tantivy) is the recommended general choice and underlies fast equality, range, and text filtering.

### Creating a Scalar Index

```python
index_params = client.prepare_index_params()

# Inverted index on a string category field
index_params.add_index(
    field_name="category",
    index_type="INVERTED",
)
# Bitmap index for a low-cardinality boolean/enum
index_params.add_index(
    field_name="published",
    index_type="BITMAP",
)
client.create_index("articles", index_params)
```

You can index multiple scalar fields plus the vector field together.

### Boolean Filter Expressions

Milvus filters use a SQL-like boolean expression language:

```python
client.search(
    collection_name="articles",
    data=[[...]],
    limit=10,
    filter='category == "news" and views > 100 and published == true',
    output_fields=["title", "category", "views"],
)
```

Supported operators include:

| Category | Operators |
|----------|-----------|
| Comparison | `==`, `!=`, `>`, `>=`, `<`, `<=` |
| Logical | `and`, `or`, `not` |
| Range / set | `in`, `not in`, `like` (prefix/suffix wildcard) |
| Math | `+`, `-`, `*`, `/`, `%`, `**` |
| JSON / array | `json_contains`, `array_contains`, `array_length` |

### Examples

```python
# IN clause
filter='category in ["news", "tech", "science"]'

# String LIKE (prefix match)
filter='title like "Intro%"'

# JSON path filter
filter='metadata["year"] >= 2025'

# Array membership
filter='array_contains(tags, "ai")'

# Range on a numeric field
filter='views >= 100 and views <= 1000'
```

### Querying Without a Vector (Scalar-Only)

`query` retrieves entities by filter alone (no ANN), useful for lookups and exports:

```python
rows = client.query(
    collection_name="articles",
    filter='views > 500',
    output_fields=["id", "title", "views"],
    limit=100,
)
```

### JSON Path Indexing (2.6)

Milvus 2.6 adds **JSON Path Indexing** with JSON shredding, delivering up to **100x faster** filtering on nested JSON fields — turning multi-hundred-millisecond filters into single-digit milliseconds.

```python
# Index a specific JSON path (2.6)
index_params.add_index(
    field_name="metadata",
    index_type="INVERTED",
    params={"json_path": 'metadata["year"]', "json_cast_type": "double"},
)
```

### Performance Tips

- Index the fields you **filter on frequently**; don't index everything.
- Use **BITMAP** for low-cardinality categorical fields; **INVERTED** for general filtering.
- Keep filters selective — a filter that matches almost everything provides little pruning.
- For nested JSON, add path indexes on the hot paths (2.6).

### Key Takeaways

- Scalar indexes accelerate metadata filtering used in filtered/hybrid search.
- INVERTED is the general default; BITMAP suits low-cardinality fields; Trie/STL_SORT serve niche cases.
- Filters use a SQL-like boolean language with comparison, logical, set, math, and JSON/array operators.
- Index hot filter fields and JSON paths (2.6) and keep predicates selective for best pruning.
