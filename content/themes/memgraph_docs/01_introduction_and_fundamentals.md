# Memgraph
## 1. Introduction and Fundamentals

Memgraph is an **open-source, in-memory graph database** built for high-throughput, low-latency workloads on connected data. It speaks **openCypher** (Cypher), persists data with snapshots and write-ahead logs, and ships with **MAGE** (Memgraph Advanced Graph Extensions) for graph algorithms. Memgraph is designed to handle both **transactional (OLTP)** and **analytical (OLAP)** graph workloads in a single engine.

### What Is a Graph Database?

A **graph database** stores data as a network of entities and the relationships between them. Two structures form the foundation:

- **Nodes (vertices)** — entities such as a person, account, server, or product.
- **Relationships (edges)** — typed, directed connections between nodes, e.g. `(:Person)-[:FOLLOWS]->(:Person)`.

Both nodes and relationships can hold **properties** (key/value pairs) and nodes carry **labels** that group them into categories. This is the **labeled property graph (LPG)** model, the same model used by Neo4j and other Cypher databases.

Compared to relational databases, graph databases treat relationships as first-class citizens. There are no expensive runtime JOINs: a relationship is a direct pointer between two nodes, so traversals stay fast even as the graph grows. This makes graphs ideal for **deep, multi-hop queries**.

### Why Memgraph

| Property | Memgraph |
|----------|----------|
| Primary storage | In-memory (RAM-first) |
| Query language | openCypher + Bolt protocol |
| Workloads | Transactional + analytical in one engine |
| Algorithms | MAGE library (PageRank, community detection, paths, etc.) |
| Streaming | Native Kafka, Redpanda, and Pulsar consumers |
| Durability | Snapshots + write-ahead log (WAL) |
| Vector search | Built-in vector indexes (node and edge) since 3.0 / 3.4 |
| License | Memgraph Community (free, Apache-style) + Enterprise |

Because data lives in RAM, Memgraph delivers very low query latency and high write throughput. It is a strong fit for **real-time analytics**, **fraud detection**, **network and IT operations**, **recommendation engines**, **knowledge graphs**, and **GraphRAG** for LLM applications.

### Bolt Protocol Compatibility

Memgraph implements the **Bolt protocol**, the same wire protocol used by Neo4j. This means existing Bolt drivers work directly against Memgraph:

- Python — `neo4j` driver or `GQLAlchemy` (Memgraph's own OGM)
- JavaScript / TypeScript — `neo4j-driver`
- Java, Go, C#, Rust — official Bolt drivers

The default Bolt port is **7687**.

### A First Look at Cypher

Cypher uses **ASCII-art** patterns to describe graph structure. Parentheses are nodes, square brackets are relationships, and arrows indicate direction.

```cypher
// Create two people and a relationship between them
CREATE (a:Person {name: 'Ada', born: 1815})
CREATE (b:Person {name: 'Alan', born: 1912})
CREATE (a)-[:INSPIRED]->(b);

// Query: who did Ada inspire?
MATCH (a:Person {name: 'Ada'})-[:INSPIRED]->(target)
RETURN target.name AS inspired;
```

The pattern `(a)-[:INSPIRED]->(target)` reads naturally: match node `a`, follow an outgoing `INSPIRED` relationship, bind the other end to `target`.

### Connecting to Memgraph

The fastest way to try Memgraph is Docker. The image bundles Memgraph and MAGE:

```bash
docker run -p 7687:7687 -p 7444:7444 memgraph/memgraph-mage
```

Then connect with **mgconsole** (the built-in CLI) or **Memgraph Lab** (the visual UI):

```bash
# Open an interactive Cypher shell inside the running container
docker exec -it <container_id> mgconsole
```

A minimal Python connection using the official Bolt driver:

```python
from neo4j import GraphDatabase

driver = GraphDatabase.driver("bolt://localhost:7687", auth=("", ""))
with driver.session() as session:
    result = session.run("RETURN 'Hello, Memgraph' AS msg")
    print(result.single()["msg"])
driver.close()
```

By default, Community Edition starts with authentication disabled, so empty credentials work for local development.

### Core Concepts Glossary

- **Node** — a graph vertex with zero or more labels and properties.
- **Label** — a tag like `:Person` used to group nodes and target indexes.
- **Relationship** — a typed, directed edge with optional properties.
- **Property** — a typed key/value attached to a node or relationship.
- **Storage mode** — `IN_MEMORY_TRANSACTIONAL` (default), `IN_MEMORY_ANALYTICAL`, or `ON_DISK_TRANSACTIONAL`.
- **Query module** — a set of procedures (Python, C/C++, Rust) called with `CALL`.
- **MAGE** — the bundled algorithm library exposed as query modules.

### Memgraph in the Modern Stack

Recent releases (the 3.x line) added **vector search** so that graph relationships and semantic similarity live in a single store, making Memgraph a natural backend for **GraphRAG**. As of the 3.x series the MAGE algorithm library version tracks the Memgraph version, simplifying compatibility.

### Key Takeaways

- Memgraph is an **in-memory, Cypher-compatible graph database** for transactional and analytical workloads.
- It uses the **labeled property graph** model: nodes with labels, typed relationships, and properties.
- It is **Bolt-protocol compatible**, so standard Neo4j drivers connect to it on port **7687**.
- **Cypher** describes patterns with ASCII-art; `MATCH`, `CREATE`, and `RETURN` are the everyday clauses.
- **MAGE** provides ready-to-use graph algorithms; **vector search** supports AI/GraphRAG use cases.
- Docker with `memgraph/memgraph-mage` plus **Memgraph Lab** is the quickest way to get started.
