# Weaviate
## 11. Distance Metrics

A **distance metric** defines how Weaviate measures similarity between two vectors. The choice must match the **embedding model** that produced your vectors; a mismatch silently degrades search quality. The metric is set per vector index and **cannot be changed** after the collection is populated.

### Supported Metrics

| Metric | Enum (`VectorDistances`) | Range | Best for |
|--------|--------------------------|-------|----------|
| Cosine | `COSINE` | 0 (identical) → 2 | Normalized text embeddings (default) |
| Dot product | `DOT` | unbounded | Models trained with dot-product objective |
| Euclidean (L2-squared) | `L2_SQUARED` | 0 → ∞ | Spatial / image embeddings |
| Manhattan (L1) | `MANHATTAN` | 0 → ∞ | High-dimensional sparse-ish data |
| Hamming | `HAMMING` | integer | Binary / bitwise vectors |

### Cosine Distance (Default)

Cosine measures the **angle** between vectors, ignoring magnitude. Weaviate reports cosine **distance** as `1 - cosine_similarity` (range 0–2). It is the right choice for most modern text embedding models (OpenAI, Cohere, Voyage), which are designed for cosine/normalized comparison.

```python
import weaviate
from weaviate.classes.config import Configure, VectorDistances

client = weaviate.connect_to_local()

client.collections.create(
    "Docs",
    vector_config=Configure.Vectors.text2vec_openai(
        vector_index_config=Configure.VectorIndex.hnsw(
            distance_metric=VectorDistances.COSINE,
        ),
    ),
)
client.close()
```

### Dot Product

Dot product accounts for both **angle and magnitude**. Some models (and recommendation systems) are trained so that a higher dot product means greater similarity. Weaviate negates it internally so smaller = closer. Use `DOT` only when your model documentation calls for it.

```python
vector_index_config=Configure.VectorIndex.hnsw(
    distance_metric=VectorDistances.DOT,
)
```

### Euclidean (L2-Squared)

L2 measures straight-line distance in vector space. Weaviate uses the **squared** L2 (no square root) for speed; ranking is unaffected. Common for image embeddings and some sentence-transformer models.

```python
vector_index_config=Configure.VectorIndex.hnsw(
    distance_metric=VectorDistances.L2_SQUARED,
)
```

### Manhattan and Hamming

- **Manhattan (L1)** sums absolute coordinate differences; occasionally useful in very high dimensions.
- **Hamming** counts differing positions; used with binary vectors (e.g., when you store raw bit vectors yourself).

### Reading Distances in Results

Query metadata exposes the computed distance and, where applicable, a certainty/score.

```python
from weaviate.classes.query import MetadataQuery

res = client.collections.use("Docs").query.near_text(
    "vector search",
    limit=3,
    return_metadata=MetadataQuery(distance=True, certainty=True),
)
for o in res.objects:
    print(o.metadata.distance, o.metadata.certainty)
```

> `certainty` is only meaningful for cosine distance (it normalizes distance to a 0–1 similarity). For other metrics, rely on `distance`.

### Matching Metric to Model — Quick Guide

| Model family | Recommended metric |
|--------------|--------------------|
| OpenAI `text-embedding-3-*` | Cosine |
| Cohere `embed-*-v3.0` | Cosine |
| Voyage `voyage-*` | Cosine |
| Many sentence-transformers | Cosine or Dot |
| Image / CLIP embeddings | Cosine or L2 |
| Your own normalized vectors | Cosine |
| Your own unnormalized vectors | Dot or L2 |

### Practical Notes

- **Normalize** vectors if your model expects it; cosine handles unnormalized angles but dot product does not.
- The metric is **immutable** once data exists — choose carefully at creation.
- Each **named vector** can use a different metric, matching its own model.

### Key Takeaways

- The distance metric must match the embedding model's training objective.
- Cosine is the default and correct choice for most text embeddings.
- Use Dot/L2 only when the model documentation requires it.
- Metric is set per (named) vector index and is immutable after data exists.

### References

- Distance metrics: https://docs.weaviate.io/weaviate/config-refs/distances
- Vector index config: https://docs.weaviate.io/weaviate/config-refs/indexing/vector-index
