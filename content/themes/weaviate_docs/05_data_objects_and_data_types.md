# Weaviate
## 5. Data Objects and Data Types

A **data object** in Weaviate is a single record belonging to a collection. It has a **UUID**, a set of typed **properties**, one or more **vectors**, and optional metadata such as creation time.

### Anatomy of an Object

```json
{
  "id": "6a8c7b2e-1f3d-4a9b-8c0e-9d2f1a4b6c8e",
  "class": "Article",
  "properties": {
    "title": "Vector search explained",
    "views": 1024,
    "published": "2026-01-15T08:00:00Z"
  },
  "vector": [0.012, -0.456, 0.789, ...],
  "tenant": "acme-corp"
}
```

### Supported Data Types

| DataType | Description | Example |
|----------|-------------|---------|
| `TEXT` | UTF-8 string (tokenized for BM25). | `"hello"` |
| `TEXT_ARRAY` | List of strings. | `["a", "b"]` |
| `INT` | 64-bit integer. | `42` |
| `INT_ARRAY` | List of integers. | `[1, 2, 3]` |
| `NUMBER` | 64-bit float. | `3.14` |
| `NUMBER_ARRAY` | List of floats. | `[1.0, 2.5]` |
| `BOOL` | Boolean. | `true` |
| `BOOL_ARRAY` | List of booleans. | `[true, false]` |
| `DATE` | RFC 3339 timestamp. | `"2026-05-29T00:00:00Z"` |
| `DATE_ARRAY` | List of dates. | — |
| `UUID` | UUID value. | `"6a8c..."` |
| `UUID_ARRAY` | List of UUIDs. | — |
| `GEO_COORDINATES` | Latitude/longitude pair. | `{lat, lon}` |
| `PHONE_NUMBER` | Parsed phone number object. | — |
| `BLOB` | Base64-encoded binary (e.g., images). | — |
| `OBJECT` / `OBJECT_ARRAY` | Nested object(s). | — |
| Cross-reference | Link to another collection. | see topic 20 |

### Inserting Objects

```python
import weaviate
from weaviate.util import generate_uuid5

client = weaviate.connect_to_local()
articles = client.collections.use("Article")

# Insert with auto-generated UUID
uuid = articles.data.insert({
    "title": "Vector search explained",
    "views": 1024,
    "published": "2026-01-15T08:00:00Z",
})

# Deterministic UUID from a natural key (idempotent imports)
det_uuid = generate_uuid5("article-12345")
articles.data.insert(
    properties={"title": "Stable ID example"},
    uuid=det_uuid,
)
client.close()
```

### Geo Coordinates and Special Types

```python
from weaviate.classes.config import Property, DataType
# In schema:  Property(name="location", data_type=DataType.GEO_COORDINATES)

articles.data.insert({
    "title": "HQ",
    "location": {"latitude": 52.366, "longitude": 4.895},
})
```

### Nested Objects

```python
from weaviate.classes.config import Property, DataType

Property(
    name="metadata",
    data_type=DataType.OBJECT,
    nested_properties=[
        Property(name="source", data_type=DataType.TEXT),
        Property(name="score", data_type=DataType.NUMBER),
    ],
)
```

### Reading, Updating, Deleting

```python
# Fetch by ID with its vector
obj = articles.query.fetch_object_by_id(uuid, include_vector=True)
print(obj.properties, obj.vector)

# Partial update (PATCH semantics) — only listed props change
articles.data.update(uuid=uuid, properties={"views": 2048})

# Full replace (PUT semantics) — unspecified props are removed
articles.data.replace(uuid=uuid, properties={"title": "New title"})

# Delete a single object
articles.data.delete_by_id(uuid)
```

### Object Metadata

Queries can return metadata such as `creation_time`, `last_update_time`, the `distance`/`score`, and the vector itself:

```python
from weaviate.classes.query import MetadataQuery

res = articles.query.near_text(
    "vectors", limit=2,
    return_metadata=MetadataQuery(distance=True, creation_time=True),
    include_vector=True,
)
for o in res.objects:
    print(o.metadata.distance, o.metadata.creation_time)
```

### Key Takeaways

- Every object has a UUID, typed properties, and one or more vectors.
- Weaviate supports rich types: text, numeric, bool, date, UUID, geo, blob, nested objects.
- Use `generate_uuid5` for idempotent imports keyed on a natural identifier.
- `update` is a partial PATCH; `replace` is a full PUT.

### References

- Data types: https://docs.weaviate.io/weaviate/config-refs/datatypes
- Manage objects: https://docs.weaviate.io/weaviate/manage-objects
