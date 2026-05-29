# Pinecone
## 12. Integrated Embedding and Inference

**Integrated inference** collapses embedding into Pinecone's data operations. Instead of running a separate embedding service, you create an index bound to a hosted model, upsert raw **text**, and query with **text** — Pinecone generates the vectors automatically. This removes glue code, prevents model/dimension mismatches, and simplifies RAG.

### How It Works

1. Create an index **for a model** with `create_index_for_model`, specifying the hosted embedding model and a **field map** (which record field to embed).
2. Upsert records as text with `upsert_records`; Pinecone embeds the mapped field.
3. Query with text via `search`; Pinecone embeds the query with the same model.

The embedding model and dimension are managed by Pinecone, so they always match between writes and reads.

### Create an Index for a Model

```python
from pinecone import Pinecone

pc = Pinecone()

pc.create_index_for_model(
    name="articles",
    cloud="aws",
    region="us-east-1",
    embed={
        "model": "llama-text-embed-v2",
        "field_map": {"text": "chunk_text"},  # embed the "chunk_text" field
    },
)
```

Common hosted embedding models:

| Model | Type | Notes |
|-------|------|-------|
| `llama-text-embed-v2` | dense | NVIDIA/Llama-based, multilingual, dims 384–2048 |
| `multilingual-e5-large` | dense | balanced quality/latency, dim 1024 |
| `pinecone-sparse-english-v0` | sparse | learned sparse for keyword/hybrid |

### Upsert Text Records

```python
index = pc.Index("articles")

index.upsert_records(
    namespace="kb",
    records=[
        {"_id": "a1", "chunk_text": "Pinecone is a managed vector database.", "source": "docs"},
        {"_id": "a2", "chunk_text": "Serverless decouples storage and compute.", "source": "blog"},
    ],
)
```

Notes:
- `_id` is the record ID; the mapped field (`chunk_text`) is embedded.
- Other fields (e.g. `source`) become filterable metadata.

### Search with Text

```python
res = index.search(
    namespace="kb",
    query={
        "inputs": {"text": "what is pinecone serverless?"},
        "top_k": 5,
    },
)
for hit in res["result"]["hits"]:
    print(hit["_id"], hit["_score"], hit["fields"]["chunk_text"])
```

With a metadata filter and integrated reranking in one call:

```python
res = index.search(
    namespace="kb",
    query={
        "inputs": {"text": "storage and compute separation"},
        "top_k": 20,
        "filter": {"source": {"$eq": "blog"}},
    },
    rerank={
        "model": "pinecone-rerank-v0",
        "rank_fields": ["chunk_text"],
        "top_n": 5,
    },
)
```

### Node / TypeScript

```javascript
await pc.createIndexForModel({
  name: 'articles',
  cloud: 'aws',
  region: 'us-east-1',
  embed: { model: 'llama-text-embed-v2', fieldMap: { text: 'chunk_text' } },
});

const ns = pc.index('articles').namespace('kb');
await ns.upsertRecords([
  { _id: 'a1', chunk_text: 'Pinecone is a managed vector database.', source: 'docs' },
]);

const res = await ns.searchRecords({
  query: { inputs: { text: 'what is pinecone?' }, topK: 5 },
});
```

### Standalone Inference (Embed Without Storing)

You can also call the embedding model directly without an integrated index:

```python
emb = pc.inference.embed(
    model="llama-text-embed-v2",
    inputs=["first passage", "second passage"],
    parameters={"input_type": "passage", "truncate": "END"},
)
vectors = [e["values"] for e in emb["data"]]
```

Use `input_type="query"` for queries and `"passage"` for documents — many models embed them slightly differently for better retrieval.

### Benefits and Trade-offs

**Benefits:** no separate embedding pipeline, guaranteed model/dimension consistency, fewer moving parts, original text returned in `fields`.

**Trade-offs:** you depend on Pinecone's hosted model catalog; embedding tokens are billed via inference usage; advanced/custom models still require self-managed embedding + standard upsert.

### Key Takeaways

- Integrated inference lets you upsert and query with raw text; Pinecone embeds it.
- Use `create_index_for_model` with a `field_map`, then `upsert_records` and `search`.
- The same model is used for writes and queries, eliminating dimension mismatches.
- `search` can also apply filters and reranking in a single call.
- Use standalone `pc.inference.embed` when you want vectors without auto-storage.

### References

- Integrated inference: https://www.pinecone.io/blog/integrated-inference/
- Create for model: https://docs.pinecone.io/guides/index-data/create-an-index#integrated-embedding
