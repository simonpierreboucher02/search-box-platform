# Milvus
## 22. Hybrid and Multi-Vector Search

**Hybrid search** runs multiple ANN searches — across different vector fields (e.g., dense + sparse) — in a single request and **fuses** their results with a reranking strategy. This is the foundation of state-of-the-art retrieval that combines semantic and keyword relevance.

### Why Multi-Vector?

A single embedding rarely captures everything. Combining signals improves recall and precision:

- **Dense** vector → semantic similarity (meaning, paraphrase).
- **Sparse/BM25** vector → exact keyword/term match.
- Multiple **dense** vectors → e.g., title embedding + body embedding, or text + image (multimodal).

### Defining a Multi-Vector Collection

```python
from pymilvus import MilvusClient, DataType

schema = client.create_schema()
schema.add_field("id", DataType.INT64, is_primary=True, auto_id=True)
schema.add_field("dense", DataType.FLOAT_VECTOR, dim=768)
schema.add_field("sparse", DataType.SPARSE_FLOAT_VECTOR)
schema.add_field("text", DataType.VARCHAR, max_length=8192)

idx = client.prepare_index_params()
idx.add_index("dense",  index_type="HNSW", metric_type="COSINE",
              params={"M": 16, "efConstruction": 200})
idx.add_index("sparse", index_type="SPARSE_INVERTED_INDEX", metric_type="IP")
client.create_collection("hybrid", schema=schema, index_params=idx)
```

### Running a Hybrid Search

Build one `AnnSearchRequest` per vector field, then combine with a ranker via `hybrid_search`:

```python
from pymilvus import AnnSearchRequest, RRFRanker, WeightedRanker

# Request 1: dense semantic search
dense_req = AnnSearchRequest(
    data=[query_dense_vector],
    anns_field="dense",
    param={"metric_type": "COSINE", "params": {"ef": 64}},
    limit=20,
)
# Request 2: sparse keyword search
sparse_req = AnnSearchRequest(
    data=[query_sparse_vector],
    anns_field="sparse",
    param={"metric_type": "IP", "params": {"drop_ratio_search": 0.2}},
    limit=20,
)

results = client.hybrid_search(
    collection_name="hybrid",
    reqs=[dense_req, sparse_req],
    ranker=RRFRanker(k=60),       # fuse the two result lists
    limit=10,
    output_fields=["text"],
)
```

### Reranking Strategies

| Ranker | How it fuses | When to use |
|--------|--------------|-------------|
| **RRFRanker** (Reciprocal Rank Fusion) | Combines by rank position; parameter `k` | Robust default; no need to calibrate score scales |
| **WeightedRanker** | Weighted sum of normalized scores | When you want to favor one signal over another |

```python
# Weighted: 70% dense, 30% sparse
ranker = WeightedRanker(0.7, 0.3)
```

**RRF** is the safe default because it ignores incompatible score scales (cosine vs BM25). **Weighted** gives explicit control when you've tuned the relative importance.

### Full-Text + Semantic Hybrid (2.5)

Because Milvus 2.5 can generate sparse BM25 vectors from raw text automatically, you can do hybrid semantic + full-text search where one branch is keyword (BM25) and the other is dense semantic — a very effective RAG retrieval pattern.

### Multimodal Hybrid

The same mechanism fuses, e.g., an image embedding field and a text embedding field, enabling cross-modal retrieval ("find products whose image and description both match").

### Tuning Hybrid Search

- Set each sub-request's `limit` higher than the final `limit` to give the ranker candidates to fuse.
- Start with **RRF** (`k=60` is a common default), then experiment with **WeightedRanker** if a signal should dominate.
- Ensure each vector field has an appropriate index and metric.

### Key Takeaways

- Hybrid search runs several ANN requests (e.g., dense + sparse) and fuses them with a ranker.
- Build `AnnSearchRequest` per field and combine via `client.hybrid_search`.
- Use `RRFRanker` as a robust default; `WeightedRanker` for explicit signal weighting.
- Hybrid dense + BM25 (2.5) and multimodal fusion deliver stronger retrieval than any single vector.
