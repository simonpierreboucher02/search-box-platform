# Weaviate
## 7. Bring Your Own Vectors

Instead of letting Weaviate vectorize data via a module, you can **supply your own precomputed vectors**. This is called **bring-your-own-vectors (BYOV)** or "self-provided" vectors. It is useful when you already run an embedding pipeline, use a model Weaviate does not host, or want full control over batching and cost.

### When to Use BYOV

- You compute embeddings in a separate ML pipeline (e.g., a fine-tuned model).
- You want to avoid Weaviate making outbound API calls.
- You need reproducibility across environments.
- You use a custom or proprietary embedding model.

### Configuring a Collection for BYOV

Use `Configure.Vectors.self_provided()` so Weaviate does **not** attempt automatic vectorization. You may still choose the **vector index** and **distance metric**.

```python
import weaviate
from weaviate.classes.config import Configure, Property, DataType, VectorDistances

client = weaviate.connect_to_local()

client.collections.create(
    "Doc",
    vector_config=Configure.Vectors.self_provided(
        vector_index_config=Configure.VectorIndex.hnsw(
            distance_metric=VectorDistances.COSINE,
        ),
    ),
    properties=[
        Property(name="title", data_type=DataType.TEXT),
        Property(name="body", data_type=DataType.TEXT),
    ],
)
client.close()
```

### Inserting Objects with Vectors

```python
docs = client.collections.use("Doc")

my_vector = [0.12, -0.04, 0.98]  # produced by your model

docs.data.insert(
    properties={"title": "Custom embedding", "body": "..."},
    vector=my_vector,
)
```

### Named Vectors with BYOV

Supply a dictionary mapping each named vector to its array:

```python
docs.data.insert(
    properties={"title": "Multi-vector object"},
    vector={
        "content_vec": [0.1, 0.2, 0.3],
        "title_vec":   [0.4, 0.5, 0.6],
    },
)
```

### Querying with a Query Vector

With BYOV you must embed the **query** yourself and pass it to `near_vector`.

```python
from weaviate.classes.query import MetadataQuery

query_vec = embed("how do vector databases work")  # your model

res = docs.query.near_vector(
    near_vector=query_vec,
    limit=5,
    return_metadata=MetadataQuery(distance=True),
)
for o in res.objects:
    print(o.properties["title"], o.metadata.distance)
```

For a specific named vector:

```python
res = docs.query.near_vector(
    near_vector=query_vec,
    target_vector="title_vec",
    limit=5,
)
```

### Batch Import with Vectors

```python
with docs.batch.dynamic() as batch:
    for item in dataset:
        batch.add_object(
            properties={"title": item["title"], "body": item["body"]},
            vector=item["embedding"],
        )
if docs.batch.failed_objects:
    print("Failures:", len(docs.batch.failed_objects))
```

### Important Considerations

- **Dimensionality must be consistent.** Every vector (per named vector) must have the same number of dimensions; mismatches are rejected.
- **Match the distance metric to your model.** Cosine for normalized embeddings, dot for unnormalized, L2 for Euclidean spaces.
- **You own query embedding.** Without a vectorizer, `near_text` is unavailable — use `near_vector`.
- **Hybrid search** still works if you provide the query vector alongside the keyword query.

### Hybrid Search with BYOV

```python
res = docs.query.hybrid(
    query="vector database",        # BM25 keyword side
    vector=query_vec,               # your precomputed query vector
    alpha=0.5,
    limit=5,
)
```

### Key Takeaways

- Use `Configure.Vectors.self_provided()` to disable automatic vectorization.
- Pass `vector=` on inserts; use a dict for named vectors.
- Query with `near_vector` (you embed the query); `near_text` is unavailable.
- Keep dimensionality consistent and pick a distance metric matching your model.

### References

- BYOV quickstart: https://docs.weaviate.io/weaviate/starter-guides/custom-vectors
- near_vector search: https://docs.weaviate.io/weaviate/search/similarity
