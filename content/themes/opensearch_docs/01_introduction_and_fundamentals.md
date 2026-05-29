# OpenSearch
## 1. Introduction and Fundamentals

OpenSearch is an open-source, distributed **search and analytics engine** built on Apache Lucene. It is community-driven, licensed under the **Apache License 2.0**, and governed by the **OpenSearch Software Foundation** (a Linux Foundation project as of 2024). It provides full-text search, real-time analytics, log analytics, vector/semantic search, and observability in a single platform, paired with **OpenSearch Dashboards** for visualization.

### Origin and History

OpenSearch was created in **2021** as a fork of Elasticsearch 7.10.2 and Kibana 7.10.2, after Elastic changed its licensing from Apache 2.0 to the dual SSPL/Elastic License. The fork preserved a permissive, fully open-source path. Key milestones:

- **1.0** (July 2021) — first general availability release.
- **2.0** (May 2022) — major feature line; introduced search pipelines, improved k-NN.
- **3.0** (May 2025) — Lucene 10, JDK 21+, gRPC transport, removal of deprecated NMSLIB engine.
- **3.5 / 3.6** (early–mid 2026) — agentic conversation memory, expanded observability, ongoing GenAI/vector enhancements.

A new minor version targets release roughly **every 8 weeks**.

### What OpenSearch Is Used For

| Use Case | Description |
|----------|-------------|
| **Full-text search** | Application and website search, e-commerce catalog search, document search |
| **Log analytics** | Centralized logging, the classic ELK-style stack replacement |
| **Observability** | Metrics, traces, and logs with the Observability plugin |
| **Security analytics (SIEM)** | Threat detection, correlation rules, alerting |
| **Vector / semantic search** | k-NN, neural search, retrieval-augmented generation (RAG) |

### The OpenSearch Project Family

- **OpenSearch** — the engine (the search/storage/query core).
- **OpenSearch Dashboards** — the web UI (forked from Kibana) for visualizations, Discover, Dev Tools, and plugin management.
- **Data Prepper** — server-side data collector/transformer for traces and logs.
- **Clients** — official language clients for Python, Java, JavaScript, Go, Ruby, .NET, PHP, Rust.
- **Plugins** — bundled by default: Security, Alerting, Anomaly Detection, k-NN, ML Commons, Neural Search, Index Management (ISM), SQL/PPL, Observability, and more.

### Core Concepts at a Glance

- **Document** — the basic unit of information, a JSON object stored in an index.
- **Index** — a collection of documents with similar characteristics (analogous to a table).
- **Field** — a key/value pair within a document; typed via mappings.
- **Mapping** — the schema definition describing field types and how they are indexed.
- **Shard** — a horizontal partition of an index; each shard is a full Lucene index.
- **Node** — a single running OpenSearch server.
- **Cluster** — a collection of nodes working together.

### The REST API

OpenSearch is driven by a **RESTful HTTP API**. Everything — indexing, searching, cluster admin — happens over HTTP with JSON bodies. The default port is **9200** (HTTP) and **9300** (node-to-node transport).

```bash
# Check that the cluster is up (security enabled defaults to HTTPS + basic auth)
curl -k -u admin:<password> https://localhost:9200

# Response includes version and Lucene info
{
  "name" : "opensearch-node1",
  "cluster_name" : "opensearch-cluster",
  "version" : {
    "distribution" : "opensearch",
    "number" : "3.6.0",
    "lucene_version" : "10.1.0"
  },
  "tagline" : "The OpenSearch Project: https://opensearch.org/"
}
```

### Your First Document

Indexing a document is a single `PUT` or `POST`. OpenSearch will auto-create the index and infer a mapping if one does not exist (dynamic mapping).

```json
PUT /movies/_doc/1
{
  "title": "The Matrix",
  "year": 1999,
  "genres": ["Action", "Sci-Fi"],
  "rating": 8.7
}
```

Retrieve it by ID:

```json
GET /movies/_doc/1
```

Search across the index:

```json
GET /movies/_search
{
  "query": {
    "match": { "title": "matrix" }
  }
}
```

### OpenSearch vs. Elasticsearch

While the projects share a common ancestor, they have diverged significantly since 2021. OpenSearch differentiates with **all features free and open source** (security, alerting, ML, k-NN are included — no paid tier), a distinct plugin ecosystem, the **ML Commons / Neural Search** stack for GenAI, and **PPL** (Piped Processing Language). API compatibility with older Elasticsearch is partial; clients should use native OpenSearch clients.

### Inverted Index Fundamentals

Under the hood, full-text search relies on the **inverted index**: instead of mapping documents to the words they contain, Lucene maps each term to the list of documents containing it. Text is run through an **analyzer** (tokenizer + token filters) at index time and query time, producing normalized tokens that enable fast, relevance-scored matching using the **BM25** algorithm by default.

### Key Takeaways

- OpenSearch is an Apache 2.0, fully open-source distributed search and analytics engine forked from Elasticsearch in 2021.
- It bundles search, log analytics, observability, security analytics, and vector search with no paid tier.
- The latest line in 2026 is the **3.x** series (3.6 around May 2026), built on Lucene 10 and JDK 21+.
- Everything is driven by a REST/JSON API; the core data model is documents in indices, partitioned into shards.
- The inverted index plus BM25 scoring powers relevance-ranked full-text search.
