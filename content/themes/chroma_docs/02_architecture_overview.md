# Chroma
## 2. Architecture Overview

Understanding Chroma's internal **architecture** helps you reason about performance, persistence, and the trade-offs between deployment modes. This topic walks through the layered design of the system as it exists in the modern **1.x** generation with its **Rust core**.

### High-Level Layers

Chroma is conceptually divided into a few cooperating layers:

```
+--------------------------------------------------+
|                Client SDK (Python / JS)          |
+--------------------------------------------------+
|                  API / Server Layer              |   <- FastAPI / Rust HTTP server
+--------------------------------------------------+
|     Execution / Query Engine (Rust core)         |
+--------------------------------------------------+
|   Segments: Metadata segment | Vector segment    |
+--------------------------------------------------+
|   Storage: SQLite + HNSW index files (+ object   |
|            storage in distributed/Cloud)         |
+--------------------------------------------------+
```

### The Client SDK

The **client** is your entry point. The same surface API is exposed regardless of whether you run in-memory, on disk, against a server, or against Chroma Cloud. The SDK is available for **Python** and **JavaScript/TypeScript**, plus community clients for other languages.

### The Server / API Layer

In client/server and cloud modes, requests travel over HTTP to a Chroma server. Historically this was a Python **FastAPI** application; the modern core implements the hot paths in **Rust**, exposing the same REST/JSON API. The server is responsible for routing, authentication, tenant/database resolution, and dispatching operations to the execution engine.

### The Execution Engine (Rust Core)

The **1.0 rewrite** moved the performance-critical engine to **Rust**. This eliminated Python's Global Interpreter Lock (GIL) as a bottleneck for the database internals, enabling true multithreading and yielding around **4x improvements** in write and query throughput. The engine handles query planning, filter evaluation, and coordinating the vector and metadata segments.

### Segments: Splitting Vectors From Metadata

Internally, a collection is materialized as **segments**. Two logical segment types matter most:

- **Metadata segment** — stores IDs, documents, and metadata in **SQLite**, and serves `where` / `where_document` filtering and `get` operations.
- **Vector segment** — stores the embeddings and the **HNSW** index used for approximate nearest neighbor search.

Query execution combines both: filters narrow the candidate set (or post-filter results), while the HNSW index supplies the nearest neighbors.

### Three-Tier Vector Storage

For vector data, Chroma uses a tiered approach to balance ingest speed against query accuracy:

1. **Brute-force buffer** — newly added vectors land in a small in-memory buffer searched by exact (brute-force) scan. This makes freshly written data immediately queryable without waiting for index rebuilds.
2. **HNSW index (in-memory cache)** — vectors are merged into the HNSW graph for fast ANN search.
3. **Persisted index on disk** — the index and data are written to disk for durability.

This is why Chroma can return correct results for just-inserted records even before they are folded into the main index.

### Storage Backends

- **Local (Persistent/Ephemeral)** — uses **SQLite** for the metadata segment and on-disk files for the HNSW index. SQLite is used across both local and single-node client/server deployments.
- **Distributed / Chroma Cloud** — separates compute from storage, using **object storage** (e.g., S3-style) for durable, cost-effective persistence with distributed caching layers in front for query performance.

### Write Path

```
add() -> validate -> embed (if needed) -> append to WAL / SQLite
      -> brute-force buffer -> (background) merge into HNSW -> persist
```

A **write-ahead log (WAL)** ensures durability. In modern versions the WAL is pruned automatically; after upgrading older installations you run `chroma utils vacuum` once to compact and enable continuous pruning.

### Read / Query Path

```
query() -> embed query text (if needed) -> apply where/where_document filters
        -> HNSW ANN search (+ brute-force buffer) -> rank by distance
        -> hydrate documents/metadata from metadata segment -> return
```

### Distributed Architecture (Cloud)

Chroma Cloud builds on the open-source core to add **serverless**, **multi-tenant**, horizontally scalable operation. Compute auto-scales with query/write load, while object storage provides durable, inexpensive persistence. This separation allows Chroma to handle very large collections without provisioning fixed servers.

### Key Takeaways

- Chroma layers a thin **client SDK** over a **server/API layer**, a **Rust execution engine**, **segments**, and a **storage backend**.
- Collections are split into a **metadata segment (SQLite)** and a **vector segment (HNSW)**.
- A **three-tier** vector path (brute-force buffer → HNSW cache → disk) keeps new data instantly queryable.
- The **Rust core** removed the GIL bottleneck for ~4x faster operations.
- Local mode uses SQLite + HNSW files; **distributed/Cloud** separates compute from **object storage**.
