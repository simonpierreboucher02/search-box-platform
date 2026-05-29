# Chroma
## 13. Distance Metrics Cosine L2 IP

A collection's **distance metric** (also called the **space**) defines how Chroma measures similarity between vectors. Choosing the right one materially affects retrieval quality. This topic explains the three supported metrics and how to configure them.

### The Three Supported Spaces

| Space | Name | Formula intuition | Lower value means |
|-------|------|-------------------|--------------------|
| `l2` | Squared Euclidean (default) | Straight-line squared distance | More similar |
| `cosine` | Cosine distance | Angle between vectors (1 - cosine similarity) | More similar |
| `ip` | Inner product | Negative dot product | More similar |

The **default is `l2`** (squared L2 norm). For text embeddings from most modern models, **`cosine`** is usually the better choice.

### Setting the Distance Metric

The space is set at **collection creation** and is **immutable** afterward. Two equivalent ways:

```python
# Via metadata key
collection = client.create_collection(
    name="docs",
    metadata={"hnsw:space": "cosine"},
)

# Via structured configuration (modern API)
collection = client.create_collection(
    name="docs",
    configuration={"hnsw": {"space": "cosine"}},
)
```

If you omit it, you get `l2`.

### Why the Default L2 May Not Be Ideal

Many embedding models (OpenAI, Sentence Transformers, Cohere) are trained or commonly used with **cosine similarity**. If your embeddings are not normalized and you use the default `l2`, ranking can be dominated by vector magnitude rather than direction, producing surprising results. A frequent fix is to explicitly set `hnsw:space: cosine`.

```python
collection = client.create_collection(
    name="semantic_search",
    embedding_function=openai_ef,
    metadata={"hnsw:space": "cosine"},   # recommended for text embeddings
)
```

### Understanding the Distance Values

Chroma's `query` returns a `distances` array. Interpretation depends on the space:

- **`cosine`**: distance in `[0, 2]`; `0` means identical direction (most similar). Cosine similarity = `1 - distance`.
- **`l2`**: squared Euclidean distance; `0` means identical vectors.
- **`ip`**: returns a value derived from the negative inner product; lower is more similar.

```python
results = collection.query(query_texts=["pets"], n_results=3)
for doc, dist in zip(results["documents"][0], results["distances"][0]):
    print(round(dist, 4), doc)
```

### Converting Cosine Distance to Similarity

```python
def cosine_similarity_from_distance(distance: float) -> float:
    return 1.0 - distance

# Threshold example: keep only fairly similar matches
results = collection.query(query_texts=["pets"], n_results=10)
kept = [
    (doc, 1 - d)
    for doc, d in zip(results["documents"][0], results["distances"][0])
    if (1 - d) >= 0.75
]
```

Note: similarity thresholds are model- and data-dependent; calibrate them on your own data rather than assuming a universal cutoff.

### When to Use Each Metric

| Scenario | Recommended space |
|----------|-------------------|
| General text semantic search | `cosine` |
| Normalized embeddings where direction matters | `cosine` |
| Geometric/coordinate-like vectors | `l2` |
| Models trained for dot-product (some retrieval models) | `ip` |

### Immutability and Migration

Because the space is fixed at creation, switching metrics requires creating a **new collection** and re-adding (or copying) the data:

```python
old = client.get_collection("docs")           # was l2
new = client.create_collection(
    "docs_cosine", metadata={"hnsw:space": "cosine"}
)

data = old.get(include=["documents", "metadatas", "embeddings"])
new.add(
    ids=data["ids"],
    embeddings=data["embeddings"],
    documents=data["documents"],
    metadatas=data["metadatas"],
)
```

Reusing the stored embeddings avoids re-running the embedding model.

### Key Takeaways

- Chroma supports three spaces: **`l2`** (default), **`cosine`**, and **`ip`**.
- For most **text embeddings, prefer `cosine`** by setting `hnsw:space` at creation.
- The space is **immutable**; changing it means creating a new collection and re-ingesting.
- Lower distance = more similar; cosine similarity = `1 - cosine_distance`.
- Calibrate similarity thresholds empirically on your own data.
