# LanceDB
## 6. Adding and Ingesting Data

Once a table exists, you need to get data into it efficiently. LanceDB supports ingesting from Python objects, Pandas/Polars DataFrames, Arrow tables, generators (for streaming large datasets), and entire files. This topic covers the `add` API, batching, streaming, and ingestion performance.

### The add Method

The primary ingestion method is `table.add(...)`. It accepts the same shapes that `create_table` does.

```python
import lancedb

db = lancedb.connect("./my_lancedb")
table = db.open_table("docs")

# Add a list of dicts
table.add([
    {"id": 3, "text": "third doc", "vector": [0.7, 0.8, 0.9]},
    {"id": 4, "text": "fourth doc", "vector": [0.1, 0.1, 0.1]},
])

print(table.count_rows())
```

Each `add` call appends a new **fragment** and creates a new table **version**.

### Ingesting Pandas and Polars

```python
import pandas as pd
import polars as pl

# From a Pandas DataFrame
df = pd.DataFrame({"id": [5], "text": ["x"], "vector": [[0.2, 0.2, 0.2]]})
table.add(df)

# From a Polars DataFrame
pdf = pl.DataFrame({"id": [6], "text": ["y"], "vector": [[0.3, 0.3, 0.3]]})
table.add(pdf)
```

### Ingesting Arrow Tables and RecordBatches

Because LanceDB is Arrow-native, passing Arrow data is zero-copy and the most efficient path.

```python
import pyarrow as pa

batch = pa.table({
    "id": [7, 8],
    "text": ["p", "q"],
    "vector": [[0.4, 0.4, 0.4], [0.5, 0.5, 0.5]],
})
table.add(batch)
```

### Streaming Large Datasets with Generators

For datasets too large to fit in memory, pass an **iterator of RecordBatches**. LanceDB writes them incrementally without materializing everything at once.

```python
import pyarrow as pa

def batches():
    for i in range(0, 1_000_000, 10_000):
        ids = list(range(i, i + 10_000))
        vectors = [[float(i % 7), 0.1, 0.2] for i in ids]
        yield pa.record_batch(
            [pa.array(ids), pa.array(vectors)],
            names=["id", "vector"],
        )

# Provide a schema when streaming so types are unambiguous
schema = pa.schema([
    pa.field("id", pa.int64()),
    pa.field("vector", pa.list_(pa.float32(), 3)),
])
db.create_table("big", data=batches(), schema=schema)
```

### Batching for Throughput

- Prefer **fewer, larger** `add` calls over many tiny ones. Each call creates a fragment and a version; thousands of one-row writes produce excessive small files and version churn.
- A good batch size is typically **1,000–100,000 rows** depending on row width.
- After many appends, run **compaction** (see Topic 22) to merge small fragments.

### Ingesting with Automatic Embeddings

If you attached an embedding function to the schema (Topic 7), you ingest **raw source data** and LanceDB computes vectors for you.

```python
from lancedb.pydantic import LanceModel, Vector
from lancedb.embeddings import get_registry

func = get_registry().get("sentence-transformers").create(name="all-MiniLM-L6-v2")

class Doc(LanceModel):
    text: str = func.SourceField()
    vector: Vector(func.ndims()) = func.VectorField()

table = db.create_table("auto_embed", schema=Doc)
table.add([{"text": "embeddings computed automatically"}])  # no vector supplied
```

### Idempotent Ingestion with merge_insert

To avoid duplicates on re-ingestion, use `merge_insert` (upsert) keyed on a primary column instead of `add`.

```python
(table.merge_insert("id")
      .when_matched_update_all()
      .when_not_matched_insert_all()
      .execute(new_rows))
```

### Ingestion Performance Tips

| Tip | Why |
|-----|-----|
| Use Arrow batches | Zero-copy, no Python object overhead. |
| Stream with generators | Bounded memory for huge datasets. |
| Batch 1k–100k rows | Avoids small-file explosion. |
| Build indexes after bulk load | Faster than incremental index updates. |
| Compact periodically | Reclaims space and merges fragments. |
| Use the async client | Higher concurrency for I/O-bound ingestion. |

### Verifying Ingestion

```python
print(table.count_rows())
print(table.head(5).to_pandas())   # peek at first rows
```

### Key Takeaways

- Use `table.add(...)` to append dicts, DataFrames, Arrow tables, or **streaming generators**.
- Each write creates a new **fragment and version**; prefer large batches.
- With an attached **embedding function**, ingest raw text/data and vectors are computed automatically.
- Use **`merge_insert`** for idempotent (deduplicating) ingestion.
- **Compact** after heavy append workloads.

### References

- Data ingestion guide: https://lancedb.com/docs/tables/update/
- Merge-insert API: https://docs.lancedb.com/api-reference/data/merge-insert-upsert-data
