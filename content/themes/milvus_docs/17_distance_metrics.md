# Milvus
## 17. Distance Metrics

A **distance metric** (or similarity metric) defines how Milvus measures closeness between two vectors. Choosing the right metric is as important as choosing the index — it must match how your embedding model was trained.

### Supported Metrics

| Metric | Symbol | Vector type | Meaning |
|--------|--------|-------------|---------|
| `L2` | Euclidean | float (dense) | Straight-line distance; smaller = closer |
| `IP` | Inner Product | float / sparse | Dot product; larger = closer |
| `COSINE` | Cosine similarity | float (dense) | Angle between vectors; larger = closer |
| `HAMMING` | — | binary | Number of differing bits |
| `JACCARD` | — | binary | Set dissimilarity of bit sets |
| `BM25` | — | sparse | Full-text relevance (2.5+) |

### L2 (Euclidean Distance)

Measures geometric distance. Sensitive to vector magnitude. Common for image and raw feature embeddings.

```python
index_params.add_index(field_name="vec", index_type="HNSW", metric_type="L2")
```

For L2, **smaller distance = more similar**, so results are sorted ascending.

### IP (Inner Product)

The dot product of two vectors. Magnitude matters. Used by many recommendation and some text models.

```python
index_params.add_index(field_name="vec", index_type="IVF_FLAT", metric_type="IP")
```

For IP, **larger score = more similar** (sorted descending). Note: IP is only a proper similarity for normalized vectors; otherwise longer vectors are favored.

### COSINE (Cosine Similarity)

Measures the **angle** between vectors, ignoring magnitude. The default choice for most modern text-embedding models (OpenAI, BGE, E5, etc.).

```python
index_params.add_index(field_name="vec", index_type="HNSW", metric_type="COSINE")
```

Cosine is equivalent to IP on **L2-normalized** vectors. Milvus computes it directly, so you don't have to normalize yourself when using COSINE.

### Binary Metrics: HAMMING and JACCARD

For `BINARY_VECTOR` fields:

```python
index_params.add_index(field_name="bvec", index_type="BIN_IVF_FLAT",
                       metric_type="HAMMING", params={"nlist": 512})
```

- **HAMMING**: counts differing bits — good for hashed fingerprints.
- **JACCARD**: ratio of differing to total set bits — good for set similarity.

### BM25 for Full-Text (Sparse)

Milvus 2.5 introduced `BM25` as a metric on **sparse vectors** generated from text, enabling native keyword/full-text relevance scoring (see topic 20).

### Choosing the Right Metric

| Embedding source | Recommended metric |
|------------------|--------------------|
| Modern text embeddings (normalized) | `COSINE` |
| Recommendation / dot-product models | `IP` |
| Image / raw feature vectors | `L2` |
| Binary hashes / fingerprints | `HAMMING` or `JACCARD` |
| Learned sparse / BM25 text | `IP` / `BM25` |

**The metric must match the field's index and vector type, and must match how the model was trained.** Searching with the wrong metric silently returns poor results.

### Consistency Across Build and Search

The `metric_type` set when **building** the index is used at **search** time — you don't (and can't) change it per query. If you need a different metric, build a separate index/collection.

### Key Takeaways

- The metric defines similarity: L2 (distance, ascending), IP/COSINE (score, descending).
- COSINE is the default for normalized text embeddings; L2 for images; IP for dot-product models.
- Binary vectors use HAMMING or JACCARD; sparse text uses IP/BM25.
- The metric is fixed at index build time and must match how your embeddings were trained.
