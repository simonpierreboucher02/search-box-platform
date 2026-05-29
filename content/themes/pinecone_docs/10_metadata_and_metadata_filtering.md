# Pinecone
## 10. Metadata and Metadata Filtering

**Metadata** is structured data attached to each record. **Metadata filtering** lets you combine semantic similarity with precise, attribute-based constraints in a single query — returning only records that both match the filter and are nearest to the query vector.

### Metadata Types

Pinecone metadata supports a constrained JSON model:

| Type | Example | Filterable operators |
|------|---------|----------------------|
| String | `"genre": "drama"` | `$eq`, `$ne`, `$in`, `$nin` |
| Number (int/float) | `"year": 2026` | `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$nin` |
| Boolean | `"in_stock": true` | `$eq`, `$ne` |
| List of strings | `"tags": ["ai","db"]` | `$in`, `$nin` (membership) |

Nested objects are not supported as filterable values; flatten them. Null is not a valid value.

### Attaching Metadata

```python
index.upsert(
    namespace="movies",
    vectors=[
        {"id": "m1", "values": vec1, "metadata": {"genre": "drama", "year": 2021, "rating": 8.4}},
        {"id": "m2", "values": vec2, "metadata": {"genre": "action", "year": 2024, "rating": 7.1}},
    ],
)
```

### Filter Operators

| Operator | Meaning |
|----------|---------|
| `$eq` / `$ne` | equals / not equals |
| `$gt` / `$gte` / `$lt` / `$lte` | numeric comparisons |
| `$in` / `$nin` | value in / not in a list |
| `$and` / `$or` | combine sub-filters |
| `$exists` | field is present |

### Filtered Query Examples

```python
# Drama films from 2020 or later, rated above 8
res = index.query(
    namespace="movies",
    vector=query_vec,
    top_k=10,
    filter={
        "$and": [
            {"genre": {"$eq": "drama"}},
            {"year": {"$gte": 2020}},
            {"rating": {"$gt": 8.0}},
        ]
    },
    include_metadata=True,
)
```

```python
# Either action or thriller, excluding a list of IDs' tags
filter = {
    "$or": [
        {"genre": {"$eq": "action"}},
        {"genre": {"$eq": "thriller"}},
    ]
}
```

Implicit AND with shorthand:

```python
filter = {"in_stock": True, "price": {"$lte": 50}}   # both must hold
```

### Filtering in Deletes

Metadata filters also drive bulk deletes (behavior can vary by index type/version; verify support):

```python
index.delete(namespace="movies", filter={"year": {"$lt": 2000}})
```

### Selective Metadata Indexing (Pod-Based Legacy)

On legacy pod-based indexes you could configure which metadata fields were indexed for filtering (`metadata_config`) to save memory. Serverless indexes handle metadata indexing automatically; no manual configuration is required.

### Design Guidelines

- **Keep metadata lean.** Store only fields you will filter on or need returned. Large metadata increases storage and per-query cost.
- **Use the right types.** Numbers for ranges, booleans for flags, string lists for tags.
- **Normalize values.** Consistent casing/units (e.g. always lowercase categories) prevents filter misses.
- **Avoid high-cardinality free text** in metadata you intend to filter; that is what vectors are for.
- **Combine with namespaces.** Use namespaces for tenant isolation and metadata for in-tenant attributes.

### Filtering vs Post-Filtering

Pinecone applies the filter **during** the nearest-neighbor search, so you always get `top_k` results that satisfy the filter (subject to availability), rather than retrieving `top_k` and discarding non-matches afterward. This makes filters both correct and efficient — a tight filter can also reduce read-unit cost by shrinking the search space.

### Key Takeaways

- Metadata supports strings, numbers, booleans, and string lists.
- Filters use operators like `$eq`, `$gte`, `$in`, `$and`, `$or`, applied during search.
- Filtering returns `top_k` matches that satisfy the predicate, not post-filtered leftovers.
- Keep metadata lean and normalized; store only what you filter or return.
- Serverless indexes metadata automatically (no `metadata_config` needed).

### References

- Metadata filtering: https://docs.pinecone.io/guides/index-data/indexing-overview
- Filter with metadata: https://docs.pinecone.io/guides/search/filter-by-metadata
