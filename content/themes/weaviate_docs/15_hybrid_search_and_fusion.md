# Weaviate
## 15. Hybrid Search and Fusion

**Hybrid search** combines **vector (semantic)** search and **keyword (BM25)** search into a single ranked result list. It captures both conceptual similarity and exact term matches, typically outperforming either method alone — making it the default recommendation for production retrieval and RAG.

### How Hybrid Search Works

1. Weaviate runs a **vector search** and a **BM25 search** in parallel.
2. The two result sets are **fused** using a fusion algorithm.
3. The **alpha** parameter controls the relative weight of each side.

### The Alpha Parameter

`alpha` ranges from 0 to 1:

- `alpha = 0` → **pure BM25** (keyword only).
- `alpha = 1` → **pure vector** search.
- `alpha = 0.5` → equal weight.
- **Default = 0.75** (vector-leaning).

```python
import weaviate
from weaviate.classes.query import MetadataQuery

client = weaviate.connect_to_local()
docs = client.collections.use("Doc")

res = docs.query.hybrid(
    query="best vector database for RAG",
    alpha=0.5,
    limit=5,
    return_metadata=MetadataQuery(score=True, explain_score=True),
)
for o in res.objects:
    print(o.properties["title"], o.metadata.score)
    print("   ", o.metadata.explain_score)

client.close()
```

### Fusion Algorithms

Weaviate supports two fusion methods:

| Method | How it works | When to use |
|--------|--------------|-------------|
| `RELATIVE_SCORE` (default) | Normalizes each list's scores to 0–1, then weights and sums. | Most cases; preserves score magnitude differences. |
| `RANKED` | Uses reciprocal-rank fusion (RRF) based on position only. | When raw scores are unreliable/incomparable. |

```python
from weaviate.classes.query import HybridFusion

res = docs.query.hybrid(
    query="vector database",
    alpha=0.6,
    fusion_type=HybridFusion.RELATIVE_SCORE,   # or RANKED
    limit=10,
)
```

### Controlling the Vector and Keyword Sides

```python
res = docs.query.hybrid(
    query="machine learning frameworks",
    query_properties=["title^2", "body"],   # BM25 field weighting
    alpha=0.7,
    max_vector_distance=0.4,                 # cap the vector side
    limit=10,
)
```

### Providing a Custom Query Vector

With BYO vectors you supply the vector side explicitly while still giving the keyword string:

```python
res = docs.query.hybrid(
    query="vector database",      # BM25 keyword text
    vector=my_query_vector,       # precomputed vector side
    alpha=0.5,
    limit=5,
)
```

You can also pass a `near_text`/`near_vector` sub-search for the vector side, or set `target_vector` to use a specific named vector.

### Hybrid + Filters + Grouping

```python
from weaviate.classes.query import Filter

res = docs.query.hybrid(
    query="climate technology",
    alpha=0.5,
    filters=Filter.by_property("year").greater_or_equal(2022),
    limit=10,
)
```

### GraphQL Equivalent

```graphql
{
  Get {
    Doc(
      hybrid: {
        query: "best vector database for RAG"
        alpha: 0.5
        fusionType: relativeScoreFusion
        properties: ["title^2", "body"]
      }
      limit: 5
    ) {
      title
      _additional { score explainScore }
    }
  }
}
```

### Understanding explain_score

Setting `explain_score=True` returns a breakdown showing how much each result owes to the vector vs. keyword side and how fusion combined them — invaluable for tuning `alpha`.

### Tuning Strategy

1. Start with `alpha = 0.5` and `RELATIVE_SCORE` fusion.
2. If exact terms matter more (codes, names), lower `alpha`.
3. If conceptual matching matters more, raise `alpha`.
4. Use `explain_score` to diagnose, and evaluate on a labeled query set.
5. Add a **reranker** (topic 18) on top for the final ordering.

### Key Takeaways

- Hybrid search fuses vector and BM25 results into one ranking.
- `alpha` weights the two sides (0 = keyword, 1 = vector, default 0.75).
- `RELATIVE_SCORE` (default) and `RANKED` (RRF) are the fusion options.
- Use `explain_score` to tune; combine with filters, named vectors, and rerankers.

### References

- Hybrid search: https://docs.weaviate.io/weaviate/search/hybrid
- Search operators: https://docs.weaviate.io/weaviate/api/graphql/search-operators
