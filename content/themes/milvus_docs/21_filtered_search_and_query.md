# Milvus
## 21. Filtered Search and Query

**Filtered search** combines ANN similarity with **scalar predicates**, so you retrieve vectors that are both similar *and* match metadata conditions. Milvus evaluates the filter and the vector search together, returning correctly ranked, filtered results.

### Adding a Filter to Search

Pass a boolean `filter` expression alongside the query vector:

```python
results = client.search(
    collection_name="products",
    data=[[0.1] * 768],
    limit=10,
    filter='price < 100 and category == "electronics" and in_stock == true',
    output_fields=["name", "price", "category"],
    search_params={"params": {"ef": 64}},
)
```

Milvus guarantees you still get up to `limit` results from the **filtered** subset, ranked by similarity — not a post-filtered slice of an unfiltered top-k.

### Pre-Filtering vs Post-Filtering

Milvus performs **filtering integrated with the index traversal** (effectively pre-filtering) so that the ANN search explores only entities satisfying the predicate. This avoids the classic problem where naive post-filtering returns fewer than `k` results.

### The Filter Expression Language

```python
# Comparison and logic
filter='views >= 100 and (category == "news" or category == "tech")'

# Set membership
filter='brand in ["Acme", "Globex"]'

# Negation
filter='not (status == "archived")'

# String prefix / wildcard
filter='title like "Intro%"'

# Numeric range
filter='created_at >= 1700000000 and created_at < 1800000000'
```

### Filtering on JSON and Array Fields

```python
# Nested JSON path
filter='metadata["year"] == 2026 and metadata["lang"] == "en"'

# Array membership and length
filter='array_contains(tags, "featured") and array_length(tags) > 1'

# JSON contains
filter='json_contains(attrs["colors"], "red")'
```

### Scalar-Only Query (No Vector)

When you don't need similarity, `query` retrieves entities purely by filter:

```python
rows = client.query(
    collection_name="products",
    filter='price < 50 and in_stock == true',
    output_fields=["id", "name", "price"],
    limit=100,
)
```

### Get by Primary Key

```python
client.get(collection_name="products", ids=[101, 102, 103],
           output_fields=["name", "price"])
```

### Templated / Parameterized Filters

To avoid string concatenation and injection, use filter parameters:

```python
client.search(
    collection_name="products",
    data=[[...]],
    limit=10,
    filter="category == {cat} and price < {max_price}",
    filter_params={"cat": "electronics", "max_price": 100},
)
```

### Performance of Filtered Search

| Lever | Effect |
|-------|--------|
| **Scalar index** on filtered fields | Major speedup (INVERTED/BITMAP) |
| **Selective filters** | More pruning, faster search |
| **Partition key** matching the filter | Prunes whole partitions |
| **JSON path index** (2.6) | Up to 100x faster nested filtering |

A filter that matches almost everything provides little benefit; a highly selective filter on an indexed field is very fast.

### Iterators for Large Result Sets

For exporting or scanning many matches, use `query_iterator` / `search_iterator` instead of huge `limit`/`offset`:

```python
it = client.query_iterator(collection_name="products",
                           filter='in_stock == true', batch_size=1000,
                           output_fields=["id"])
while True:
    batch = it.next()
    if not batch:
        break
    process(batch)
it.close()
```

### Key Takeaways

- Filtered search applies a boolean predicate together with ANN, returning ranked, filtered top-k.
- Milvus integrates filtering with index traversal to avoid under-filled result sets.
- Use `query`/`get` for scalar-only retrieval; use `filter_params` to parameterize predicates safely.
- Index filtered fields, keep filters selective, and use iterators for large scans.
