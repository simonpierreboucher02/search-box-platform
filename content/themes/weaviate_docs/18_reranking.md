# Weaviate
## 18. Reranking

**Reranking** is a second-stage refinement applied after an initial retrieval. A specialized **cross-encoder** model scores each candidate against the query directly, producing a more accurate final ordering than the first-stage vector or hybrid scores. Reranking dramatically improves precision at the top of the result list — exactly what matters for RAG and user-facing search.

### Why Rerank?

- First-stage retrieval (HNSW/BM25) optimizes for **recall and speed** over a huge corpus.
- A **cross-encoder reranker** jointly encodes query + candidate, capturing fine-grained relevance that bi-encoder embeddings miss.
- The pattern: **retrieve many (e.g., 100) cheaply, rerank the top, return the best few.**

```
Query ─▶ Retrieve top 100 (fast ANN/BM25) ─▶ Rerank with cross-encoder ─▶ Top 5
```

### Reranker Modules

| Module | Provider |
|--------|----------|
| `reranker-cohere` | Cohere Rerank (e.g., `rerank-v3.5`) |
| `reranker-voyageai` | Voyage AI rerankers |
| `reranker-transformers` | local cross-encoder container |
| `reranker-jinaai` | Jina AI |
| `reranker-nvidia` | NVIDIA NIM |

### Configuring a Reranker

Set it on the collection (you can configure both a generative and a reranker module).

```python
import weaviate
from weaviate.classes.config import Configure

client = weaviate.connect_to_local(
    headers={"X-Cohere-Api-Key": "..."}
)

client.collections.create(
    "Article",
    vector_config=Configure.Vectors.text2vec_openai(),
    reranker_config=Configure.Reranker.cohere(model="rerank-v3.5"),
)
client.close()
```

### Using a Reranker in Queries

Add a `rerank` argument to any search. Weaviate retrieves first, then reorders by the reranker's score.

```python
from weaviate.classes.query import Rerank, MetadataQuery

articles = client.collections.use("Article")

res = articles.query.near_text(
    query="impact of AI on healthcare",
    limit=100,                       # retrieve a broad candidate set
    rerank=Rerank(
        prop="body",                 # property whose text is scored
        query="impact of AI on healthcare",
    ),
    return_metadata=MetadataQuery(score=True),
)
# Results are now ordered by rerank score
for o in res.objects[:5]:
    print(o.metadata.score, o.properties["title"])
```

### Reranking Hybrid Results

Reranking is especially powerful on top of hybrid search:

```python
res = articles.query.hybrid(
    query="renewable energy storage",
    alpha=0.5,
    limit=50,
    rerank=Rerank(prop="body", query="renewable energy storage"),
)
```

### Rerank Then Generate (Full RAG Pipeline)

The strongest RAG pipeline combines hybrid retrieval, reranking, and generation:

```python
res = articles.generate.hybrid(
    query="best practices for vector search",
    alpha=0.5,
    limit=50,
    rerank=Rerank(prop="body", query="best practices for vector search"),
    grouped_task="Summarize best practices, citing article titles.",
)
print(res.generated)
```

### GraphQL Equivalent

```graphql
{
  Get {
    Article(nearText: { concepts: ["AI in healthcare"] }, limit: 50) {
      title
      _additional {
        rerank(property: "body", query: "AI in healthcare") { score }
      }
    }
  }
}
```

### Performance and Cost Trade-offs

- Reranking adds **latency** and (for API rerankers) **cost** proportional to the number of candidates.
- Choose a candidate count (`limit`) that balances quality and speed — often 50–100.
- Local `reranker-transformers` avoids per-call API cost but needs a GPU/container for speed.
- Reranking improves **precision**, not recall — ensure the first stage already surfaces the right candidates.

### Key Takeaways

- Rerankers are cross-encoders that refine the order of retrieved results.
- Pattern: retrieve a broad set, rerank, return the top few.
- Configure with `reranker_config`; use the `rerank=` argument per query.
- Combine retrieval + rerank + generate for the strongest RAG pipeline.

### References

- Reranking: https://docs.weaviate.io/weaviate/search/rerank
- Reranker models: https://docs.weaviate.io/weaviate/manage-collections/generative-reranker-models
