# Weaviate
## 13. Semantic Vector Search

**Semantic search** finds objects by **meaning** rather than exact keywords. Weaviate ranks results by the distance between a query vector and stored object vectors. The main operators are `near_text`, `near_vector`, and `near_object`.

### near_text — Search with Natural Language

`near_text` is available when the collection has a **vectorizer module**. Weaviate embeds the query string with the same model used at import and returns the nearest objects.

```python
import weaviate
from weaviate.classes.query import MetadataQuery

client = weaviate.connect_to_local()
docs = client.collections.use("Doc")

res = docs.query.near_text(
    query="how do neural networks learn",
    limit=5,
    return_metadata=MetadataQuery(distance=True),
)
for o in res.objects:
    print(o.properties["title"], "->", o.metadata.distance)

client.close()
```

### near_vector — Search with a Query Vector

Use when you supply your own vectors (BYOV) or have precomputed the query embedding.

```python
query_vec = embed("how do neural networks learn")

res = docs.query.near_vector(
    near_vector=query_vec,
    limit=5,
    return_metadata=MetadataQuery(distance=True, certainty=True),
)
```

### near_object — Find Similar Objects

Find objects similar to an existing one by its UUID (great for "more like this").

```python
res = docs.query.near_object(
    near_object="6a8c7b2e-1f3d-4a9b-8c0e-9d2f1a4b6c8e",
    limit=5,
)
```

### Controlling the Result Set

| Parameter | Purpose |
|-----------|---------|
| `limit` | Maximum number of results. |
| `offset` | Skip N results (pagination). |
| `distance` | Maximum distance threshold (cutoff). |
| `certainty` | Minimum cosine certainty (0–1, cosine only). |
| `target_vector` | Which named vector to search. |
| `return_properties` | Restrict returned fields. |
| `return_metadata` | Include distance, certainty, timestamps, etc. |
| `include_vector` | Return the stored vector(s). |

```python
res = docs.query.near_text(
    query="vector databases",
    distance=0.25,                 # only results closer than 0.25
    target_vector="title_vec",     # named vector
    return_properties=["title", "url"],
    limit=10,
)
```

### Threshold-Based Retrieval

Instead of a fixed `limit`, use `distance` (or `certainty`) to return **all** sufficiently similar objects:

```python
res = docs.query.near_text(query="climate policy", distance=0.3)
print(len(res.objects), "objects within distance 0.3")
```

### Autocut

`auto_limit` (autocut) groups results by jumps in distance and returns only the closest `N` groups, automatically trimming the long tail of weak matches.

```python
res = docs.query.near_text(query="renewable energy", auto_limit=2)
```

### GraphQL Equivalent

```graphql
{
  Get {
    Doc(
      nearText: { concepts: ["how do neural networks learn"] }
      limit: 5
    ) {
      title
      _additional { distance certainty }
    }
  }
}
```

### Grouping Results

Group nearest results by a property (e.g., deduplicate by source):

```python
from weaviate.classes.query import GroupBy

res = docs.query.near_text(
    query="space exploration",
    group_by=GroupBy(prop="source", number_of_groups=3, objects_per_group=2),
)
for grp_name, grp in res.groups.items():
    print(grp_name, len(grp.objects))
```

### Practical Tips

- **Match query and import vectorizers** — semantic search assumes the same model.
- Use `distance`/`certainty` thresholds to avoid surfacing irrelevant matches.
- Use `auto_limit` when result counts vary widely across queries.
- Combine with `where` filters (topic 16) for hybrid precision.

### Key Takeaways

- `near_text` embeds the query automatically (needs a vectorizer).
- `near_vector` and `near_object` search by supplied vector or existing object.
- Control results with `limit`, `offset`, `distance`, `certainty`, and `auto_limit`.
- Use `target_vector` to search a specific named vector.

### References

- Similarity search: https://docs.weaviate.io/weaviate/search/similarity
- GraphQL search operators: https://docs.weaviate.io/weaviate/api/graphql/search-operators
