# Weaviate
## 16. Filtering with Where

**Filters** restrict search results to objects matching structured conditions on their properties. Weaviate applies filters using the **inverted index**, and crucially, filtering is **combined with vector search** so you get semantically relevant results that also satisfy metadata constraints (e.g., "similar documents published after 2024").

### Pre-Filtering

Weaviate uses **pre-filtering**: the filter is applied during the ANN traversal so that only matching candidates are considered. This avoids the recall problems of naive post-filtering and keeps results accurate even with selective filters.

### Building Filters (Python v4)

The `Filter` helper builds conditions fluently.

```python
import weaviate
from weaviate.classes.query import Filter

client = weaviate.connect_to_local()
docs = client.collections.use("Doc")

res = docs.query.near_text(
    query="renewable energy",
    filters=Filter.by_property("year").greater_than(2020),
    limit=10,
)
client.close()
```

### Comparison Operators

| Method | SQL-like meaning |
|--------|------------------|
| `.equal(v)` | `= v` |
| `.not_equal(v)` | `!= v` |
| `.greater_than(v)` / `.greater_or_equal(v)` | `>` / `>=` |
| `.less_than(v)` / `.less_or_equal(v)` | `<` / `<=` |
| `.like("*neural*")` | wildcard text match |
| `.contains_any([...])` | array contains any value |
| `.contains_all([...])` | array contains all values |
| `.is_none(True)` | property is null |
| `.within_geo_range(...)` | geo distance |

### Combining Conditions

```python
from weaviate.classes.query import Filter

f = (
    Filter.by_property("category").equal("science")
    & Filter.by_property("year").greater_or_equal(2022)
    & (Filter.by_property("lang").equal("en") | Filter.by_property("lang").equal("fr"))
)

res = docs.query.hybrid(query="quantum computing", filters=f, limit=10)
```

`&` is logical AND, `|` is logical OR; group with parentheses.

### Text Wildcards and Like

```python
res = docs.query.fetch_objects(
    filters=Filter.by_property("title").like("*database*"),
    limit=20,
)
```

> `like` matching depends on tokenization. For substring matching on whole values, use `FIELD` tokenization.

### Filtering on Arrays

```python
# Objects whose tags array contains both "ai" and "vector"
Filter.by_property("tags").contains_all(["ai", "vector"])

# Objects whose tags contain any of these
Filter.by_property("tags").contains_any(["ml", "nlp"])
```

### Filtering by Metadata and ID

```python
from weaviate.classes.query import Filter
import datetime

# By object ID
Filter.by_id().equal("6a8c7b2e-1f3d-4a9b-8c0e-9d2f1a4b6c8e")

# By creation time
Filter.by_creation_time().greater_than(
    datetime.datetime(2025, 1, 1, tzinfo=datetime.timezone.utc))
```

### Filtering on References

Filter by properties of a linked object (see cross-references, topic 20):

```python
Filter.by_ref("author").by_property("country").equal("Canada")
```

### Geo Filtering

```python
from weaviate.classes.query import GeoCoordinate

Filter.by_property("location").within_geo_range(
    coordinate=GeoCoordinate(latitude=52.37, longitude=4.89),
    distance=10000,   # meters
)
```

### GraphQL Equivalent

```graphql
{
  Get {
    Doc(
      where: {
        operator: And
        operands: [
          { path: ["category"], operator: Equal, valueText: "science" }
          { path: ["year"], operator: GreaterThanEqual, valueInt: 2022 }
        ]
      }
      nearText: { concepts: ["quantum computing"] }
      limit: 10
    ) { title year }
  }
}
```

### Performance Notes

- Mark filterable properties with `index_filterable=True` (default for most types).
- Use `index_range_filters=True` for efficient numeric/date range queries.
- Avoid `like` with leading wildcards on large collections — it is expensive.
- Highly selective filters benefit most from pre-filtering.

### Key Takeaways

- Filters combine with vector/keyword search via efficient pre-filtering.
- Build conditions with the `Filter` helper; combine using `&` and `|`.
- Support exists for comparisons, wildcards, arrays, geo, refs, and metadata.
- Enable `index_filterable`/`index_range_filters` for the properties you filter.

### References

- Filters: https://docs.weaviate.io/weaviate/search/filters
- GraphQL where: https://docs.weaviate.io/weaviate/api/graphql/filters
