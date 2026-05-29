# LanceDB
## 12. Distance Metrics

The **distance metric** defines what "nearest" means in vector search. Choosing the right metric — and ensuring it matches how your embedding model was trained — is critical for retrieval quality. LanceDB supports the metrics most commonly used with neural embeddings, and the metric is fixed when you build the index.

### Supported Metrics

| Metric | Key (LanceDB) | Definition | Range / behavior |
|--------|---------------|------------|------------------|
| **L2 (Euclidean)** | `"l2"` | Straight-line distance, sum of squared differences | 0 = identical; larger = farther |
| **Cosine** | `"cosine"` | 1 − cosine similarity (angle between vectors) | 0 = same direction; 2 = opposite |
| **Dot product** | `"dot"` | Negative inner product | Higher inner product = closer |

### Setting the Metric

The metric is specified when **creating the index** and should match the query path.

```python
import lancedb

db = lancedb.connect("./my_lancedb")
table = db.open_table("docs")

table.create_index(metric="cosine", index_type="IVF_PQ")
```

The reported `_distance` column reflects the chosen metric:

```python
results = table.search(query_vec).limit(5).to_pandas()
print(results["_distance"])   # smaller = closer
```

### Which Metric Should You Use?

The right metric depends on **how your embedding model was trained**:

- **Cosine** — Most text embedding models (Sentence Transformers, OpenAI, Cohere) are trained for cosine similarity. This is the most common default for semantic search.
- **L2 (Euclidean)** — Common for image embeddings and some models that preserve magnitude. Use when the vector magnitude carries meaning.
- **Dot product** — Used when embeddings are not normalized and magnitude matters (e.g., some recommendation and retrieval models, ColBERT-style late interaction). For **normalized** vectors, dot product and cosine produce the same ranking.

> Rule of thumb: check your embedding provider's documentation for the recommended similarity function and use the matching LanceDB metric.

### Normalization and Cosine vs. Dot

If you normalize all vectors to unit length, then:

- Cosine distance and dot product give **identical rankings**.
- L2 distance also becomes monotonically related to cosine.

Normalizing can simplify metric choice and is cheap:

```python
import numpy as np

def normalize(v):
    v = np.asarray(v, dtype="float32")
    return (v / np.linalg.norm(v)).tolist()

vec = normalize(model.encode("query text"))
results = table.search(vec).limit(5).to_pandas()
```

### Consistency Across Ingest and Query

Whatever metric and normalization you choose, apply it **consistently**:

- Normalize (or not) the **same way** for stored vectors and query vectors.
- Use the **same metric** at index time and search time.
- Keep the **same embedding model** for both (see Topics 7 and 8).

A mismatch (e.g., cosine index but un-normalized dot-product-trained vectors) silently degrades recall.

### Metric Effects on Index Tuning

- For **PQ**, the metric influences codebook training; rebuild the index if you change metrics.
- Recall benchmarks should always be measured under the **production metric**.
- Compression rules of thumb vary with the metric and vector distribution — verify on your data.

### Practical Examples

```python
# Text semantic search (typical): cosine
table.create_index(metric="cosine")

# Image similarity where magnitude matters: L2
img_table.create_index(metric="l2")

# Recommendation with un-normalized embeddings: dot
rec_table.create_index(metric="dot")
```

### Key Takeaways

- LanceDB supports **L2**, **cosine**, and **dot** distance metrics.
- Choose the metric your **embedding model was trained for** (cosine for most text models).
- For **normalized** vectors, cosine and dot rank identically.
- Apply normalization and metric choice **consistently** across ingest and query.
- The metric is set at **index creation**; changing it requires a rebuild.

### References

- Indexing concepts: https://www.lancedb.com/documentation/concepts/indexing.html
- Vector search docs: https://docs.lancedb.com/search/
