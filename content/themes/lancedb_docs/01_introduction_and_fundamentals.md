# LanceDB
## 1. Introduction and Fundamentals

LanceDB is an **open-source, embedded vector database** built for multimodal AI. It is designed to store, index, and search over billions of vectors and petabytes of multimodal data (text, images, audio, video, and structured columns) using a single, developer-friendly API. Unlike traditional client/server databases, LanceDB runs **in-process** by default — there is no separate server to deploy, no cluster to manage, and no network round-trip for local workloads.

LanceDB is built on top of the **Lance columnar format**, a modern file format optimized for machine-learning and AI workloads. This foundation gives LanceDB fast random access, efficient scans, zero-copy versioning, and native cloud-storage support.

### Why a Vector Database?

Modern AI applications rely on **embeddings** — dense numeric vectors that capture the semantic meaning of unstructured data. To build retrieval-augmented generation (RAG), semantic search, recommendation engines, and similarity systems, you need to:

- Store millions to billions of high-dimensional vectors.
- Find the **approximate nearest neighbors (ANN)** of a query vector in milliseconds.
- Combine vector similarity with **metadata filtering**, **full-text search**, and **SQL**.
- Keep everything in sync as data evolves.

A vector database like LanceDB solves all of these problems in one system.

### Key Differentiators

LanceDB stands out among vector databases for several reasons:

- **Embedded / serverless**: Runs inside your application process — like SQLite or DuckDB, but for vectors and multimodal data. No infrastructure to provision for local use.
- **Object-storage native**: Datasets live as files. You can point LanceDB at a local directory, Amazon S3, Google Cloud Storage, or Azure Blob Storage, with separation of storage and compute.
- **Multimodal first**: Store raw bytes (images, video frames), embeddings, and structured columns side by side in the same table.
- **Multiple search modes**: Vector (ANN) search, full-text (BM25) search, SQL filtering, and **hybrid search** with reranking — all in one query API.
- **Versioning & time travel**: Every write creates a new, immutable version. You can query, tag, and restore any historical state.
- **Polyglot SDKs**: Native Python, JavaScript/TypeScript, and Rust clients, all backed by the same Rust core.

### A First Example

The fastest way to understand LanceDB is to use it. Install and run:

```bash
pip install lancedb
```

```python
import lancedb

# Connect to a local database (a directory is created if it does not exist)
db = lancedb.connect("./my_lancedb")

# Create a table from a list of dicts that include vectors
data = [
    {"id": 1, "text": "The cat sat on the mat", "vector": [0.1, 0.2, 0.3]},
    {"id": 2, "text": "A dog ran in the park",  "vector": [0.4, 0.5, 0.6]},
]
table = db.create_table("documents", data=data)

# Run a vector similarity search
results = table.search([0.1, 0.2, 0.35]).limit(2).to_pandas()
print(results)
```

That is the entire loop: connect, create a table, search. No server, no Docker, no cluster.

### The LanceDB Ecosystem

LanceDB exists at several layers, and understanding the stack helps you reason about behavior and performance:

| Layer | Description |
|-------|-------------|
| **Lance format** | The on-disk columnar file format optimized for random access and ML. |
| **Lance (lib)** | The Rust library that reads/writes the format and provides dataset operations, indexing, and versioning. |
| **LanceDB (OSS)** | The embedded vector database API: tables, search, embeddings, FTS, hybrid search. |
| **LanceDB Cloud** | A fully managed, serverless deployment with automatic indexing and compaction. |
| **LanceDB Enterprise** | A self-hosted or dedicated AI-native lakehouse for large-scale, compliant deployments. |

### When to Use LanceDB

LanceDB is an excellent fit when you want to:

- Prototype RAG or semantic search locally and ship the same code to production.
- Avoid running and scaling a dedicated database server.
- Store large multimodal datasets directly on object storage.
- Combine vector, keyword, and structured filtering in one query.
- Keep an auditable, versioned history of your data for reproducible ML.

It may be less ideal when you need a transactional OLTP system with heavy concurrent small writes, or features specific to a relational RDBMS — LanceDB is purpose-built for retrieval and analytics over multimodal data.

### Key Takeaways

- LanceDB is an **embedded, serverless, multimodal vector database** built on the Lance columnar format.
- It runs in-process and stores data as files on local disk or object storage.
- It unifies **vector search, full-text search, SQL filtering, and hybrid search** with reranking.
- Every write is **versioned**, enabling time travel and reproducibility.
- The same code scales from a laptop to LanceDB Cloud/Enterprise.

### References

- LanceDB documentation: https://docs.lancedb.com/
- LanceDB website: https://www.lancedb.com/
- GitHub: https://github.com/lancedb/lancedb
