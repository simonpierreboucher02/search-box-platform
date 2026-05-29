# LanceDB
## 8. Bring Your Own Vectors

While LanceDB's embedding API is convenient, many production pipelines compute embeddings **externally** — in a distributed batch job, on dedicated GPU workers, or with a model not in the registry. In these cases you **bring your own vectors (BYOV)**: you compute embeddings yourself and store them directly as a vector column. This topic covers the BYOV workflow, schema requirements, and how to query when no embedding function is attached.

### When to Bring Your Own Vectors

- You embed at massive scale with a distributed framework (Ray, Spark, Daft).
- You use a custom or proprietary model not available in the registry.
- You want full control over batching, caching, GPU scheduling, or cost.
- You are migrating precomputed embeddings from another system.

### Schema for BYOV

Declare the vector column as a **fixed-size float32 list** matching your model's dimension. No `SourceField`/`VectorField` is needed.

```python
import lancedb
import pyarrow as pa

DIM = 768

schema = pa.schema([
    pa.field("id", pa.int64()),
    pa.field("text", pa.string()),
    pa.field("vector", pa.list_(pa.float32(), DIM)),
])

db = lancedb.connect("./my_lancedb")
table = db.create_table("byov", schema=schema)
```

Or with Pydantic:

```python
from lancedb.pydantic import LanceModel, Vector

class Doc(LanceModel):
    id: int
    text: str
    vector: Vector(768)   # you supply the values
```

### Ingesting Precomputed Vectors

You compute embeddings with your model of choice, then add rows that already contain the `vector` field.

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("all-mpnet-base-v2")   # 768-dim
texts = ["first document", "second document"]
vectors = model.encode(texts).tolist()             # list of 768-d vectors

rows = [
    {"id": i, "text": t, "vector": v}
    for i, (t, v) in enumerate(zip(texts, vectors))
]
table.add(rows)
```

### Querying with Your Own Query Vector

Without an attached embedding function, you must embed the **query** with the **same model** and pass the resulting vector to `search`.

```python
query_vec = model.encode("find similar documents").tolist()
results = table.search(query_vec).limit(5).to_pandas()
print(results[["text", "_distance"]])
```

> Critical rule: the query embedding **must come from the same model and preprocessing** as the stored vectors. A mismatch silently produces poor results.

### Distributed Embedding with Daft

For very large corpora, a distributed engine like **Daft** can compute embeddings and write Lance directly.

```python
import daft

df = daft.read_parquet("s3://corpus/*.parquet")
df = df.with_column(
    "vector",
    df["text"].apply(embed_batch, return_dtype=daft.DataType.fixed_size_list(daft.DataType.float32(), 768)),
)
df.write_lance("s3://my-bucket/lancedb/corpus.lance")
```

### Multiple Vector Columns

A single table can hold **several vector columns** (e.g., a text embedding and an image embedding, or embeddings from different models). Specify which to search via `vector_column_name`.

```python
results = (
    table.search(query_vec, vector_column_name="image_vector")
         .limit(5)
         .to_pandas()
)
```

### Data Type Considerations

| Type | Trade-off |
|------|-----------|
| `float32` | Default; good accuracy/size balance. |
| `float16` | Half the storage; minor accuracy loss; check index support. |
| `int8` (quantized) | Smallest; requires you to quantize consistently. |

Keep the **same dtype** for stored and query vectors.

### Verifying Vector Dimensions

```python
import numpy as np
vec = model.encode("test")
print(vec.shape)   # must equal the declared schema dimension
assert vec.shape[0] == 768
```

### Best Practices

- Store a **stable id / primary key** so you can upsert re-embedded rows later.
- Persist the **model name and version** as a table-level note or column for reproducibility.
- Normalize vectors if you will use cosine distance.
- Bulk-load first, then **build the vector index** for best performance.

### Key Takeaways

- BYOV means you compute embeddings externally and store them in a **fixed-size float32 vector column**.
- Without an attached embedding function, you must **embed the query with the same model**.
- Tables can hold **multiple vector columns**; pick one with `vector_column_name`.
- Distributed engines (Daft, Spark, Ray) can compute and write Lance at scale.

### References

- Tables guide: https://docs.lancedb.com/
- Daft + Lance: https://docs.daft.ai/en/stable/connectors/lance/
