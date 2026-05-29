# JanusGraph
## 2. Architecture: TinkerPop and Pluggable Backends

JanusGraph's architecture is best understood as **three cooperating layers** plus the **Apache TinkerPop** framework that defines its API surface. This chapter explains the request path of a Gremlin query from client to disk, the role of TinkerPop, and how the pluggable storage and index adapters work.

### The Three Layers

```
+--------------------------------------------------------------+
|  Application Layer                                            |
|  - Embedded JVM app (JanusGraphFactory)                       |
|  - Remote client via Gremlin Server (WebSocket / HTTP)        |
+--------------------------------------------------------------+
|  JanusGraph Core                                              |
|  - Graph serialization & data modeling                       |
|  - Schema management (labels, keys, indexes)                  |
|  - Transaction management                                     |
|  - Query/traversal execution & optimization (strategies)     |
+--------------------------------------------------------------+
|  Storage & Indexing Adapters (pluggable)                     |
|   Storage: Cassandra | HBase | BigTable | ScyllaDB | BerkeleyDB |
|   Index:   Elasticsearch | Solr | Lucene                     |
+--------------------------------------------------------------+
```

1. **Application layer** — code either embeds JanusGraph in-process or connects remotely to **JanusGraph Server** (a packaging of the TinkerPop **Gremlin Server**).
2. **JanusGraph Core** — handles compact graph serialization, schema, transactions, and turns Gremlin traversals into backend read/write operations.
3. **Storage & Indexing adapters** — modular interfaces that translate JanusGraph's internal operations into the API calls of the chosen external systems.

### Apache TinkerPop's Role

JanusGraph does **not** define its own query language. It implements **Apache TinkerPop** (1.1.x ships with **TinkerPop 3.7.3**), which provides:

- **Gremlin** — the traversal language (Groovy, Java, Python, JavaScript, .NET drivers).
- **The `Graph`/`GraphTraversalSource` API** — `graph`, `g = graph.traversal()`.
- **Traversal strategies** — pluggable optimizers. JanusGraph registers its own strategies (e.g., index selection, step folding, multi-query batching) that rewrite traversals to push work down to the backends.
- **Gremlin Server** — the network endpoint; **Gremlin OLAP** via `SparkGraphComputer` / `HadoopGraph` for analytics.

```groovy
// TinkerPop entry points are identical regardless of backend
graph = JanusGraphFactory.open('conf/janusgraph-cql-es.properties')
g = traversal().withRemote('conf/remote-graph.properties') // remote variant
```

### How Data Is Mapped to Storage

JanusGraph stores the entire graph in a single **adjacency-list** representation on top of an ordered key/column store (the "BigTable" data model that Cassandra, HBase, BigTable, and ScyllaDB all share):

- Each **vertex** is a **row**, keyed by its 64-bit vertex ID.
- The vertex's **properties and incident edges** are stored as **columns** in that row, sorted by an internal sort key.
- This layout makes "get a vertex and all its edges" a **single sequential row read** — the core reason graph traversals are fast.

BerkeleyDB uses the same logical model but as a single-node, embedded, **ordered B-tree** key/value store, providing **ACID** semantics for development and small deployments.

### How Data Is Mapped to Indexes

The storage backend alone can only answer queries that start from a known vertex ID or a **composite index** lookup. To support **full-text, geo, numeric-range, and ad-hoc** queries, JanusGraph mirrors selected property values into an **indexing backend**:

- **Composite indexes** live in the **storage backend** (fast equality lookups on one or more keys).
- **Mixed indexes** live in the **indexing backend** (Elasticsearch/Solr/Lucene) and support rich predicates.

Writes are dual-written: a mutation updates the storage backend and, transactionally where possible, the relevant index entries.

### The Request Path of a Query

1. Client submits a Gremlin traversal to JanusGraph Server (or in-process).
2. TinkerPop compiles it into a chain of **steps**.
3. JanusGraph **traversal strategies** rewrite it — choosing an index, batching multi-vertex fetches, folding `has()` filters.
4. Index steps hit the **index backend**; the returned IDs are resolved against the **storage backend**.
5. Results stream back, materialized lazily, inside a **transaction**.

### Configuration Drives the Architecture

The backend wiring is purely **configuration**. A properties file selects storage and index backends:

```properties
# Storage backend selection
storage.backend=cql
storage.hostname=127.0.0.1
storage.cql.keyspace=janusgraph

# Index backend selection (named "search")
index.search.backend=elasticsearch
index.search.hostname=127.0.0.1
index.search.elasticsearch.client-only=true
```

Because backends are named (`index.search.*`), JanusGraph supports **multiple index backends simultaneously** — e.g., one Elasticsearch and one Solr backend in the same graph.

### JanusGraph Server vs Embedded

| Aspect            | Embedded                         | JanusGraph Server (remote)              |
|-------------------|----------------------------------|-----------------------------------------|
| Latency           | Lowest (same JVM)                | Network hop                             |
| Clients           | One JVM app                      | Many, multi-language drivers            |
| Scaling           | App + graph scale together       | Scale server nodes independently        |
| Typical use       | Batch jobs, single service       | Microservices, shared graph platform    |

JanusGraph Server is configured via a **YAML** file (e.g., `gremlin-server.yaml`) that references a graph properties file and binds a `GremlinExecutor` with serializers (GraphBinary/GraphSON).

### OLTP vs OLAP

- **OLTP** — low-latency, traversal-style queries from a starting set of vertices. The default mode.
- **OLAP** — whole-graph analytics (PageRank, connected components) executed with `SparkGraphComputer` over `HadoopGraph`, reading the storage backend in bulk. Use OLAP offline; never run unbounded full scans as OLTP.

### Key Takeaways

- JanusGraph has **three layers** (application, core, adapters) and implements **Apache TinkerPop 3.7.x**.
- **TinkerPop provides Gremlin, the API, traversal strategies, and Gremlin Server**; JanusGraph adds its own strategies for index selection and batching.
- The graph is stored as a single **adjacency-list** over an ordered key/column model, so "vertex + its edges" is one row read.
- **Composite indexes** live in storage; **mixed indexes** live in the index backend for full-text/geo/range queries.
- Backends are chosen entirely through **configuration**, and **multiple named index backends** can coexist.
- Use **embedded** for lowest latency, **JanusGraph Server** for shared multi-client access, and **Gremlin OLAP** for offline analytics.
