# Pinecone
## 21. Pinecone Inference: Embed and Rerank Models

**Pinecone Inference** is a managed API for running **embedding** and **reranking** models hosted by Pinecone. You can use these models in two ways: **integrated** (folded into index operations) or **standalone** (call the model directly to get vectors or scores). This removes the need to operate your own embedding/reranking infrastructure.

### The Inference Surface

```python
from pinecone import Pinecone
pc = Pinecone()

pc.inference.embed(...)         # text -> vectors
pc.inference.rerank(...)        # query + docs -> reordered scores
pc.inference.list_models(...)   # discover available models
```

### List Available Models

```python
models = pc.inference.list_models()
for m in models:
    print(m.model, m.type, m.vector_type if hasattr(m, "vector_type") else "")

# Filter by capability
embed_models = pc.inference.list_models(type="embed")
rerank_models = pc.inference.list_models(type="rerank")
```

### Embedding Models

| Model | Type | Dimensions | Notes |
|-------|------|-----------|-------|
| `llama-text-embed-v2` | dense | 384/512/768/1024/2048 | NVIDIA/Llama-based, multilingual, up to ~2048 tokens |
| `multilingual-e5-large` | dense | 1024 | balanced quality/latency, robust on messy data |
| `pinecone-sparse-english-v0` | sparse | n/a | learned sparse for keyword/hybrid (DeepImpact-style) |

```python
emb = pc.inference.embed(
    model="llama-text-embed-v2",
    inputs=["Pinecone is a vector database.", "Serverless decouples storage and compute."],
    parameters={"input_type": "passage", "truncate": "END"},
)
vectors = [d["values"] for d in emb["data"]]
print(len(vectors[0]))   # the model's dimension
```

Use `input_type="query"` for search queries and `"passage"` for documents — asymmetric models retrieve better this way.

### Reranking Models

| Model | Notes |
|-------|-------|
| `pinecone-rerank-v0` | Pinecone reranker; strong BEIR results |
| `cohere-rerank-3.5` | Cohere's enterprise reranker |
| `bge-reranker-v2-m3` | open-source multilingual reranker |

```python
result = pc.inference.rerank(
    model="pinecone-rerank-v0",
    query="how does serverless scale?",
    documents=[
        {"id": "1", "text": "Storage and compute are decoupled."},
        {"id": "2", "text": "Cosine measures similarity."},
    ],
    rank_fields=["text"],
    top_n=1,
    return_documents=True,
)
for r in result["data"]:
    print(r["index"], r["score"], r["document"]["text"])
```

### Sparse Embeddings for Hybrid

```python
sparse = pc.inference.embed(
    model="pinecone-sparse-english-v0",
    inputs=["wireless noise cancelling headphones"],
    parameters={"input_type": "passage"},
)
# returns sparse_values: {indices: [...], values: [...]}
```

### Node / TypeScript

```javascript
const emb = await pc.inference.embed(
  'llama-text-embed-v2',
  ['Pinecone is a vector database.'],
  { inputType: 'passage', truncate: 'END' }
);

const rr = await pc.inference.rerank(
  'pinecone-rerank-v0',
  'how does serverless scale?',
  [{ id: '1', text: 'Storage and compute are decoupled.' }],
  { topN: 1, rankFields: ['text'], returnDocuments: true }
);
```

### Integrated vs Standalone

- **Integrated:** `create_index_for_model` + `upsert_records` + `search` (and inline `rerank`) keep embedding/reranking inside Pinecone operations — least code, guaranteed consistency.
- **Standalone:** `pc.inference.embed` / `pc.inference.rerank` give you raw outputs to use anywhere (custom stores, separate dense/sparse indexes, multi-source pipelines).

### Cost and Limits

Inference is billed by **tokens processed** (embedding) and by reranked **documents/queries** (reranking). Rate limits apply per model and plan. To control cost:

- Cache embeddings of stable content; do not re-embed unchanged text.
- Keep rerank stage-1 `top_k` reasonable (more candidates = more rerank tokens).
- Choose smaller embedding dimensions (e.g. Matryoshka truncation) when quality allows.

### Key Takeaways

- Pinecone Inference hosts embedding and reranking models behind a single API.
- Discover models with `list_models`; embed with `pc.inference.embed`; rerank with `pc.inference.rerank`.
- Use `input_type` query/passage for asymmetric embedding models.
- `pinecone-sparse-english-v0` produces sparse vectors for hybrid search.
- Inference is token/document-metered; cache embeddings and cap candidates to manage cost.

### References

- Understanding Inference: https://docs.pinecone.io/guides/inference/understanding-inference
- List models: https://docs.pinecone.io/reference/api/2025-10/inference/list_models
