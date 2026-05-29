# Weaviate
## 1. Introduction and Fundamentals

**Weaviate** is an open-source, **AI-native vector database** designed to store both data objects and their **vector embeddings**, enabling semantic, keyword, and hybrid search at scale. It is written in **Go**, distributed under the BSD-3-Clause license, and developed by Weaviate B.V. As of 2026, the core engine has reached the **1.3x release series** (e.g., 1.33+/1.35), and the flagship **Python client is at the 4.2x line**.

### What Problem Does Weaviate Solve?

Traditional databases match data with exact keywords or structured filters. Modern AI applications instead need to find data by **meaning**. Weaviate stores high-dimensional vectors produced by embedding models and retrieves the **approximate nearest neighbors** (ANN) of a query vector in milliseconds, even across billions of objects. This unlocks:

- **Semantic search** — find conceptually similar text, images, or audio.
- **Retrieval-Augmented Generation (RAG)** — feed relevant context to LLMs.
- **Recommendation** — surface similar products, documents, or media.
- **Classification and clustering** — group items by semantic proximity.

### Core Concepts

| Term | Meaning |
|------|---------|
| **Collection** | A set of objects sharing one schema (formerly "class"). |
| **Object** | A single data record with properties and one or more vectors. |
| **Property** | A typed field on an object (text, int, bool, etc.). |
| **Vector / Embedding** | A numeric array representing an object's meaning. |
| **Vectorizer** | A module that turns data into vectors automatically. |
| **Vector index** | The ANN structure (HNSW, flat, dynamic) for fast search. |
| **Module** | A pluggable integration (vectorizers, generators, rerankers). |
| **Tenant** | An isolated data partition inside a multi-tenant collection. |

### AI-Native Design

Unlike databases that bolt vector search onto an existing engine, Weaviate is **vector-first**. Each object can carry one or more **named vectors**, each backed by its own index and (optionally) its own vectorizer. Vectorization can happen automatically at import time and at query time, so you can search with plain text and Weaviate handles the embedding call for you.

```python
import weaviate
from weaviate.classes.config import Configure, Property, DataType

client = weaviate.connect_to_local()

client.collections.create(
    "Article",
    vector_config=Configure.Vectors.text2vec_openai(),
    properties=[
        Property(name="title", data_type=DataType.TEXT),
        Property(name="body", data_type=DataType.TEXT),
    ],
)

articles = client.collections.use("Article")
articles.data.insert({"title": "Vector databases 101", "body": "An introduction..."})

results = articles.query.near_text(query="how do embeddings work", limit=3)
for o in results.objects:
    print(o.properties["title"])

client.close()
```

### Deployment Options

- **Docker / Docker Compose** — single-node local development.
- **Kubernetes (Helm)** — production clusters with replication and scaling.
- **Embedded Weaviate** — an in-process instance for quick experiments.
- **Weaviate Cloud (WCD)** — fully managed SaaS with serverless and enterprise tiers.

### Search Modalities

Weaviate supports three complementary retrieval strategies:

1. **Vector (semantic) search** — `near_text`, `near_vector`, `near_object`.
2. **Keyword search** — `bm25` (BM25F lexical ranking).
3. **Hybrid search** — fuses vector and keyword scores with a tunable `alpha`.

On top of retrieval, Weaviate layers **generative search** (RAG) and **reranking** so the database can both fetch and reason over results.

### Interfaces

Weaviate exposes a **REST API**, a **GraphQL API**, and a high-performance **gRPC API** (used by modern clients for fast batch and query operations). Official clients exist for **Python, JavaScript/TypeScript, Go, Java, and C#**.

### The Ecosystem in 2026

Beyond the core database, the Weaviate ecosystem now includes **Weaviate Agents**, a built-in **Model Context Protocol (MCP)** server that lets AI agents read and write data natively, and **Agent Skills** that equip coding assistants (Claude Code, Cursor, Copilot) with Weaviate-aware commands.

### Key Takeaways

- Weaviate is an open-source, AI-native vector database written in Go.
- It stores objects together with one or more vector embeddings.
- It supports semantic, keyword, hybrid, generative, and reranked search.
- Vectorization can be automatic (modules) or user-provided (BYO vectors).
- It runs via Docker, Kubernetes, Embedded, or Weaviate Cloud.

### References

- Weaviate Documentation: https://docs.weaviate.io
- Weaviate GitHub: https://github.com/weaviate/weaviate
- Python client: https://weaviate-python-client.readthedocs.io
