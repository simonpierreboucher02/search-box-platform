# LanceDB
## 5. Creating Tables and Schemas

A **table** is the primary unit of organization in LanceDB — analogous to a table in a relational database, but capable of holding vectors, scalars, and large binary blobs side by side. LanceDB offers several ways to define a table's **schema**: from Python dicts, from Apache Arrow schemas, and from **Pydantic** models via `LanceModel`. Choosing the right approach gives you type safety, clarity, and automatic embedding integration.

### Creating from a List of Dicts (Inferred Schema)

The quickest way to create a table is to hand LanceDB data and let it infer the schema.

```python
import lancedb

db = lancedb.connect("./my_lancedb")

data = [
    {"id": 1, "text": "hello world", "vector": [0.1, 0.2, 0.3]},
    {"id": 2, "text": "goodbye world", "vector": [0.4, 0.5, 0.6]},
]

table = db.create_table("docs", data=data)
print(table.schema)
```

LanceDB infers the vector dimension from the first rows. This is convenient for prototyping but offers no compile-time guarantees.

### Creating from an Explicit Arrow Schema

For production, define the schema explicitly with **PyArrow**. This pins types, dimensions, and nullability.

```python
import lancedb
import pyarrow as pa

schema = pa.schema([
    pa.field("id", pa.int64()),
    pa.field("text", pa.string()),
    pa.field("vector", pa.list_(pa.float32(), 384)),  # fixed-size vector
    pa.field("category", pa.string()),
])

db = lancedb.connect("./my_lancedb")
table = db.create_table("docs", schema=schema)   # empty table with schema
```

Using `pa.list_(pa.float32(), 384)` declares a **fixed-size list** — the canonical way to store embeddings. The fixed length lets LanceDB build vector indexes efficiently.

### Creating from a Pydantic Model (LanceModel)

LanceDB ships a Pydantic integration. Subclass `LanceModel` and use the `Vector` helper to declare embedding columns. This gives you validation, IDE autocomplete, and a clean data contract.

```python
import lancedb
from lancedb.pydantic import LanceModel, Vector

class Document(LanceModel):
    id: int
    text: str
    category: str
    vector: Vector(384)   # fixed-size float32 vector of dim 384

db = lancedb.connect("./my_lancedb")
table = db.create_table("docs", schema=Document)

# Insert validated objects
table.add([
    Document(id=1, text="hello", category="a", vector=[0.0] * 384),
])
```

### Creating from Pandas / Polars / Arrow Tables

You can build a table directly from an existing DataFrame or Arrow table.

```python
import pandas as pd

df = pd.DataFrame({
    "id": [1, 2],
    "text": ["a", "b"],
    "vector": [[0.1, 0.2], [0.3, 0.4]],
})
table = db.create_table("from_pandas", data=df)
```

### Handling Existing Tables: mode and exist_ok

By default, `create_table` raises if the table already exists. Control this with `mode` / `exist_ok`.

```python
# Overwrite if exists
table = db.create_table("docs", data=data, mode="overwrite")

# Do nothing (open existing) if it already exists
table = db.create_table("docs", data=data, exist_ok=True)

# Open an existing table without creating
table = db.open_table("docs")
```

### Inspecting Schema and Metadata

```python
table = db.open_table("docs")
print(table.schema)        # Arrow schema
print(table.count_rows())  # number of rows
print(table.version)       # current version number
print(db.table_names())    # all tables in the database
```

### Supported Data Types

LanceDB inherits the **Arrow type system**, so tables can hold:

| Category | Examples |
|----------|----------|
| Numeric | `int8/16/32/64`, `float16/32/64`, `decimal` |
| Text | `string`, `large_string` |
| Boolean | `bool` |
| Temporal | `timestamp`, `date32/64` |
| Binary | `binary`, `large_binary` (images, audio, blobs) |
| Vectors | `list_(float32, dim)` fixed-size lists |
| Nested | `struct`, `list`, `map` |

### Best Practices for Schema Design

- **Always pin vector dimension** with a fixed-size list to enable indexing.
- Use `float32` for vectors unless you have a strong reason for `float16` (memory savings) or `float64`.
- Keep a stable **primary key** column (e.g., `id`) to support upserts via `merge_insert`.
- Store filterable attributes (category, tenant, timestamp) as scalar columns so you can index and filter them.
- Prefer **Pydantic `LanceModel`** when you want validation and want to attach embedding functions.

### Key Takeaways

- Tables can be created from **dicts (inferred)**, **Arrow schemas**, or **Pydantic `LanceModel`**.
- Declare vectors as **fixed-size float32 lists** (`Vector(dim)` or `pa.list_(pa.float32(), dim)`).
- Control collisions with `mode="overwrite"` or `exist_ok=True`.
- Pin types and a primary key for robust production schemas.

### References

- Pydantic integration: https://lancedb.com/documentation/python/pydantic/
- Tables guide: https://docs.lancedb.com/
