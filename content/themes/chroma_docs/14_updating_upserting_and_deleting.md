# Chroma
## 14. Updating Upserting And Deleting

Data changes over time. Chroma provides **`update`**, **`upsert`**, and **`delete`** to mutate existing records. This topic explains each operation, when to use it, and how embeddings are recomputed.

### update — Modify Existing Records

`update` changes fields of records that **already exist**, identified by `ids`. If an id does not exist, that update is ignored (a warning may be emitted).

```python
collection.update(
    ids=["doc1"],
    documents=["The revised document text."],     # re-embedded automatically
    metadatas=[{"status": "reviewed", "year": 2026}],
)
```

You can update any subset of fields:

```python
# Update only metadata, leave document/embedding unchanged
collection.update(
    ids=["doc1", "doc2"],
    metadatas=[{"flag": True}, {"flag": False}],
)
```

If you supply a new `document`, Chroma **re-embeds** it via the collection's embedding function and replaces the stored vector. You may also pass `embeddings` directly to set vectors explicitly.

### upsert — Update or Insert

`upsert` updates records that exist and inserts those that do not. It is the most convenient method for idempotent ingestion pipelines where you may re-process the same items.

```python
collection.upsert(
    ids=["doc1", "doc99"],
    documents=[
        "Updated text for an existing record.",   # doc1 exists -> updated
        "Brand new record text.",                 # doc99 missing -> inserted
    ],
    metadatas=[{"v": 2}, {"v": 1}],
)
```

Use `upsert` instead of `add` when re-running ingestion, because `add` warns and skips on duplicate ids while `upsert` cleanly overwrites them.

### delete — Remove Records

`delete` removes records by id, by metadata filter, or by document filter. The embeddings, documents, and metadata for each matched record are all removed.

```python
# Delete by id
collection.delete(ids=["doc1", "doc2"])

# Delete by metadata filter
collection.delete(where={"status": "obsolete"})

# Delete by document content
collection.delete(where_document={"$contains": "deprecated"})

# Combine filters
collection.delete(where={"year": {"$lt": 2024}})
```

If you call `delete` with no arguments, behavior is restrictive by design to avoid accidentally wiping the collection — provide explicit `ids` or filters.

### Re-Embedding Behavior Summary

| Operation | Provided `documents`? | Result |
|-----------|------------------------|--------|
| `update` | Yes | Document and its embedding replaced |
| `update` | No (metadata only) | Embedding unchanged |
| `upsert` | Yes | Existing re-embedded, new ones embedded |
| `add` | Yes | New embedded; duplicate ids skipped |

### Idempotent Ingestion Pattern

A robust pipeline computes a stable id (e.g., a hash of the source) and upserts:

```python
import hashlib

def stable_id(text: str) -> str:
    return hashlib.sha256(text.encode()).hexdigest()[:16]

docs = ["alpha", "beta", "gamma"]
collection.upsert(
    ids=[stable_id(d) for d in docs],
    documents=docs,
)
# Re-running this is safe: unchanged docs map to the same ids and are overwritten.
```

### Batching Mutations

Like `add`, the mutation methods are subject to `max_batch_size`. Chunk large updates/deletes:

```python
ids_to_delete = [...]   # potentially many
for i in range(0, len(ids_to_delete), 5000):
    collection.delete(ids=ids_to_delete[i:i+5000])
```

### JavaScript Examples

```javascript
await collection.upsert({
  ids: ["1", "2"],
  documents: ["updated one", "new two"],
});

await collection.delete({ ids: ["1"] });
await collection.delete({ where: { status: "obsolete" } });
```

### Common Pitfalls

- **`add` on existing ids** does not overwrite — use `upsert`.
- **`update` on missing ids** is a no-op (warns) — use `upsert` if the record may not exist.
- **`delete` with no filter** is intentionally guarded; be explicit.
- Updating a document **re-embeds** it, which has a cost if using a paid embedding API.

### Key Takeaways

- **`update`** modifies existing records; supplying a new document re-embeds it.
- **`upsert`** updates-or-inserts and is the go-to for idempotent ingestion.
- **`delete`** removes records by `ids`, `where`, or `where_document`.
- Prefer **stable ids + upsert** for repeatable pipelines, and batch large mutations.
