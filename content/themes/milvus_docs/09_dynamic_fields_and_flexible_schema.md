# Milvus
## 9. Dynamic Fields and Flexible Schema

The **dynamic field** lets a collection accept and store keys that were never declared in its schema. It gives Milvus schema-on-read flexibility while keeping the performance of a typed core schema.

### How It Works

When `enable_dynamic_field=True`, any field in your inserted data that is **not** part of the declared schema is captured into a reserved field named **`$meta`**, stored as JSON key-value pairs. You can then filter and return those keys as if they were regular columns.

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient("http://localhost:19530")

schema = client.create_schema(enable_dynamic_field=True)
schema.add_field("id", DataType.INT64, is_primary=True, auto_id=True)
schema.add_field("vector", DataType.FLOAT_VECTOR, dim=768)
# Note: only id and vector are declared

client.create_collection(collection_name="products", schema=schema)
```

### Inserting Undeclared Fields

```python
client.insert(
    collection_name="products",
    data=[
        {"vector": [0.1] * 768, "brand": "Acme", "price": 19.99, "in_stock": True},
        {"vector": [0.2] * 768, "brand": "Globex", "price": 5.0, "color": "red"},
    ],
)
# brand, price, in_stock, color are all stored in $meta automatically
```

Each entity can carry **different** dynamic keys — no need to share the same shape.

### Filtering on Dynamic Fields

Dynamic keys are queryable with normal boolean expressions:

```python
results = client.search(
    collection_name="products",
    data=[[0.1] * 768],
    limit=5,
    filter='price < 20 and brand == "Acme"',
    output_fields=["brand", "price", "color"],   # may include keys absent on some rows
)
```

Keys that don't exist on a given entity simply return as missing/None in the output.

### Dynamic Field vs JSON Field

These are related but distinct:

| Aspect | Dynamic field (`$meta`) | Explicit `JSON` field |
|--------|------------------------|------------------------|
| Declaration | Implicit, collection-wide flag | Declared as a named field |
| Access | Top-level key names | `field["path"]` syntax |
| Granularity | Many ad-hoc top-level keys | One named JSON document per field |
| Use case | Evolving/sparse metadata | Structured nested objects |

### Performance Considerations

- Dynamic fields are stored as JSON, so filtering them was historically slower than typed scalar fields. Milvus 2.6's **JSON Path Indexing** narrows that gap dramatically.
- For high-cardinality, frequently-filtered attributes, prefer **declaring a typed scalar field** and indexing it.
- Reserve dynamic fields for **optional, sparse, or rapidly evolving** metadata.

### Disabling / Enabling

```python
client.describe_collection("products")["enable_dynamic_field"]   # check the flag
```

The flag is set at creation time. Plan it deliberately: enabling it everywhere is convenient but can lead to "schema sprawl" that is harder to govern.

### Practical Pattern: Stable Core + Flexible Edge

A common production pattern:

1. **Declare** the primary key, vector(s), and the handful of attributes you always filter on (indexed, typed).
2. **Enable** the dynamic field for everything else — experimental flags, per-tenant extras, infrequent metadata.

This keeps hot-path filtering fast while preserving flexibility for the long tail.

### Key Takeaways

- `enable_dynamic_field=True` stores undeclared keys in the reserved `$meta` JSON field.
- Different entities may carry different dynamic keys; they remain filterable and returnable.
- Dynamic fields differ from explicit JSON fields in declaration and access syntax.
- Declare and index the attributes you filter most; use dynamic fields for sparse/evolving metadata.
