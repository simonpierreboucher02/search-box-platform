# ArangoDB
## 1. Introduction and Fundamentals

ArangoDB is a **native multi-model database** that combines three data models — **documents**, **graphs**, and **key-value** — in a single database core, all queryable through one declarative query language called **AQL** (ArangoDB Query Language). Instead of running separate systems for documents, relationships, and caching, you store everything in one engine and join across models in a single query. As of 2026, the current stable line is the **3.12.x** series (latest patch **3.12.9.2**, May 2026), available in a free **Community Edition** and a commercial **Enterprise Edition**.

### What "Native Multi-Model" Means

A multi-model database is not three databases stitched together. ArangoDB stores all data as **JSON documents** internally. A graph is simply a set of document collections (vertices) plus special **edge collections** that link them; key-value is just documents accessed by their primary key `_key`. Because all models share one storage engine, one query optimizer, and one transaction layer, you can mix them freely.

| Model | How it is represented | Typical access pattern |
|-------|----------------------|------------------------|
| **Document** | JSON document in a document collection | Lookup, filter, aggregate |
| **Key-Value** | Document keyed by `_key` | Direct `O(1)` lookup by key |
| **Graph** | Vertex collections + edge collections | Traversals, shortest path |

### Core Concepts and Terminology

- **Database**: A logical namespace. The default database is `_system`; you should create application-specific databases rather than using `_system`.
- **Collection**: A group of documents, analogous to a table. Two types exist: **document collections** and **edge collections**.
- **Document**: A JSON object. Every document automatically receives three system attributes:
  - `_key` — unique within its collection (you may supply it or let ArangoDB generate it)
  - `_id` — the fully-qualified identifier in the form `collection/_key`
  - `_rev` — a revision token used for optimistic concurrency control
- **Edge**: A special document in an edge collection that additionally has `_from` and `_to` attributes pointing to vertex `_id` values.
- **Index**: Structures (primary, persistent, geo, TTL, inverted, etc.) that speed up queries.
- **Foxx**: A built-in JavaScript microservice framework that runs custom REST APIs directly inside the database.

### A First Look at the Data

A document in a `users` collection looks like this:

```json
{
  "_key": "alice",
  "_id": "users/alice",
  "_rev": "_g8aBc1A---",
  "name": "Alice",
  "age": 31,
  "roles": ["admin", "editor"]
}
```

An edge connecting two users in a `friendships` edge collection:

```json
{
  "_key": "1001",
  "_id": "friendships/1001",
  "_from": "users/alice",
  "_to": "users/bob",
  "since": 2021
}
```

### Your First AQL Queries

AQL is declarative and SQL-like but built for JSON and graphs. Keywords are case-insensitive. The fundamental operation is `FOR ... RETURN`:

```aql
// Return all users older than 30, sorted by name
FOR u IN users
  FILTER u.age > 30
  SORT u.name ASC
  LIMIT 10
  RETURN { name: u.name, age: u.age }
```

Insert, update, and remove are also AQL operations:

```aql
INSERT { _key: "bob", name: "Bob", age: 28 } INTO users

UPDATE "bob" WITH { age: 29 } IN users

REMOVE "bob" IN users
```

A trivial graph traversal — find the direct friends of Alice:

```aql
FOR friend IN 1..1 OUTBOUND "users/alice" friendships
  RETURN friend.name
```

### When to Use ArangoDB

ArangoDB fits well when your data is naturally connected **and** document-shaped, and you want to avoid operating multiple specialized databases. Common use cases:

- **Knowledge graphs and GraphRAG** — combining graph traversals with vector and full-text search for AI/LLM retrieval pipelines.
- **Fraud detection and recommendation** — pattern matching over relationships.
- **Identity and access management** — hierarchical permission traversals.
- **Network/IT asset management** — dependency and impact analysis.
- **Catalogs and content** — flexible JSON documents with relationships.

It is less ideal when you need strict relational ACID across thousands of tables with heavy SQL analytics, or when a single specialized engine clearly dominates your one workload.

### Editions and Licensing

- **Community Edition** — free, includes documents, graphs, key-value, AQL, ArangoSearch full-text and vector search, and single-server plus basic cluster deployment. Distributed under the Business Source License (BSL 1.1), which converts to Apache 2.0 after a delay.
- **Enterprise Edition** — adds **SmartGraphs**, **EnterpriseGraphs**, **OneShard**, **SatelliteCollections**, **encryption at rest**, **auditing**, **Datacenter-to-Datacenter Replication (ArangoSync)**, and advanced query/security features.

### Interfaces and Drivers

You interact with ArangoDB through several channels:

- **arangosh** — the interactive JavaScript shell.
- **Web UI** — a browser admin dashboard served on port `8529`.
- **HTTP/REST API** — the underlying protocol all clients use.
- **Official drivers** — `arangojs` (JavaScript), `python-arango` (Python), `arangodb-java-driver`, `go-driver`, `arangors` (Rust), and more.

### Key Takeaways

- ArangoDB is a **native multi-model** database: documents, graphs, and key-value in one core, queried by **AQL**.
- All data is stored as **JSON**; graphs are document collections plus **edge collections** with `_from`/`_to`.
- Every document has system attributes `_key`, `_id`, and `_rev`.
- The current stable series is **3.12.x** (2026), offered as **Community** and **Enterprise** editions.
- Choose ArangoDB when your data is both connected and document-shaped and you want to consolidate multiple database types into one system.
