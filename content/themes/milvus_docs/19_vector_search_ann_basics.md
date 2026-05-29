# Milvus
## 19. Vector Search (ANN Basics)

**Vector search** is Milvus's core operation: given one or more **query vectors**, return the **top-k** most similar entities. This topic covers single-vector ANN search, parameters, and result handling.

### The Basic Search Call

```python
from pymilvus import MilvusClient

client = MilvusClient("http://localhost:19530")
client.load_collection("articles")          # must be loaded first

results = client.search(
    collection_name="articles",
    data=[[0.1, 0.2, 0.3, ...]],            # one query vector
    anns_field="vector",                     # which vector field to search
    limit=10,                                # top-k
    output_fields=["title", "category"],     # fields to return
    search_params={"metric_type": "COSINE",
                   "params": {"ef": 64}},     # index-specific params
)
```

### Reading the Results

`search` returns a list (one element per query vector); each element is a ranked list of hits:

```python
for hits in results:                 # one per query
    for hit in hits:                 # ranked top-k
        print(hit["id"], hit["distance"], hit["entity"]["title"])
```

- **`distance`** is the metric value (smaller for L2; larger for IP/COSINE). Milvus orders results best-first regardless.

### Batch (Multi-Vector) Search

Pass several query vectors to search them in one round trip — far more efficient than looping:

```python
results = client.search(
    collection_name="articles",
    data=[[...], [...], [...]],     # 3 queries
    limit=5,
)
# results[0], results[1], results[2] correspond to each query
```

### Search Parameters by Index

The `params` differ by index type and trade recall for latency:

| Index | Key search param | Effect |
|-------|------------------|--------|
| HNSW | `ef` | Higher = more recall, more latency |
| IVF_* | `nprobe` | More buckets searched = more recall |
| DISKANN | `search_list` | Larger candidate list = more recall, more I/O |
| GPU_CAGRA | `itopk_size` | Larger = more recall |
| FLAT | — | Exact, no tuning |

```python
search_params = {"metric_type": "L2", "params": {"nprobe": 32}}   # IVF example
```

### Limit, Offset, and Pagination

```python
client.search(
    collection_name="articles",
    data=[[...]],
    limit=10,
    offset=20,        # skip first 20 — basic pagination
)
```

For deep pagination, prefer **iterators** (search/query iterators) over large offsets.

### Embedding the Query Text

In practice the query vector comes from the same model used for ingestion:

```python
from sentence_transformers import SentenceTransformer
model = SentenceTransformer("BAAI/bge-base-en-v1.5")

q = model.encode(["how does vector search work?"], normalize_embeddings=True)
results = client.search(collection_name="articles", data=q.tolist(),
                        limit=5, output_fields=["title"])
```

### Recall vs Latency Tuning Loop

1. Set a recall target (e.g., 95%) measured against a ground-truth FLAT search.
2. Start with conservative search params (`ef`/`nprobe`).
3. Increase them until recall hits the target.
4. Stop — higher values only add latency.

### Common Pitfalls

- **Empty results**: collection not loaded, or consistency level hasn't surfaced new data.
- **Wrong metric**: search metric must match the index's build metric.
- **Slow queries**: search params too high, or too many segments (needs compaction).
- **Dimension mismatch**: query vector dim must equal the field's `dim`.

### Key Takeaways

- `client.search` returns top-k hits per query vector; the collection must be loaded first.
- Batch multiple query vectors in one call for efficiency.
- Tune index-specific search params (`ef`, `nprobe`, `search_list`) to balance recall vs latency.
- Use the same embedding model for queries and data, and match the search metric to the index.
