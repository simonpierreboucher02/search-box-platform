# TigerGraph
## 1. Introduction and Fundamentals

TigerGraph is a **distributed, native parallel graph database** designed for real-time analytics on massive, deeply connected datasets. It pairs a purpose-built graph storage engine with a high-level, SQL-like query language called **GSQL**, enabling traversals that span many hops across billions of vertices and edges with low latency.

### What Is a Graph Database?

A graph database stores data as **vertices** (also called nodes) and **edges** (relationships). Unlike relational databases, where relationships are computed at query time through expensive JOIN operations, a graph database stores relationships as first-class citizens. This makes multi-hop traversals (e.g., "friends of friends of friends") dramatically faster.

- **Vertex**: an entity such as a Person, Account, Product, or Transaction.
- **Edge**: a typed, optionally directed relationship such as `Friendship`, `Purchased`, or `Transferred_To`.
- **Attributes**: properties attached to vertices and edges (e.g., `age INT`, `amount DOUBLE`).

### Why "Native" and "Parallel" Matter

TigerGraph describes itself as a **Native Parallel Graph (NPG)**. Three terms define this positioning:

| Term | Meaning |
|------|---------|
| **Native** | Storage and computation are purpose-built for graphs. Vertices/edges are stored physically as a graph, not emulated on top of tables or documents. |
| **Parallel** | The engine is built for **Massively Parallel Processing (MPP)**. Both storage and query computation are distributed and run in parallel across cores and machines. |
| **Deep Link Analytics** | TigerGraph is optimized for traversals of 3, 6, 10+ hops in real time, where many alternatives degrade quickly past 2-3 hops. |

### Core Concepts

- **Graph**: a named container holding a set of vertex types, edge types, and the data inside them. A TigerGraph instance can host **multiple graphs**.
- **Schema**: the DDL definition of vertex types, edge types, and their attributes. TigerGraph is **schema-first** (you define structure before loading data).
- **GSQL**: a Turing-complete query language that combines SQL-like syntax with graph traversal and **accumulators** (parallel aggregation variables).
- **Accumulators**: a signature TigerGraph feature; runtime variables that gather results in parallel during graph traversal (covered in depth in chapter 7).

### A First Look at GSQL

The following defines a tiny social graph, loads nothing yet, and shows the shape of the language:

```sql
# Define vertex and edge types
CREATE VERTEX Person (PRIMARY_ID name STRING, age INT, gender STRING)
CREATE UNDIRECTED EDGE Friendship (FROM Person, TO Person, connect_day DATETIME)

# Assemble them into a graph
CREATE GRAPH Social (Person, Friendship)
```

A simple query that counts each person's friends, using a vertex-attached accumulator:

```sql
USE GRAPH Social

CREATE QUERY friendCount() FOR GRAPH Social {
  SumAccum<INT> @numFriends;   # vertex-local accumulator

  Start = {Person.*};          # seed set: all Person vertices
  Result =
    SELECT s
    FROM   Start:s -(Friendship:e)- Person:t
    ACCUM  s.@numFriends += 1; # runs in parallel over all matches

  PRINT Result;
}
INSTALL QUERY friendCount
RUN QUERY friendCount()
```

### Where TigerGraph Fits

TigerGraph is used where relationships are the analytical product, not an afterthought:

- **Fraud detection**: ring detection, money-laundering paths, mule accounts.
- **Recommendation engines**: collaborative filtering over user-item graphs.
- **Customer 360 / entity resolution**: unifying records across sources.
- **Supply chain and network analysis**: dependency and risk propagation.
- **Knowledge graphs and GenAI/RAG**: graph-grounded retrieval; v4.2+ adds native **vector search (TigerVector)** for hybrid graph + semantic queries.

### Editions and Access

- **TigerGraph DB (self-managed)**: install on Linux, bare metal, VMs, or Kubernetes.
- **TigerGraph Savanna**: the cloud-native managed Graph-as-a-Service offering (successor to the earlier TigerGraph Cloud), available at `tgcloud.io`, with independent scaling of compute and storage.
- **GraphStudio / Insights**: visual, browser-based tools for schema design, loading, exploration, and dashboards.

### Property Graph vs. RDF

TigerGraph uses the **labeled property graph (LPG)** model: vertices and edges carry **typed attributes** directly. This differs from the **RDF triple** model (subject-predicate-object) used by some semantic databases. The LPG model keeps related facts together on a vertex or edge, which suits analytical traversals and accumulator-based computation. GSQL's pattern matching also supports expressive multi-hop and variable-length path queries comparable in power to SPARQL while remaining procedural and parallel.

### The TigerGraph Toolchain at a Glance

| Tool | Role |
|------|------|
| **GSQL shell / Editor** | Author schema, loading jobs, and queries. |
| **GraphStudio** | Visual schema design, data mapping, and exploration. |
| **Insights** | Dashboards and no-code graph applications. |
| **RESTPP** | Serves installed queries and built-ins as REST endpoints. |
| **pyTigerGraph** | Python client/SDK for app and ML integration. |
| **GDS Library** | 55+ in-database graph data science algorithms. |

### How TigerGraph Compares

| Capability | TigerGraph | Typical RDBMS | Many graph DBs |
|------------|-----------|---------------|----------------|
| Native graph storage | Yes | No (tables) | Sometimes |
| Distributed MPP by default | Yes | Varies | Often single-node |
| Deep multi-hop (6-10+) real time | Yes | Poor | Degrades |
| Parallel accumulators in query lang | Yes (GSQL) | No | Rare |
| In-database graph data science library | 55+ algorithms | No | Varies |

### Key Takeaways

- TigerGraph is a **native, distributed, parallel (MPP)** graph database optimized for **deep-link, multi-hop analytics** in real time.
- Data is modeled as **vertices**, **edges**, and **attributes** under a schema-first model; an instance can hold **multiple graphs**.
- **GSQL** is a Turing-complete, SQL-like query language whose distinctive feature is **accumulators** for parallel aggregation.
- It is consumed either **self-managed** (TigerGraph DB) or as the managed cloud service **TigerGraph Savanna**.
- Common use cases include **fraud detection, recommendations, entity resolution, knowledge graphs, and GenAI/RAG** with native vector search.
