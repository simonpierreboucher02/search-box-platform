# Milvus
## 8. Data Types and Field Configuration

Milvus supports a rich set of **field data types** spanning vectors, scalars, and structured types. Choosing the right types and configuration controls memory usage, query expressiveness, and correctness.

### Vector Data Types

| Type | Element | Typical use |
|------|---------|-------------|
| `FLOAT_VECTOR` | float32 | Standard dense embeddings |
| `FLOAT16_VECTOR` | float16 | Half-precision dense (memory savings) |
| `BFLOAT16_VECTOR` | bfloat16 | ML-friendly half precision |
| `INT8_VECTOR` | int8 | Quantized dense embeddings (2.5+) |
| `BINARY_VECTOR` | bits | Hamming/Jaccard, hashing |
| `SPARSE_FLOAT_VECTOR` | sparse float | BM25, SPLADE, learned sparse |

```python
from pymilvus import DataType

schema.add_field("dense",  DataType.FLOAT_VECTOR, dim=1024)
schema.add_field("sparse", DataType.SPARSE_FLOAT_VECTOR)   # no fixed dim
schema.add_field("binary", DataType.BINARY_VECTOR, dim=128)
```

### Scalar Data Types

| Type | Notes |
|------|-------|
| `BOOL` | true/false |
| `INT8` / `INT16` / `INT32` / `INT64` | Integers; `INT64` required for primary key |
| `FLOAT` / `DOUBLE` | Floating-point scalars |
| `VARCHAR` | Strings; requires `max_length` |
| `JSON` | Arbitrary nested JSON objects |
| `ARRAY` | Homogeneous list of a scalar `element_type` |

### Configuring Common Fields

```python
# Primary key with auto-generated IDs
schema.add_field("id", DataType.INT64, is_primary=True, auto_id=True)

# VARCHAR requires max_length
schema.add_field("url", DataType.VARCHAR, max_length=2048)

# ARRAY requires element_type and max_capacity
schema.add_field(
    "tags",
    DataType.ARRAY,
    element_type=DataType.VARCHAR,
    max_capacity=10,
    max_length=64,        # max length per string element
)

# JSON for flexible nested metadata
schema.add_field("metadata", DataType.JSON)

# Nullable / default values (2.4.x+)
schema.add_field("score", DataType.FLOAT, nullable=True, default_value=0.0)
```

### JSON Fields

`JSON` fields store nested documents and support filtering with path expressions:

```python
# Insert
{"id": 1, "vector": [...], "metadata": {"author": "kim", "year": 2026, "tags": ["ai"]}}

# Filter by nested JSON path
client.query(
    collection_name="docs",
    filter='metadata["year"] >= 2025 and metadata["author"] == "kim"',
    output_fields=["id"],
)
```

In Milvus 2.6, **JSON Path Indexing** with JSON shredding makes nested-field filtering up to **100x faster**.

### ARRAY Fields

Arrays hold a fixed-capacity list of a single scalar type and support membership filters:

```python
client.query(
    collection_name="docs",
    filter='array_contains(tags, "ai")',
    output_fields=["id", "tags"],
)
```

### Choosing Types for Memory Efficiency

- Use `FLOAT16_VECTOR` / `INT8_VECTOR` to halve or quarter vector memory when recall permits.
- Right-size `VARCHAR.max_length` and `ARRAY.max_capacity` — they reserve space.
- Prefer narrow integer types (`INT8`/`INT32`) for small-range scalars.

### Type-to-Metric Compatibility

| Vector type | Compatible metrics |
|-------------|--------------------|
| FLOAT/FLOAT16/BFLOAT16/INT8 | `L2`, `IP`, `COSINE` |
| BINARY | `HAMMING`, `JACCARD` |
| SPARSE | `IP` (and `BM25` for full-text) |

### Key Takeaways

- Milvus supports dense, sparse, and binary vector types plus rich scalar, JSON, and ARRAY types.
- `VARCHAR` needs `max_length`; `ARRAY` needs `element_type` and `max_capacity`.
- JSON and ARRAY enable flexible metadata with path/membership filters; 2.6 adds JSON path indexes.
- Choose lower-precision vector types and right-sized scalars to control memory.
