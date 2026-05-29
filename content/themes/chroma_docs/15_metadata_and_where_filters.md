# Chroma
## 15. Metadata And Where Filters

Vector similarity alone is often not enough — you frequently need to restrict results by structured attributes such as author, date, category, or access level. Chroma's **`where`** filter operates on **metadata** and can be combined with semantic search. This topic is a complete reference for metadata filtering.

### Metadata Recap

Each record can carry a flat dictionary of scalar metadata:

```python
collection.add(
    ids=["1", "2", "3"],
    documents=["a", "b", "c"],
    metadatas=[
        {"author": "Alice", "year": 2025, "rating": 4.5, "published": True},
        {"author": "Bob",   "year": 2026, "rating": 3.8, "published": False},
        {"author": "Alice", "year": 2024, "rating": 4.9, "published": True},
    ],
)
```

Supported value types: `str`, `int`, `float`, `bool` (and lists in recent versions for membership operators).

### The where Filter Structure

A `where` filter is a dictionary mapping metadata fields to conditions:

```python
# Shorthand equality
where = {"author": "Alice"}

# Explicit operator form
where = {"year": {"$gte": 2025}}
```

### Comparison Operators

| Operator | Meaning | Valid types |
|----------|---------|-------------|
| `$eq` | Equal to | str, int, float, bool |
| `$ne` | Not equal to | str, int, float, bool |
| `$gt` | Greater than | int, float |
| `$gte` | Greater than or equal | int, float |
| `$lt` | Less than | int, float |
| `$lte` | Less than or equal | int, float |
| `$in` | Value is in a list | list of same-typed values |
| `$nin` | Value is not in a list | list of same-typed values |

Examples:

```python
collection.query(query_texts=["x"], n_results=5, where={"rating": {"$gte": 4.0}})
collection.get(where={"author": {"$in": ["Alice", "Carol"]}})
collection.get(where={"year": {"$ne": 2024}})
```

### Logical Operators: $and and $or

Combine multiple conditions:

```python
# AND: both must hold
where = {
    "$and": [
        {"author": "Alice"},
        {"year": {"$gte": 2025}},
    ]
}

# OR: at least one must hold
where = {
    "$or": [
        {"rating": {"$gte": 4.8}},
        {"published": True},
    ]
}
```

Logical operators can nest:

```python
where = {
    "$and": [
        {"published": True},
        {"$or": [
            {"author": "Alice"},
            {"year": {"$gte": 2026}},
        ]},
    ]
}
```

### Implicit AND for Multiple Keys

Listing several fields at the top level is treated as AND:

```python
# author == "Alice" AND year >= 2025
where = {"author": "Alice", "year": {"$gte": 2025}}
```

### Array Metadata and $contains

Recent versions support **list-valued metadata** filtered with `$contains` / `$not_contains`:

```python
collection.add(
    ids=["1"],
    documents=["multi-tag doc"],
    metadatas=[{"tags": ["ai", "search", "rag"]}],
)

collection.get(where={"tags": {"$contains": "rag"}})
```

(Do not confuse this with `where_document`'s `$contains`, which searches document text — see topic 16.)

### Filtering in query vs get

The same `where` works in both:

```python
# Semantic search restricted by metadata
collection.query(
    query_texts=["machine learning"],
    n_results=5,
    where={"$and": [{"published": True}, {"year": {"$gte": 2025}}]},
)

# Pure metadata fetch (no similarity)
collection.get(where={"author": "Alice"})
```

### Performance Notes

- Filtering narrows candidates before/around the ANN search. Highly selective filters can change effective recall, so increase `n_results` if a strict filter removes too many neighbors.
- Index metadata fields you filter on frequently by keeping the metadata schema consistent across records.
- Keep metadata values typed consistently (do not store a year as `2025` in some records and `"2025"` in others) — operators are type-sensitive.

### Key Takeaways

- **`where`** filters on **metadata** using `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$nin`.
- Combine conditions with **`$and`** and **`$or`**; multiple top-level keys imply AND.
- List-valued metadata supports **`$contains`** / **`$not_contains`**.
- The same `where` works in both `query` and `get`; keep metadata types consistent.
