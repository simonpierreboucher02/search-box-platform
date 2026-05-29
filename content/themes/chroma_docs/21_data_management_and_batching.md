# Chroma
## 21. Data Management And Batching

Ingesting and maintaining large datasets efficiently requires careful **batching** and disciplined **data management**. This topic covers batch limits, chunking strategies, idempotency, and bulk operations.

### Why Batching Matters

Each `add`/`upsert`/`update` round-trip has overhead (network, embedding, index updates). Sending records in **batches** amortizes that overhead and is far faster than one-at-a-time inserts. But there is an upper bound per call.

### The max_batch_size Limit

The maximum number of records per write call is derived from the underlying **SQLite** statement/parameter limits and exposed on the client:

```python
import chromadb
client = chromadb.PersistentClient(path="./chroma_data")
print(client.get_max_batch_size())   # commonly 5461
```

Exceeding it raises an error like *"Cannot submit more than 5,461 embeddings at once."* Note this limit also applies to operations such as `delete` by id.

### A Robust Batched Add Helper

```python
def add_in_batches(collection, ids, documents, metadatas=None,
                   embeddings=None, batch_size=5000):
    n = len(ids)
    for i in range(0, n, batch_size):
        kwargs = {
            "ids": ids[i:i+batch_size],
            "documents": documents[i:i+batch_size],
        }
        if metadatas is not None:
            kwargs["metadatas"] = metadatas[i:i+batch_size]
        if embeddings is not None:
            kwargs["embeddings"] = embeddings[i:i+batch_size]
        collection.add(**kwargs)
        print(f"added {min(i+batch_size, n)}/{n}")
```

Choose a `batch_size` safely under `max_batch_size` (e.g., 5000 if the limit is 5461).

### Using the Built-in Batch Utility

Chroma ships helpers to split oversized payloads automatically. The general pattern is to compute batch boundaries from the client's limit:

```python
from chromadb.utils.batch_utils import create_batches

for batch in create_batches(
    api=client,
    ids=ids,
    documents=documents,
    metadatas=metadatas,
):
    collection.add(*batch)
```

(If this utility is unavailable in your version, the manual helper above is equivalent.)

### Idempotent Re-Ingestion

When pipelines re-run, avoid duplicates by using **stable IDs** and **`upsert`**:

```python
import hashlib

def doc_id(source_uri: str, chunk_index: int) -> str:
    raw = f"{source_uri}#{chunk_index}"
    return hashlib.sha256(raw.encode()).hexdigest()[:24]

collection.upsert(
    ids=[doc_id(uri, i) for i, _ in enumerate(chunks)],
    documents=chunks,
    metadatas=[{"source": uri, "chunk": i} for i, _ in enumerate(chunks)],
)
```

Re-processing the same source overwrites the same IDs rather than creating duplicates.

### Bulk Export / Migration

To copy all data out (e.g., for backup or migration), page through with `get`:

```python
def export_all(collection, page=2000):
    offset = 0
    out = {"ids": [], "documents": [], "metadatas": [], "embeddings": []}
    while True:
        rows = collection.get(
            limit=page, offset=offset,
            include=["documents", "metadatas", "embeddings"],
        )
        if not rows["ids"]:
            break
        for k in out:
            out[k].extend(rows.get(k) or [])
        offset += page
    return out
```

Re-import into another collection by feeding these lists back through `add_in_batches` (reusing `embeddings` avoids re-embedding).

### Concurrency and Throughput

- For high write throughput, use the **client/server** mode and parallelize batches across worker processes/threads, keeping each batch within `max_batch_size`.
- Avoid hammering a single `PersistentClient` from many processes (SQLite locking) — funnel through one server.

### Document Chunking (Upstream Concern)

Although chunking happens before Chroma, it shapes data quality:

- Chunk by semantic boundaries (paragraphs, headings) rather than arbitrary character counts when possible.
- Keep chunks small enough to be specific but large enough to be self-contained (commonly a few hundred tokens with slight overlap).
- Store rich metadata per chunk (source, page, section) to enable precise filtering later.

### Maintenance

- After large deletes or upgrades, run `chroma utils vacuum --path ...` to reclaim space.
- Periodically verify counts: `collection.count()`.

### Key Takeaways

- Respect **`get_max_batch_size()`** (often ~5461) for `add`/`upsert`/`update`/`delete`.
- Batch writes with a helper or `create_batches`; pick a size safely below the limit.
- Use **stable IDs + `upsert`** for idempotent re-ingestion.
- Export/migrate by **paginating `get`** and reusing stored embeddings on re-import.
- Drive concurrent writes through a server; vacuum after bulk changes.
