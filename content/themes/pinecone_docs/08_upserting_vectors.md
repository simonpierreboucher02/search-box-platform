# Pinecone
## 8. Upserting Vectors

**Upsert** is the write operation that inserts new records or overwrites existing ones (by ID) in a namespace. This chapter covers record shape, batching, parallelism, sparse and metadata fields, and throughput best practices.

### The Upsert Operation

`upsert` is **idempotent by ID**: if a record with the same ID already exists in the namespace, it is fully replaced. There is no separate "insert" vs "update" call for full records.

```python
index = pc.Index("products")

index.upsert(
    namespace="catalog",
    vectors=[
        {"id": "p-1", "values": [0.10, 0.22, "..."], "metadata": {"price": 19.99, "in_stock": True}},
        {"id": "p-2", "values": [0.31, 0.05, "..."], "metadata": {"price": 49.00, "in_stock": False}},
    ],
)
```

Tuple form (id, values, metadata) is also accepted:

```python
index.upsert(
    namespace="catalog",
    vectors=[
        ("p-1", [0.10, 0.22], {"price": 19.99}),
        ("p-2", [0.31, 0.05], {"price": 49.00}),
    ],
)
```

### Node / TypeScript

```javascript
const ns = pc.index('products').namespace('catalog');
await ns.upsert([
  { id: 'p-1', values: [0.10, 0.22], metadata: { price: 19.99, in_stock: true } },
  { id: 'p-2', values: [0.31, 0.05], metadata: { price: 49.00, in_stock: false } },
]);
```

### Batching

Upsert in **batches** rather than one record at a time. A batch should respect the per-request size limit (roughly 2 MB / commonly up to ~1000 vectors per call, fewer if vectors or metadata are large).

```python
def chunks(iterable, size=200):
    it = iter(iterable)
    while batch := list(itertools.islice(it, size)):
        yield batch

import itertools
for batch in chunks(all_records, size=200):
    index.upsert(namespace="catalog", vectors=batch)
```

### Parallel / Async Upserts

For large ingestion, send batches concurrently. The Python SDK supports async upserts; the gRPC client gives the highest throughput.

```python
# Async upsert with the standard client
async_results = [
    index.upsert(namespace="catalog", vectors=batch, async_req=True)
    for batch in chunks(all_records, size=200)
]
# Wait for all
[res.result() for res in async_results]
```

```python
# gRPC client for max throughput
from pinecone.grpc import PineconeGRPC
pc = PineconeGRPC(api_key=os.environ["PINECONE_API_KEY"])
index = pc.Index("products")
index.upsert(namespace="catalog", vectors=batch)
```

### Upserting Sparse-Dense Records

For hybrid indexes (`dotproduct` metric), include `sparse_values`:

```python
index.upsert(
    namespace="catalog",
    vectors=[
        {
            "id": "p-1",
            "values": [0.1, 0.2, 0.3, "..."],          # dense
            "sparse_values": {"indices": [10, 45, 16], "values": [0.5, 0.8, 0.2]},
            "metadata": {"brand": "acme"},
        }
    ],
)
```

### Upserting Text with Integrated Embedding

If the index was created for a model (`create_index_for_model`), you can upsert raw text and let Pinecone embed it:

```python
index.upsert_records(
    namespace="catalog",
    records=[
        {"_id": "p-1", "chunk_text": "Ergonomic office chair", "brand": "acme"},
        {"_id": "p-2", "chunk_text": "Standing desk converter", "brand": "acme"},
    ],
)
```

### Metadata Rules

- Metadata is JSON-like: strings, numbers, booleans, and lists of strings.
- Keep metadata **lean** — it is stored alongside vectors and affects storage cost and query memory.
- Only fields you will filter or return need to be in metadata.

### Throughput Best Practices

- Batch (100–500 vectors typical) and parallelize across batches.
- Prefer the **gRPC client** for bulk ingestion.
- For very large initial loads (millions+), use **bulk import** from object storage (covered later).
- Upserts are **eventually consistent**: a record may not appear in queries for a short period after writing.
- Use stable, meaningful IDs so re-upserts overwrite correctly.

### Key Takeaways

- Upsert overwrites records by ID; it is idempotent.
- Batch and parallelize; use gRPC for high throughput.
- Include `sparse_values` for hybrid; use `upsert_records` for integrated embedding.
- Keep metadata lean; only store what you will filter or return.
- Writes are eventually consistent — expect brief indexing latency.

### References

- Upsert data: https://docs.pinecone.io/guides/index-data/upsert-data
- Python client: https://github.com/pinecone-io/pinecone-python-client
