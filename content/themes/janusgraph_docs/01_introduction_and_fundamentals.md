# JanusGraph
## 1. Introduction and Fundamentals

JanusGraph is an **open-source, distributed graph database** optimized for storing and querying graphs containing hundreds of billions of vertices and edges spread across a multi-machine cluster. It is a Linux Foundation project, governed under a vendor-neutral model, and is the spiritual successor to the now-defunct **Titan** graph database. JanusGraph implements the **Apache TinkerPop** graph computing framework, which means it speaks the **Gremlin** graph traversal language natively.

This document establishes the conceptual foundation: what a property graph is, where JanusGraph fits, and why its pluggable architecture matters.

### What Is a Property Graph?

JanusGraph stores data in the **property graph model**, which has four primitives:

- **Vertex** — a node/entity (e.g., a person, a product, an account).
- **Edge** — a directed, labeled relationship connecting two vertices (e.g., `knows`, `purchased`).
- **Property** — a key/value pair attached to a vertex or an edge (e.g., `name="alice"`, `since=2021`).
- **Label** — a type tag for vertices (`person`) and a required name for every edge (`knows`).

Unlike relational databases, relationships are **first-class citizens**: traversing an edge is a constant-time pointer hop rather than a join. This makes graph databases ideal for **deeply connected** queries (multi-hop traversals, pathfinding, recommendation, fraud rings, knowledge graphs).

```
(alice:person {age:30}) --[knows {since:2020}]--> (bob:person {age:25})
```

### Why JanusGraph?

JanusGraph's defining trait is that it is **not a monolithic storage engine**. It is a graph abstraction layer that delegates persistence and search to external, **pluggable backends**:

| Concern            | JanusGraph provides              | You plug in                                  |
|--------------------|----------------------------------|----------------------------------------------|
| Graph model        | Serialization, schema, traversal | —                                            |
| **Storage**        | Adapter interface                | Cassandra, HBase, BigTable, ScyllaDB, BerkeleyDB |
| **Indexing**       | Adapter interface                | Elasticsearch, Solr, Lucene                  |
| **Query language** | Gremlin (via TinkerPop)          | —                                            |

This separation lets you scale storage horizontally (Cassandra/ScyllaDB), align with an existing Hadoop ecosystem (HBase), run fully managed (BigTable), or run embedded on a single node (BerkeleyDB) — all without changing your application code.

### Core Capabilities

- **Elastic, linear scalability** for a growing graph and concurrent transaction load.
- **Data distribution and replication** for performance and fault tolerance, inherited from the storage backend.
- **ACID transactions** (with BerkeleyDB) or **eventual consistency** (with Cassandra), depending on the backend's guarantees.
- **Full-text, geo, numeric-range search** via mixed indexes on the indexing backend.
- Native **Gremlin (OLTP)** queries and **Gremlin OLAP** analytics via Apache Spark / Hadoop.
- A **TinkerPop-compatible server** (JanusGraph Server) exposing WebSocket and HTTP via the Gremlin Server.

### A First Look at Gremlin

JanusGraph is queried with Gremlin. Once you have a traversal source `g`, the API is fluent and functional:

```groovy
// Open the graph and get a traversal source
graph = JanusGraphFactory.open('conf/janusgraph-berkeleyje-lucene.properties')
g = graph.traversal()

// Add data
alice = g.addV('person').property('name','alice').property('age',30).next()
bob   = g.addV('person').property('name','bob').property('age',25).next()
g.addE('knows').from(alice).to(bob).property('since',2020).iterate()
graph.tx().commit()

// Query: who does alice know?
g.V().has('person','name','alice').out('knows').values('name').toList()
// ==> [bob]
```

### Versions and Compatibility (2026)

The current major line is **JanusGraph 1.x**. Key release facts:

- **1.0.0** (Oct 2023) — upgraded to **TinkerPop 3.7**, added **Cassandra 4** support, official **Java 11** support, Log4j2.
- **1.1.0** (Nov 2024) — **TinkerPop 3.7.3**, composite-index vertex-property inlining, **JSON schema definition**, batch-query optimizations (including `drop()`), lazy relation loading.

Verified backend compatibility for the 1.1 line includes **Cassandra 3.11/4.0**, **HBase 2.6**, **ScyllaDB 6.2**, **BerkeleyJE 7.5**, **Elasticsearch 6/7/8 (7.17.8 bundled)**, **Solr 8.11**, and **Lucene 8.11**. Runtime targets are **Java 8 and 11**.

> Always check the official changelog for your exact patch version before pinning backend versions in production.

### When to Use (and Not Use) JanusGraph

**Good fits:** knowledge graphs, identity/entity resolution, fraud detection, recommendation engines, network/IT topology, and any workload dominated by multi-hop relationship traversals over very large datasets.

**Poorer fits:** purely tabular analytics, simple key/value lookups, or small graphs where an embedded library (or even a relational DB) is simpler. JanusGraph's operational footprint (a storage cluster + an index cluster + JanusGraph nodes) is justified by scale and connectedness, not by small datasets.

### Deployment Shapes

1. **Embedded** — your JVM application opens the graph directly via `JanusGraphFactory`. Lowest latency, tightest coupling.
2. **Server (remote)** — applications connect to **JanusGraph Server** over Gremlin's WebSocket/HTTP protocol using a language driver. Decoupled and the most common production pattern.

### Key Takeaways

- JanusGraph is a **distributed property-graph database** built on **Apache TinkerPop** and queried with **Gremlin**.
- Its architecture is **pluggable**: it supplies the graph engine while **storage** (Cassandra, HBase, BigTable, ScyllaDB, BerkeleyDB) and **indexing** (Elasticsearch, Solr, Lucene) are external backends.
- The property graph model treats **vertices, edges, properties, and labels** as first-class, making multi-hop traversals fast.
- Use it for **large, deeply connected** datasets; the current line is **1.x** (TinkerPop 3.7.x, Java 8/11).
- Deploy **embedded** for lowest latency or via **JanusGraph Server** for decoupled, multi-client access.
