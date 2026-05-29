# Weaviate
## 4. Collections and Schema Design

A **collection** (historically called a "class") is the central organizing unit in Weaviate. Each collection groups objects that share a schema: properties, a vectorizer configuration, a vector index, and replication/sharding settings.

### Naming Rules

- Collection names **start with an uppercase letter** (e.g., `Article`, `Product`).
- Property names **start with a lowercase letter** (e.g., `title`, `price`).
- Names are validated; invalid characters are rejected.

### Creating a Collection (Python v4)

```python
import weaviate
from weaviate.classes.config import Configure, Property, DataType, Tokenization

client = weaviate.connect_to_local()

client.collections.create(
    name="Article",
    description="News articles with semantic search",
    vector_config=Configure.Vectors.text2vec_openai(model="text-embedding-3-small"),
    properties=[
        Property(name="title", data_type=DataType.TEXT,
                 tokenization=Tokenization.WORD),
        Property(name="body", data_type=DataType.TEXT),
        Property(name="url", data_type=DataType.TEXT,
                 skip_vectorization=True, index_searchable=False),
        Property(name="published", data_type=DataType.DATE),
        Property(name="views", data_type=DataType.INT),
    ],
)
client.close()
```

### Auto-Schema

If you insert objects without first defining properties, **auto-schema** infers them from the data. It is convenient for prototyping but **not recommended for production** because inferred types and tokenization may be wrong. Disable it with `AUTOSCHEMA_ENABLED=false`.

### Vectorizer Configuration

The `vector_config` parameter controls how vectors are created. Since Python client **v4.16.0**, `vectorizer_config` was replaced by `vector_config`, and `Configure.NamedVectors` became `Configure.Vectors`.

```python
# Single default vector with a vectorizer
vector_config=Configure.Vectors.text2vec_cohere()

# Bring your own vectors (no automatic vectorization)
vector_config=Configure.Vectors.self_provided()
```

### Named Vectors

A collection can hold multiple **named vectors**, each with its own vectorizer, source properties, and index. This lets you embed different aspects of an object separately.

```python
client.collections.create(
    "Product",
    vector_config=[
        Configure.Vectors.text2vec_openai(
            name="title_vec", source_properties=["title"]),
        Configure.Vectors.text2vec_openai(
            name="desc_vec", source_properties=["description"]),
    ],
    properties=[
        Property(name="title", data_type=DataType.TEXT),
        Property(name="description", data_type=DataType.TEXT),
    ],
)
```

At query time you choose which named vector to search with `target_vector="title_vec"`.

### Property-Level Settings

| Setting | Effect |
|---------|--------|
| `skip_vectorization=True` | Exclude this property from the embedding input. |
| `index_searchable=False` | Exclude from BM25 inverted index (saves space). |
| `index_filterable=False` | Exclude from `where` filtering. |
| `index_range_filters=True` | Enable efficient numeric range filters. |
| `tokenization` | How text is split (`WORD`, `FIELD`, `LOWERCASE`, `WHITESPACE`). |

### Inspecting and Updating

```python
articles = client.collections.use("Article")
config = articles.config.get()
print(config.properties)

# Add a property after creation
from weaviate.classes.config import Property, DataType
articles.config.add_property(Property(name="author", data_type=DataType.TEXT))
```

> Note: existing properties **cannot** be removed or have their type changed; you can only add new ones. Plan your schema carefully.

### Schema Design Best Practices

- **Set the vectorizer explicitly**; do not rely on auto-schema for production.
- Mark non-semantic fields (IDs, URLs) with `skip_vectorization=True`.
- Disable `index_searchable`/`index_filterable` on fields you never query to save memory.
- Use named vectors when an object has distinct semantic facets.
- Choose tokenization deliberately: `FIELD` for exact-match codes, `WORD` for prose.

### Key Takeaways

- Collections group objects with a shared schema; names are case-sensitive by convention.
- Use `vector_config` (v4.16+) to define vectorizers and named vectors.
- Auto-schema is for prototyping only — define schemas explicitly in production.
- Properties can be added later but not removed or retyped.

### References

- Collection definitions: https://docs.weaviate.io/weaviate/manage-collections
- Collection config reference: https://docs.weaviate.io/weaviate/config-refs/collections
