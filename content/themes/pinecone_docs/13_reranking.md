# Pinecone
## 13. Reranking

**Reranking** is a second-stage refinement that reorders an initial set of candidates using a more powerful **cross-encoder** model. The result: substantially better top-of-list relevance for RAG and search, with modest extra latency and cost. Pinecone offers reranking both as an **integrated** step and as a **standalone Inference API**.

### Why Rerank: Two-Stage Retrieval

Vector search is fast but uses a **bi-encoder** (query and document embedded independently), which can miss fine-grained relevance. A **reranker** is a cross-encoder that reads the query and each candidate *together*, producing a precise relevance score. The pattern:

```
Stage 1 (recall):   vector search -> top_k = 50 candidates  (fast, broad)
Stage 2 (precision): reranker -> reorder, keep top_n = 5     (accurate, narrow)
```

Retrieve broadly in stage 1, then let the reranker surface the best few.

### Reranking Models

| Model | Notes |
|-------|-------|
| `pinecone-rerank-v0` | Pinecone's reranker; strong BEIR performance |
| `cohere-rerank-3.5` | Cohere's leading reranker; enterprise search |
| `bge-reranker-v2-m3` | Open-source multilingual reranker |

### Standalone Rerank API

```python
from pinecone import Pinecone

pc = Pinecone()

query = "How does Pinecone serverless scale?"
documents = [
    {"id": "1", "text": "Serverless separates storage from compute."},
    {"id": "2", "text": "Cosine is a similarity metric."},
    {"id": "3", "text": "Slabs are immutable files in object storage."},
]

result = pc.inference.rerank(
    model="pinecone-rerank-v0",
    query=query,
    documents=documents,
    rank_fields=["text"],
    top_n=2,
    return_documents=True,
)

for r in result["data"]:
    print(r["index"], round(r["score"], 4), r["document"]["text"])
```

### End-to-End: Retrieve Then Rerank

```python
# Stage 1: broad vector retrieval
hits = index.query(
    namespace="kb",
    vector=query_vec,
    top_k=50,
    include_metadata=True,
)
docs = [{"id": m["id"], "text": m["metadata"]["chunk_text"]} for m in hits["matches"]]

# Stage 2: rerank to the best 5
reranked = pc.inference.rerank(
    model="pinecone-rerank-v0",
    query=user_question,
    documents=docs,
    rank_fields=["text"],
    top_n=5,
    return_documents=True,
)
context = [d["document"]["text"] for d in reranked["data"]]
```

### Integrated Reranking in One Call

With an integrated-inference index, you can fold reranking into `search`:

```python
res = index.search(
    namespace="kb",
    query={"inputs": {"text": user_question}, "top_k": 50},
    rerank={
        "model": "pinecone-rerank-v0",
        "rank_fields": ["chunk_text"],
        "top_n": 5,
    },
)
```

### Node / TypeScript

```javascript
const result = await pc.inference.rerank(
  'pinecone-rerank-v0',
  'How does serverless scale?',
  [
    { id: '1', text: 'Serverless separates storage from compute.' },
    { id: '2', text: 'Cosine is a metric.' },
  ],
  { topN: 1, rankFields: ['text'], returnDocuments: true }
);
```

### Tuning

- **Stage-1 `top_k`:** larger improves recall (more chances for the reranker) but costs more read units and rerank tokens. 25–100 is typical.
- **`top_n`:** the final count after reranking — usually 3–10 for RAG context.
- **`rank_fields`:** the document field(s) the reranker scores; keep them concise.
- **Latency budget:** reranking adds an inference call; for strict latency, cap stage-1 `top_k`.

### When to Skip Reranking

If first-stage vector relevance is already excellent (well-tuned embeddings, clean data, narrow domain), reranking may add little. Measure with an evaluation set before committing the extra cost.

### Key Takeaways

- Reranking is a precise second stage that reorders broad first-stage candidates.
- Cross-encoder rerankers read query + document together for finer relevance.
- Use `pc.inference.rerank` standalone, or fold it into `search` with integrated inference.
- Tune stage-1 `top_k` (recall) and `top_n` (final size) against latency/cost.
- Evaluate to confirm reranking actually improves your metrics.

### References

- Rerank: https://docs.pinecone.io/guides/search/rerank-results
- Rerankers and two-stage retrieval: https://www.pinecone.io/learn/series/rag/rerankers/
