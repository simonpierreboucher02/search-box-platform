# Milvus
## 1. Introduction and Fundamentals

**Milvus** is an open-source **vector database** purpose-built for storing, indexing, and searching massive collections of **embedding vectors**. It powers similarity search and retrieval-augmented generation (RAG) at scale, handling billions of vectors with millisecond latency. Created by **Zilliz** and donated to the **LF AI & Data Foundation**, Milvus is one of the most widely adopted vector databases in production today.

### What Is a Vector Database?

Traditional databases query structured data with exact matches (`WHERE id = 42`). A **vector database** instead answers questions like "find the items most *similar* to this one." Unstructured data — text, images, audio, video — is converted into high-dimensional numerical **vectors** (embeddings) by machine-learning models. Similarity is measured by distance metrics (cosine, L2, inner product) in that vector space.

The core operation is **Approximate Nearest Neighbor (ANN)** search: given a query vector, find the *k* closest vectors among potentially billions, fast enough for interactive applications.

### Why Milvus?

| Capability | Description |
|------------|-------------|
| **Scale** | Billions of vectors via cloud-native, distributed architecture |
| **Performance** | Hardware-accelerated (SIMD, GPU), multiple ANN index types |
| **Flexibility** | Dense, sparse, and binary vectors; scalar filtering; full-text search |
| **Deployment** | Embedded (Lite), single-node (Standalone), and Kubernetes (Distributed) |
| **Ecosystem** | SDKs for Python, Java, Go, Node.js, C#; integrations with LangChain, LlamaIndex, Haystack |

### Core Concepts at a Glance

- **Collection** — analogous to a table; holds entities with a defined schema.
- **Entity** — a single record (a row): a primary key, one or more vector fields, and scalar fields.
- **Field** — a typed column (`INT64`, `VARCHAR`, `FLOAT_VECTOR`, `JSON`, etc.).
- **Index** — an ANN data structure (HNSW, IVF, DiskANN, ...) that accelerates search.
- **Partition** — a logical subdivision of a collection for data isolation and pruning.
- **Segment** — the physical unit of storage Milvus writes, indexes, and loads.

### A First Example (PyMilvus + Milvus Lite)

```python
from pymilvus import MilvusClient

# Milvus Lite: an embedded, file-based instance — zero infrastructure
client = MilvusClient("milvus_demo.db")

# Create a collection with a 5-dimensional vector field
client.create_collection(
    collection_name="quick_start",
    dimension=5,
)

# Insert vectors with metadata
data = [
    {"id": 1, "vector": [0.1, 0.2, 0.3, 0.4, 0.5], "text": "hello"},
    {"id": 2, "vector": [0.2, 0.3, 0.4, 0.5, 0.6], "text": "world"},
]
client.insert(collection_name="quick_start", data=data)

# Search for the nearest neighbor
results = client.search(
    collection_name="quick_start",
    data=[[0.1, 0.2, 0.3, 0.4, 0.5]],
    limit=2,
    output_fields=["text"],
)
print(results)
```

### Typical Use Cases

- **Retrieval-Augmented Generation (RAG)** — retrieve relevant context for LLMs.
- **Semantic search** — search documents by meaning rather than keywords.
- **Recommendation systems** — find similar products, songs, or content.
- **Image / video similarity** — reverse image search, deduplication.
- **Anomaly detection** — flag outliers in embedding space.
- **Molecular / DNA similarity** — drug discovery and bioinformatics.

### Versions and the 2026 Landscape

As of 2026, the actively developed lines are **Milvus 2.5** (built-in full-text search via Sparse-BM25, advanced metadata filtering) and **Milvus 2.6** (RaBitQ 1-bit quantization, tiered storage, the Woodpecker WAL that removes the external message-queue dependency, and 100x faster JSON path indexing). Milvus follows semantic versioning and ships frequent patch releases.

### Key Takeaways

- Milvus is an open-source vector database for ANN search over embeddings.
- Vectors represent unstructured data; similarity is measured by distance metrics.
- Core abstractions: collections, entities, fields, indexes, partitions, segments.
- Three deployment modes scale from a laptop (Lite) to a Kubernetes cluster (Distributed).
- PyMilvus's `MilvusClient` is the simplest entry point and works identically across modes.
