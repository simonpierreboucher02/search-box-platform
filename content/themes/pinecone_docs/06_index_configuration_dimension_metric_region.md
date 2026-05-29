# Pinecone
## 6. Index Configuration: Dimension, Metric, Cloud and Region

The four most consequential decisions when creating an index are the **dimension**, the **similarity metric**, and the **cloud/region**. This chapter explains each, how to choose correctly, and what can and cannot be changed later.

### Dimension

The **dimension** is the number of floats in every vector. It must exactly equal the output size of your embedding model. Mismatched dimensions cause upsert/query errors.

| Model | Dimension |
|-------|-----------|
| OpenAI `text-embedding-3-small` | 1536 |
| OpenAI `text-embedding-3-large` | 3072 |
| Pinecone `llama-text-embed-v2` | 1024 (configurable: 384/512/768/1024/2048) |
| Pinecone `multilingual-e5-large` | 1024 |
| Cohere `embed-v4` | 1024 (configurable) |

The dimension is **immutable**. To switch to a model with a different dimension, create a new index and re-embed. Some models support **Matryoshka** truncation (e.g. shorten 1536 -> 512), which trades a little accuracy for lower storage and faster search — but you must truncate consistently for both upserts and queries.

### Similarity Metric

The **metric** determines how similarity is scored. It is also immutable.

| Metric | Best for | Score meaning |
|--------|----------|---------------|
| `cosine` | Most text embeddings; magnitude-insensitive | Higher = more similar (1 = identical direction) |
| `dotproduct` | Hybrid (sparse-dense) search; magnitude matters | Higher = more similar |
| `euclidean` | When absolute distance matters | Lower = more similar |

**Rules of thumb:**

- Use **cosine** for normalized dense text embeddings (the common case).
- Use **dotproduct** if you plan to do **hybrid sparse-dense** search — it is the only metric that supports sparse values alongside dense.
- Use **euclidean** for certain geometric or non-normalized embeddings.

If your model produces normalized vectors, cosine and dotproduct give equivalent rankings.

### Cloud and Region

Serverless indexes run on a chosen **cloud provider** and **region**. Pinecone serverless is multi-cloud.

| Cloud | Example regions |
|-------|-----------------|
| AWS | `us-east-1`, `us-west-2`, `eu-west-1` |
| GCP | `us-central1`, `europe-west4` |
| Azure | `eastus2` |

**Choose region by:**

- **Latency** — co-locate the index with your application and embedding calls.
- **Data residency / compliance** — keep data in a required jurisdiction (e.g. EU).
- **Cost** — pricing varies slightly by region.

Cloud and region are fixed at creation. To move, create a new index in the target region and migrate data (e.g. via backup/restore or re-upsert).

### Putting It Together

```python
from pinecone import Pinecone, ServerlessSpec

pc = Pinecone()

pc.create_index(
    name="eu-search",
    dimension=1024,            # matches multilingual-e5-large
    metric="cosine",
    spec=ServerlessSpec(cloud="gcp", region="europe-west4"),
)
```

Hybrid-ready index (dotproduct):

```python
pc.create_index(
    name="hybrid-search",
    dimension=1024,
    metric="dotproduct",       # required for sparse-dense
    spec=ServerlessSpec(cloud="aws", region="us-east-1"),
)
```

### Sparse-Only Index

For pure keyword/sparse retrieval, create a sparse index. Sparse indexes do not take a fixed dimension and use `dotproduct`.

```python
pc.create_index(
    name="keyword-search",
    metric="dotproduct",
    vector_type="sparse",
    spec=ServerlessSpec(cloud="aws", region="us-east-1"),
)
```

### What Can Be Changed Later

| Property | Mutable? |
|----------|----------|
| Dimension | No |
| Metric | No |
| Cloud / Region | No |
| Vector type | No |
| Deletion protection | Yes (`configure_index`) |
| Read capacity (dedicated nodes) | Yes |
| Tags | Yes |

```python
# Enable deletion protection
pc.configure_index("products", deletion_protection="enabled")
```

### Key Takeaways

- Dimension must match your embedding model and is immutable.
- Choose cosine for normalized text, dotproduct for hybrid, euclidean for distance-based use cases.
- Cloud/region are fixed at creation; pick for latency, compliance, and cost.
- Hybrid (sparse-dense) requires the `dotproduct` metric.
- To change immutable properties, create a new index and migrate.

### References

- Create an index: https://docs.pinecone.io/guides/indexes/create-an-index
- Understanding indexes: https://docs.pinecone.io/guides/indexes/understanding-indexes
