# Vespa
## 1. Introduction And Fundamentals

Vespa (vespa.ai) is an **open-source big-data serving engine** built to store, search, organize, infer over, and rank large datasets in real time and at scale. Originating at Yahoo! and open-sourced in 2017, Vespa powers production workloads serving hundreds of thousands of queries per second over billions of documents with millisecond latencies. It unifies three capabilities that are usually split across separate systems: **text search**, **vector / approximate nearest neighbor (ANN) search**, and **machine-learned ranking** — all over data that can be written and read continuously.

### What Problem Does Vespa Solve?

Modern applications need to *serve* computation over data, not just store it. A recommendation feed, a RAG pipeline, a personalized e-commerce search, or an ad-targeting system must evaluate complex ranking logic — often including neural models — against a constantly-changing corpus, and return results in tens of milliseconds. Vespa does this by pushing computation **to the data**: every content node ranks its own local share of documents in parallel, and only the top candidates are merged centrally.

### Core Concepts

| Concept | Description |
|---------|-------------|
| **Application package** | A directory (deployable unit) describing your whole system: schemas, services, components, models. |
| **Schema (`.sd`)** | Defines a document type, its fields, indexing, and rank profiles. |
| **Document** | A unit of data conforming to a schema, identified by a document ID. |
| **Container cluster** | Stateless Java (JDisc) cluster handling query/feed entry, processing, and ranking's global phase. |
| **Content cluster** | Stateful C++ cluster (proton) storing, indexing, and locally ranking data. |
| **Rank profile** | A named ranking configuration: math expressions, features, ML models, and phases. |
| **Tensor** | Vespa's first-class multidimensional data type used for embeddings and ML. |

### A Minimal Mental Model

```
        Feed / Query
             |
   +---------v----------+        stateless, Java/JDisc
   |  Container cluster | <----- searchers, document processors,
   |  (stateless)       |        embedders, global-phase ranking
   +---------+----------+
             |  scatter / gather
   +---------v----------+        stateful, C++/proton
   |  Content cluster   | <----- storage, inverted index, attributes,
   |  (stateful)        |        HNSW, per-node first/second phase ranking
   +--------------------+
```

A query is dispatched from a container node to **all** content nodes (or groups). Each content node matches and ranks its local documents, returns its best hits, and the container merges them — optionally re-ranking the global top set with an expensive model.

### Why Vespa Over Alternatives?

- **True hybrid retrieval**: lexical (BM25), semantic (vectors), and structured filters in a *single* query and a *single* ranking expression — no client-side fusion of two systems.
- **Computation near data**: ML inference (ONNX), tensor math, and embedders run on the cluster, scaling horizontally with the corpus.
- **Real-time writes**: partial updates and new documents are queryable within milliseconds; no batch reindex cycles.
- **Automatic elasticity**: adding/removing nodes triggers background, minimal-movement redistribution (CRUSH-variant algorithm).
- **Production maturity**: redundancy, consistency, graceful degradation, and rich metrics are built in.

### A First Schema

```
schema product {
    document product {
        field title type string {
            indexing: summary | index
            index: enable-bm25
        }
        field price type float {
            indexing: summary | attribute
        }
        field embedding type tensor<float>(x[384]) {
            indexing: attribute | index
            attribute { distance-metric: angular }
        }
    }

    rank-profile hybrid {
        inputs { query(q) tensor<float>(x[384]) }
        first-phase {
            expression: bm25(title) + closeness(field, embedding)
        }
    }
}
```

### A First Query (YQL)

```sql
select * from product
where userQuery() or ({targetHits:10}nearestNeighbor(embedding, q))
```

### Deployment Surfaces

Vespa runs three ways: a **single Docker container** (laptop/dev), **self-hosted multi-node clusters** (your own hardware/k8s), and **Vespa Cloud** (fully managed, mTLS-secured, auto-scaling). The same application package deploys to all three.

### When To Use Vespa

Reach for Vespa when you need *serving* (low-latency, high-QPS reads with ranking) over *large, mutable* data, especially when combining text + vectors + ML. It is not a transactional OLTP database, nor a batch analytics warehouse; it is a serving engine.

### Key Takeaways

- Vespa is an open big-data **serving engine** unifying text, vector, and ML-based ranking.
- The two runtime tiers are **stateless container clusters** and **stateful content clusters**.
- Everything is declared in an **application package**: schemas, `services.xml`, components, and models.
- Computation runs **next to the data** for horizontal scalability and real-time results.

### References

- Vespa Overview: https://docs.vespa.ai/en/learn/overview.html
- Architecture: https://vespa.ai/architecture/
- Vespa documentation home: https://docs.vespa.ai/
