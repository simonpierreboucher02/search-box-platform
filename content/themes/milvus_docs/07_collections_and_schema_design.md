# Milvus
## 7. Collections and Schema Design

A **collection** is Milvus's top-level data container, analogous to a table in a relational database. It is defined by a **schema**: an ordered set of typed **fields**, exactly one primary key, and at least one vector field.

### Anatomy of a Collection

- **Primary key field** — a unique identifier (`INT64` or `VARCHAR`). Can be `auto_id`.
- **Vector field(s)** — one or more `FLOAT_VECTOR`, `BINARY_VECTOR`, `FLOAT16_VECTOR`, `BFLOAT16_VECTOR`, `INT8_VECTOR`, or `SPARSE_FLOAT_VECTOR`.
- **Scalar fields** — metadata for filtering: `INT64`, `BOOL`, `VARCHAR`, `FLOAT`, `JSON`, `ARRAY`.
- **Dynamic field** — optional catch-all for undeclared keys (see topic 9).

### Quick Collection (Implicit Schema)

For simple cases, `create_collection` builds a default schema for you:

```python
from pymilvus import MilvusClient

client = MilvusClient("http://localhost:19530")
client.create_collection(
    collection_name="articles",
    dimension=768,            # creates id (INT64, pk) + vector (FLOAT_VECTOR)
    metric_type="COSINE",
    auto_id=True,
)
```

### Explicit Schema (Recommended for Production)

Build a schema field-by-field for full control over types, dimensions, and metadata:

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient("http://localhost:19530")

schema = client.create_schema(
    auto_id=False,
    enable_dynamic_field=True,
    description="News article embeddings",
)
schema.add_field(field_name="id", datatype=DataType.INT64, is_primary=True)
schema.add_field(field_name="embedding", datatype=DataType.FLOAT_VECTOR, dim=768)
schema.add_field(field_name="title", datatype=DataType.VARCHAR, max_length=512)
schema.add_field(field_name="category", datatype=DataType.VARCHAR, max_length=64)
schema.add_field(field_name="views", datatype=DataType.INT64)
schema.add_field(field_name="published", datatype=DataType.BOOL)

client.create_collection(collection_name="articles", schema=schema)
```

### Index Parameters at Creation Time

You can attach index parameters so the collection is searchable immediately:

```python
index_params = client.prepare_index_params()
index_params.add_index(
    field_name="embedding",
    index_type="HNSW",
    metric_type="COSINE",
    params={"M": 16, "efConstruction": 200},
)
client.create_collection(
    collection_name="articles",
    schema=schema,
    index_params=index_params,
)
```

### Schema Design Best Practices

| Decision | Guidance |
|----------|----------|
| Primary key | Use `INT64` + `auto_id=True` unless you must supply your own keys |
| VARCHAR length | Set `max_length` realistically; oversizing wastes memory |
| Vector dimension | Must match your embedding model exactly (e.g., 768, 1024, 1536) |
| Scalar fields | Add only fields you will filter on or return |
| Dynamic field | Enable when metadata is sparse or evolving |
| Metric type | Match the model: COSINE/IP for normalized text embeddings, L2 for images |

### Inspecting and Managing Collections

```python
client.describe_collection("articles")
client.list_collections()
client.has_collection("articles")
client.rename_collection("articles", "news")
client.drop_collection("news")
```

### Schema Immutability and Evolution

The **core schema** (declared fields) is largely immutable after creation — you cannot retype or remove fields. To evolve, prefer the **dynamic field** for new optional metadata, or create a new collection and re-ingest. Some operations (adding certain fields, altering field properties) are supported in newer versions but plan schema carefully up front.

### Key Takeaways

- A collection = schema (typed fields) + exactly one primary key + at least one vector field.
- Use `create_collection(dimension=...)` for prototypes; build explicit schemas for production.
- Match vector `dim` and `metric_type` to your embedding model.
- The declared schema is largely immutable; use the dynamic field for evolving metadata.
