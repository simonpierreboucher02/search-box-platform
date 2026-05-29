# Weaviate
## 2. Architecture Overview

Weaviate's architecture is **vector-first** and **modular**. Understanding how its components fit together explains its performance characteristics, scaling behavior, and operational requirements.

### High-Level Components

```
                +-----------------------------+
   Clients ---> |  API Layer (REST / GraphQL  |
  (Py/JS/Go)    |       / gRPC)               |
                +--------------+--------------+
                               |
        +----------------------+----------------------+
        |              Query / Write Engine           |
        |  (auto-schema, vectorization, search ops)   |
        +----+-------------------+-------------------+-+
             |                   |                   |
     +-------v------+   +--------v-------+  +--------v--------+
     | Object store |   | Inverted index |  |  Vector index   |
     |  (LSM/key-   |   |  (filters,     |  | (HNSW / flat /  |
     |   value)     |   |   BM25)        |  |  dynamic)       |
     +--------------+   +----------------+  +-----------------+
             |                   |                   |
        +----v-------------------v-------------------v----+
        |   Modules (vectorizers, generative, reranker)  |
        +------------------------------------------------+
```

### Three Index Types Per Object

For every object, Weaviate maintains up to three distinct stores:

1. **Object store** — the canonical data, persisted in an **LSM-tree** based key-value store. This holds the raw properties and the vectors themselves.
2. **Inverted index** — supports `where` filters and **BM25** keyword scoring (tokenized terms mapped to object IDs).
3. **Vector index** — the ANN structure (**HNSW**, **flat**, or **dynamic**) used for similarity search. With **named vectors**, each named vector has its own independent index.

These indexes are maintained independently, so you can tune each one separately.

### Storage Engine

Weaviate uses an **LSM-tree (Log-Structured Merge tree)** for the object and inverted stores. Writes append to an in-memory **memtable** and a write-ahead log; memtables flush to immutable segments that are periodically **compacted**. HNSW graphs live **in memory** for speed, with **commit logs and snapshots** used to rebuild the graph after a restart.

### Storage Layout

- **Vectors** are held in memory (HNSW) for low-latency search; quantized variants reduce the footprint.
- **Object data** lives on disk in LSM segments, loaded lazily.
- **Commit logs** record HNSW mutations so the graph can be restored.

### Cluster Architecture

A Weaviate cluster is a set of nodes that share collections. Two replication planes operate independently:

- **Metadata / schema replication** uses the **Raft consensus algorithm** (since v1.25) with an elected leader to keep the schema consistent across nodes.
- **Object (data) replication** uses a **leaderless design with tunable consistency** (ONE / QUORUM / ALL), plus **repair-on-read** and **async replication**.

### Sharding

Collections are split into **shards**. Each shard is a self-contained unit with its own object store, inverted index, and vector index. Shards are distributed across nodes for **horizontal scaling**; replication places copies of shards on multiple nodes for availability.

### Modules

**Modules** are pluggable Go integrations enabled via environment variables. Categories include:

- **Vectorizers** — `text2vec-openai`, `text2vec-cohere`, `text2vec-huggingface`, `multi2vec-clip`, `img2vec-neural`, etc.
- **Generative** — `generative-openai`, `generative-cohere`, `generative-anthropic`, `generative-google`.
- **Reranker** — `reranker-cohere`, `reranker-transformers`, `reranker-voyageai`.
- **Backup** — `backup-s3`, `backup-gcs`, `backup-azure`, `backup-filesystem`.

```yaml
# docker-compose excerpt enabling modules
environment:
  ENABLE_MODULES: 'text2vec-openai,generative-openai,reranker-cohere,backup-s3'
  DEFAULT_VECTORIZER_MODULE: 'text2vec-openai'
```

### Request Flow (Read)

1. A client sends a `near_text` query over gRPC.
2. The query engine calls the configured vectorizer module to embed the query.
3. The vector index returns candidate IDs via ANN search.
4. `where` filters are applied via the inverted index.
5. Objects are fetched from the object store and returned (optionally reranked or sent to a generative module).

### Key Takeaways

- Each object has up to three indexes: object store, inverted index, vector index.
- Storage uses LSM trees on disk; HNSW graphs live in memory.
- Schema is replicated via Raft; objects via a tunable leaderless model.
- Collections are sharded; shards are replicated for scale and HA.
- Modules pluggably add vectorization, generation, reranking, and backups.

### References

- Concepts: https://docs.weaviate.io/weaviate/concepts
- Storage: https://docs.weaviate.io/weaviate/concepts/storage
- Replication architecture: https://docs.weaviate.io/weaviate/concepts/replication-architecture
