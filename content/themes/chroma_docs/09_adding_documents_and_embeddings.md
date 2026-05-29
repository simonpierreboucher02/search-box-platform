# Chroma
## 9. Adding Documents And Embeddings

Once you have a collection, you populate it with records using **`add`**. Each record has an **id**, and optionally a **document**, an **embedding**, and **metadata**. This topic covers everything about writing data into Chroma.

### The Anatomy of a Record

| Field | Required | Description |
|-------|----------|-------------|
| `ids` | Yes | Unique string identifier per record |
| `documents` | Optional | The source text; embedded automatically by the collection's embedding function |
| `embeddings` | Optional | Precomputed vectors (use these to bring your own embeddings) |
| `metadatas` | Optional | Flat dict of scalar values per record, used for filtering |

You must provide either `documents` (so Chroma can embed them) or `embeddings` (your own vectors).

### Basic Add — Let Chroma Embed

```python
collection.add(
    ids=["doc1", "doc2", "doc3"],
    documents=[
        "Chroma stores embeddings.",
        "Embeddings represent meaning numerically.",
        "RAG retrieves relevant context for an LLM.",
    ],
)
```

Chroma calls the collection's **embedding function** on each document and stores the resulting vectors automatically.

### Add With Metadata

```python
collection.add(
    ids=["a1", "a2"],
    documents=["Quarterly earnings rose 12%.", "New product launch in Q3."],
    metadatas=[
        {"source": "report", "year": 2026, "public": True},
        {"source": "press",  "year": 2026, "public": False},
    ],
)
```

Metadata values must be **scalars**: `str`, `int`, `float`, or `bool`. (Recent versions also support list-valued metadata for `$contains`/`$not_contains` filtering.) Nested objects are not allowed.

### Add With Your Own Embeddings

```python
collection.add(
    ids=["v1", "v2"],
    embeddings=[
        [0.12, 0.84, -0.33, ...],   # length must match the collection dimension
        [0.01, -0.77, 0.45, ...],
    ],
    documents=["original text 1", "original text 2"],
    metadatas=[{"lang": "en"}, {"lang": "fr"}],
)
```

When you pass `embeddings` directly, Chroma stores them as-is and does **not** call the embedding function. All vectors in a collection must share the same dimensionality.

### IDs Must Be Unique

IDs are the primary key. Adding a record with an existing ID does not overwrite it cleanly via `add` — Chroma may warn and skip the duplicate. To overwrite, use **`upsert`** (topic 14).

```python
collection.add(ids=["dup"], documents=["first"])
collection.add(ids=["dup"], documents=["second"])  # duplicate id -> warning, not replaced
```

### Batch Sizes and Limits

There is a maximum number of records per call, derived from SQLite parameter limits and exposed as the client's `max_batch_size` (often 5461). For large ingests, chunk your data:

```python
def add_in_batches(collection, ids, documents, metadatas, batch_size=5000):
    for i in range(0, len(ids), batch_size):
        collection.add(
            ids=ids[i:i+batch_size],
            documents=documents[i:i+batch_size],
            metadatas=metadatas[i:i+batch_size],
        )
```

See topic 21 for a deeper treatment of batching.

### JavaScript Example

```javascript
import { ChromaClient } from "chromadb";

const client = new ChromaClient();
const collection = await client.getOrCreateCollection({ name: "docs" });

await collection.add({
  ids: ["1", "2"],
  documents: ["hello world", "vector databases are useful"],
  metadatas: [{ lang: "en" }, { lang: "en" }],
});
```

### Verifying What Was Added

```python
print(collection.count())          # total records
print(collection.peek(limit=3))    # sample records with ids/documents/metadata
```

### Common Pitfalls

- **Mismatched list lengths** — `ids`, `documents`, `metadatas`, and `embeddings` must all be the same length.
- **Wrong embedding dimension** — supplied embeddings must match the collection's established dimension.
- **Non-scalar metadata** — nested dicts/objects are rejected; flatten them.
- **Forgetting an embedding source** — provide either `documents` or `embeddings`.

### Key Takeaways

- Use **`add`** with `ids` plus `documents` (auto-embedded) and/or `embeddings` (bring-your-own).
- `metadatas` must be flat scalar dictionaries; all parallel lists must have equal length.
- IDs are unique keys; use **`upsert`** to overwrite.
- Respect `max_batch_size` and chunk large ingests.
- Verify with `count()` and `peek()`.
