# Chroma
## 25. Performance And Scaling

As datasets and traffic grow, you must understand where Chroma's performance comes from and how to scale it. This topic covers throughput, latency, memory, the Rust core's gains, and strategies for scaling from a single node to distributed Chroma Cloud.

### The Rust Core Speedup

The Chroma **1.0 rewrite** moved the engine to **Rust**, removing Python GIL bottlenecks and enabling true multithreading. The result is roughly **4x faster** writes and queries for common workloads versus the older pure-Python implementation, and the ability to handle far larger collections. Upgrading to the 1.x line is itself a major performance win.

### Where Time Goes

A query's latency breaks down into:

1. **Embedding the query** — model inference (local model time or remote API round-trip).
2. **Filter evaluation** — applying `where` / `where_document`.
3. **ANN search** — HNSW traversal (governed by `ef_search`).
4. **Hydration** — fetching documents/metadata from SQLite.
5. **Serialization/transport** — JSON over HTTP for server/cloud modes.

Optimizing each layer compounds.

### Tuning Query Latency

| Lever | Effect |
|-------|--------|
| Lower `ef_search` | Faster queries, slightly lower recall |
| Smaller `n_results` | Less ranking + smaller payload |
| Trim `include` (drop `embeddings`) | Smaller payloads, faster transport |
| Batch multiple queries in one call | Amortize overhead |
| Keep index in RAM | Avoid disk thrash; the single biggest factor |
| Faster/cached query embedding | Removes a serial bottleneck |

```python
results = collection.query(
    query_texts=["q1", "q2", "q3"],     # batch
    n_results=5,
    include=["documents", "metadatas", "distances"],  # no embeddings
)
```

### Tuning Write Throughput

- **Batch** writes up to `max_batch_size` (see topic 21).
- Parallelize batches across workers against a **server** (not multiple `PersistentClient`s on one file).
- Lower `ef_construction` / `max_neighbors` if ingest speed matters more than peak recall.
- Avoid re-embedding unchanged documents by reusing stored `embeddings` on migration.

### Memory Is the Critical Resource

The HNSW index for active collections lives in **RAM**. Approximate footprint scales with:

```
~ num_vectors × dimensionality × bytes_per_float (+ graph edges from max_neighbors)
```

If indexes do not fit in memory, query latency degrades sharply. Mitigations:

- Right-size hosts (more RAM) for large hot collections.
- Use smaller-dimension embedding models when quality permits (e.g., 384 vs 1536 dims).
- Split data across multiple collections so only active ones are hot.
- Move to **Chroma Cloud / distributed** where compute and object storage are decoupled.

### Embedding Dimensionality Trade-off

| Model | Dims | Memory/index | Quality |
|-------|------|--------------|---------|
| all-MiniLM-L6-v2 | 384 | Low | Good |
| all-mpnet-base-v2 | 768 | Medium | Better |
| text-embedding-3-small | 1536 | Higher | Strong |
| text-embedding-3-large | 3072 | Highest | Strongest |

Smaller dimensions cut memory and speed up search; pick the smallest model that meets quality targets.

### Scaling Path

```
Prototype (Ephemeral)
   -> Persistent single node
   -> Self-hosted server (HttpClient) behind a proxy
   -> Vertical scale (bigger RAM box)
   -> Chroma Cloud / distributed (serverless, object storage, autoscale)
```

### Distributed and Serverless Scaling

Chroma Cloud separates **compute** from **storage**: durable data lives in **object storage**, while compute **auto-scales** with query/write load and a distributed cache keeps hot data fast. This enables billion-scale collections without provisioning fixed servers and removes the single-node RAM ceiling.

### Benchmarking Your Own Workload

```python
import time

def bench(collection, queries, k=5, ef=None):
    if ef is not None:
        collection.modify(configuration={"hnsw": {"ef_search": ef}})
    t0 = time.perf_counter()
    for q in queries:
        collection.query(query_texts=[q], n_results=k,
                         include=["distances"])
    dt = time.perf_counter() - t0
    return dt / len(queries)   # avg seconds per query
```

Measure latency vs recall as you vary `ef_search`, `n_results`, and host size on *your* data — synthetic benchmarks rarely match production.

### Key Takeaways

- The **Rust 1.x core** delivers ~4x throughput and enables large-scale workloads.
- **RAM to hold the HNSW index** is the dominant performance factor.
- Tune `ef_search`, `n_results`, and `include`; batch queries and writes.
- Choose the smallest embedding dimensionality that meets quality goals.
- Scale vertically on a server, then to **Chroma Cloud / distributed** (decoupled compute + object storage) for elastic, billion-scale workloads.
