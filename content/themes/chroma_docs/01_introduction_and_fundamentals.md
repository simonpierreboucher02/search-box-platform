# Chroma
## 1. Introduction And Fundamentals

**Chroma** (often called **ChromaDB**) is an open-source **embedding database** — also described as *search infrastructure for AI*. It is designed to store, index, and query **vector embeddings** alongside their source **documents**, **metadata**, and **IDs**, making it one of the most popular building blocks for **Retrieval-Augmented Generation (RAG)**, semantic search, recommendation, and agent memory systems.

This first topic establishes the mental model you will use throughout the rest of the curriculum.

### What Is a Vector Database?

Modern AI models convert text, images, or audio into **embeddings**: fixed-length arrays of floating-point numbers (e.g., 384, 768, or 1536 dimensions). Semantically similar inputs map to nearby points in this high-dimensional space. A **vector database** specializes in:

- Storing millions to billions of these vectors efficiently.
- Performing **approximate nearest neighbor (ANN)** search to find the most similar vectors to a query vector quickly.
- Combining vector similarity with structured **metadata filtering** and **document content filtering**.

Traditional relational databases are not optimized for nearest-neighbor search over high-dimensional vectors; Chroma is.

### Why Chroma?

Chroma's design philosophy emphasizes **developer experience**. Its tagline could be summarized as "batteries included": you can be productive in a few lines of Python or JavaScript, with no separate server to run during prototyping.

| Property | Chroma's Approach |
|----------|-------------------|
| Setup | `pip install chromadb` and you are running in-memory immediately |
| Embeddings | Built-in default embedding function (`all-MiniLM-L6-v2`) — no external API key needed to start |
| Persistence | Switch from in-memory to on-disk by changing one constructor |
| Deployment | Same API for in-memory, persistent, client/server, and **Chroma Cloud** |
| Filtering | Rich `where` (metadata) and `where_document` (content) filters |
| License | Apache 2.0, open source |

### The Core Data Model

Chroma organizes data hierarchically:

```
Tenant
└── Database
    └── Collection
        └── Records (id, embedding, document, metadata)
```

- A **Tenant** is an organizational/security boundary (think: an organization or user).
- A **Database** groups collections within a tenant.
- A **Collection** is the primary unit you interact with — analogous to a table. It holds records and is associated with a **distance function** and an **embedding function**.
- A **Record** consists of:
  - **id** — a unique string identifier.
  - **embedding** — the vector (auto-computed by the collection's embedding function, or supplied directly).
  - **document** — the original text (optional but common).
  - **metadata** — a flat dictionary of scalar values (`str`, `int`, `float`, `bool`) used for filtering.

### A Minimal End-to-End Example

```python
import chromadb

# 1. Create an in-memory client
client = chromadb.Client()

# 2. Create a collection (uses the default embedding function)
collection = client.create_collection(name="my_docs")

# 3. Add documents — Chroma embeds them automatically
collection.add(
    ids=["doc1", "doc2", "doc3"],
    documents=[
        "The mitochondria is the powerhouse of the cell.",
        "Photosynthesis converts sunlight into chemical energy.",
        "Python is a popular programming language for data science.",
    ],
    metadatas=[
        {"topic": "biology"},
        {"topic": "biology"},
        {"topic": "programming"},
    ],
)

# 4. Query by semantic similarity
results = collection.query(
    query_texts=["What produces energy in a cell?"],
    n_results=2,
)
print(results["documents"])
```

The query returns the biology documents first because they are semantically closest to the query — even though no exact keyword match exists.

### Where Chroma Fits

Chroma is most often used as the **retrieval layer** of an AI application:

1. **Ingest** — documents are chunked and embedded, then stored in Chroma.
2. **Retrieve** — at query time, the user's question is embedded and Chroma returns the most relevant chunks.
3. **Generate** — the retrieved context is passed to a large language model (LLM) to produce a grounded answer.

### Chroma in 2026

By 2026, Chroma has matured significantly. The **1.x release line** ships a **Rust-based core** that delivers roughly **4x faster** writes and queries compared to the earlier pure-Python implementation, and **Chroma Cloud** offers a fully managed, serverless, usage-billed deployment. Local development and managed cloud share the same client API.

### Key Takeaways

- Chroma is an open-source **embedding/vector database** built for AI retrieval workloads.
- The data model is **Tenant → Database → Collection → Records (id, embedding, document, metadata)**.
- You can start in-memory with zero configuration and the same code scales to persistent, server, and cloud modes.
- Chroma combines **vector similarity search** with **metadata and document filtering**.
- The 1.x Rust core makes Chroma substantially faster and production-ready.
