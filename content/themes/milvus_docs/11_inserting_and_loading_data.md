# Milvus
## 11. Inserting and Loading Data

Getting data into Milvus and ready to search involves three distinct steps: **insert** (write), **flush** (persist), and **load** (bring into memory). Understanding the lifecycle prevents the most common "why is my search empty?" surprises.

### Inserting Entities

Insert data as a list of dictionaries (one per entity). Keys must match the schema (plus any dynamic keys).

```python
from pymilvus import MilvusClient

client = MilvusClient("http://localhost:19530")

data = [
    {"id": 1, "vector": [0.1] * 768, "title": "Intro to RAG", "views": 120},
    {"id": 2, "vector": [0.2] * 768, "title": "Vector Search", "views": 340},
]
res = client.insert(collection_name="articles", data=data)
print(res["insert_count"])      # 2
```

### Upsert (Insert or Overwrite)

`upsert` replaces existing entities with the same primary key (auto_id must be off):

```python
client.upsert(
    collection_name="articles",
    data=[{"id": 1, "vector": [0.15] * 768, "title": "Intro to RAG v2", "views": 150}],
)
```

### Deleting Entities

```python
# By primary key
client.delete(collection_name="articles", ids=[1, 2])

# By boolean filter expression
client.delete(collection_name="articles", filter="views < 10")
```

### The Data Lifecycle: Growing vs Sealed Segments

```text
insert → growing segment (in-memory, mutable)
       → (reaches size threshold or flush) → sealed segment (immutable, in object storage)
       → index node builds index on sealed segment
       → query node loads sealed segment for search
```

- **Growing segments** hold freshly inserted data and are searchable as soon as the collection is loaded (subject to consistency level).
- **Sealed segments** are immutable, persisted, and indexable.

### Flushing

`flush` forces buffered growing data to be sealed and persisted to object storage. Milvus flushes automatically, so explicit flushes are rarely needed and should be used sparingly (frequent manual flushing creates many small segments).

```python
client.flush(collection_name="articles")   # use only when you must guarantee persistence now
```

### Loading: The Step People Forget

A collection must be **loaded** into query-node memory before it can be searched. Creating and inserting is not enough.

```python
client.load_collection(collection_name="articles")
print(client.get_load_state(collection_name="articles"))   # {'state': <LoadState: Loaded>}

# Free memory when not searching
client.release_collection(collection_name="articles")
```

You can also load specific partitions (see topic 10) to reduce memory footprint.

### Bulk Import for Large Datasets

For millions of vectors, row-by-row `insert` is inefficient. Use **bulk import** from files staged in object storage (Parquet/JSON), which lets Milvus ingest in parallel:

```python
from pymilvus.bulk_writer import bulk_import

# Files already uploaded to the configured object storage (e.g., S3)
job = bulk_import(
    url="http://localhost:19530",
    collection_name="articles",
    files=[["data/part-0.parquet"], ["data/part-1.parquet"]],
)
print(job)   # returns a job id you can poll
```

### Best Practices

| Goal | Practice |
|------|----------|
| High write throughput | Batch inserts (1k–10k rows per call), avoid manual flush |
| Avoid tiny segments | Let Milvus auto-flush; don't flush per insert |
| Massive initial load | Use bulk import from Parquet in object storage |
| Searchable data | Always `load_collection` (or partitions) before searching |
| Memory control | Release collections/partitions you aren't querying |

### Key Takeaways

- Insert as lists of dicts; use `upsert` to overwrite by primary key, `delete` by id or filter.
- Data flows growing → sealed → indexed → loaded; flushing is usually automatic.
- A collection must be **loaded** into memory before search returns results.
- Batch inserts for throughput; use bulk import for large initial loads.
