# Pinecone
## 11. Sparse-Dense (Hybrid) Vectors

**Hybrid search** combines **dense** vectors (semantic meaning) with **sparse** vectors (keyword/lexical signals) to get the best of both: the recall of semantic search and the precision of exact-term matching. This chapter explains sparse vectors, hybrid indexes, weighting, and query patterns.

### Dense vs Sparse

- **Dense vectors** are low-dimensional (e.g. 1024 floats), mostly non-zero, and capture meaning. Great for paraphrases and concepts; weaker on rare exact terms (product codes, names, acronyms).
- **Sparse vectors** are high-dimensional (vocabulary-sized) with mostly zeros, representing term weights (BM25-like or learned, e.g. SPLADE). They excel at exact keyword matches.

A sparse vector is represented as parallel `indices` and `values` arrays:

```json
{"indices": [102, 50045, 7], "values": [0.74, 0.51, 0.31]}
```

### Two Ways to Do Hybrid

1. **Single hybrid index (dotproduct).** Store dense + sparse in one index and query with both. Requires the `dotproduct` metric.
2. **Separate dense and sparse indexes.** Query each, then merge/rerank results (e.g. reciprocal rank fusion). More flexible; recommended in newer designs for independent scaling.

### Creating a Hybrid (Single-Index) Setup

```python
from pinecone import Pinecone, ServerlessSpec

pc = Pinecone()
pc.create_index(
    name="hybrid",
    dimension=1024,
    metric="dotproduct",     # required for sparse-dense in one index
    spec=ServerlessSpec(cloud="aws", region="us-east-1"),
)
```

### Upserting Sparse-Dense Records

```python
index = pc.Index("hybrid")
index.upsert(
    namespace="docs",
    vectors=[
        {
            "id": "d1",
            "values": dense_vec,                                    # length 1024
            "sparse_values": {"indices": [10, 988, 4521], "values": [0.6, 0.4, 0.9]},
            "metadata": {"title": "Pinecone hybrid search"},
        }
    ],
)
```

### Querying with Both Vectors

```python
res = index.query(
    namespace="docs",
    vector=dense_query,                                            # dense component
    sparse_vector={"indices": [10, 4521], "values": [0.7, 0.3]},  # sparse component
    top_k=10,
    include_metadata=True,
)
```

### Weighting with Alpha

You control the dense/sparse balance by **scaling** the two vectors before querying. A common convention uses `alpha` in [0, 1] where `alpha=1` is pure dense and `alpha=0` is pure sparse:

```python
def weight(dense, sparse, alpha):
    scaled_dense = [v * alpha for v in dense]
    scaled_sparse = {
        "indices": sparse["indices"],
        "values": [v * (1 - alpha) for v in sparse["values"]],
    }
    return scaled_dense, scaled_sparse

d, s = weight(dense_query, sparse_query, alpha=0.7)
res = index.query(namespace="docs", vector=d, sparse_vector=s, top_k=10)
```

Because the metric is `dotproduct`, scaling each component effectively reweights its contribution to the score.

### Generating Sparse Vectors

You can produce sparse vectors with:

- **Pinecone Inference** model `pinecone-sparse-english-v0` (learned sparse, DeepImpact-style).
- BM25/TF-IDF encoders or SPLADE models you run yourself.

```python
sparse = pc.inference.embed(
    model="pinecone-sparse-english-v0",
    inputs=["wireless noise cancelling headphones"],
    parameters={"input_type": "passage"},
)
# returns sparse_values with indices + values
```

### Separate-Index Hybrid (Recommended Modern Pattern)

```python
dense_hits = dense_index.query(namespace="docs", vector=dq, top_k=40, include_metadata=True)
sparse_hits = sparse_index.query(namespace="docs", sparse_vector=sq, top_k=40, include_metadata=True)
# Merge with reciprocal rank fusion, then optionally rerank (see reranking chapter)
```

### When to Use Hybrid

- Domains with **important exact terms**: product SKUs, legal citations, medical codes, names.
- Queries mixing concept + keyword ("affordable noise-cancelling headphones brand X").
- When pure dense search misses rare-but-critical tokens.

### Key Takeaways

- Hybrid = dense (meaning) + sparse (keywords) for higher recall and precision.
- Single-index hybrid requires the `dotproduct` metric and `sparse_values`.
- Tune the dense/sparse balance by scaling components (alpha weighting).
- Generate sparse vectors with `pinecone-sparse-english-v0` or your own encoder.
- Separate dense and sparse indexes (merge + rerank) is the flexible modern pattern.

### References

- Hybrid search: https://docs.pinecone.io/guides/search/hybrid-search
- Sparse-dense vectors: https://docs.pinecone.io/guides/index-data/upsert-sparse-vectors
