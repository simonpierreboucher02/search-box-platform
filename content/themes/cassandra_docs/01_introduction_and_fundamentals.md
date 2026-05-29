# Apache Cassandra
## 1. Introduction & Fundamentals

Apache Cassandra is an open-source, **distributed, wide-column NoSQL database** designed to handle large amounts of data across many commodity servers with **no single point of failure**. Originally created at Facebook (combining ideas from Amazon's **Dynamo** and Google's **Bigtable**) and open-sourced in 2008, it became a top-level Apache project in 2010. The current major line is **Cassandra 5.0**, which introduced Storage-Attached Indexing (SAI), native vector search, and the Unified Compaction Strategy.

### Why Cassandra Exists

Traditional relational databases scale vertically (bigger machines) and rely on a master node for writes, which creates bottlenecks and single points of failure. Cassandra was built for the opposite world: **horizontal scale-out**, **continuous availability**, and **geographic distribution** across data centers.

Cassandra targets workloads where you need:

- **Massive write throughput** (it is one of the fastest databases for writes).
- **Linear scalability** — double the nodes, roughly double the capacity and throughput.
- **High availability** with no master; every node is equal (a **peer-to-peer / masterless** design).
- **Multi-data-center and multi-region** replication out of the box.
- **Tunable consistency** — you choose the trade-off between consistency and latency per query.

### Core Design Principles

#### Masterless, Peer-to-Peer Architecture

Every node in a Cassandra cluster is identical. There is no leader, no primary, no config server. Any node can accept any read or write; the node you contact becomes the **coordinator** for that request and routes it to the nodes that own the data. If a node dies, clients simply talk to another node.

#### Shared-Nothing Distribution

A single logical database is spread across a cluster using a **consistent hashing** ring. Each node owns a range of **tokens**; the **partition key** of every row is hashed to determine which node(s) store it. This is covered in depth in topic 2.

#### Eventual & Tunable Consistency

Cassandra follows the **AP** side of the CAP theorem by default (favoring Availability and Partition tolerance), but consistency is **tunable per operation**. You can require a single replica to answer (`ONE`) for speed, or a majority (`QUORUM`) for strong guarantees.

#### Log-Structured Storage

Writes are **append-only**. They go to a **commit log** (durability) and an in-memory **memtable**, which is periodically flushed to immutable **SSTables** on disk. There are no in-place updates; this is what makes writes so fast. See topic 7.

### The Data Model in Brief

Cassandra is a **wide-column store**, sometimes described as a "partitioned row store." The hierarchy is:

| Concept | RDBMS Analogy | Notes |
|---------|---------------|-------|
| **Keyspace** | Database / schema | Top-level container; defines replication |
| **Table** | Table | A.k.a. column family in old terminology |
| **Partition** | (no direct analog) | Rows sharing a partition key, stored together |
| **Row** | Row | Identified by primary key |
| **Column** | Column | Typed; rows in a partition can differ |

The biggest mental shift from SQL: **you model tables around your queries, not around your entities**. Cassandra does not support joins, subqueries, or ad-hoc filtering. You **denormalize** and duplicate data so each query reads from exactly one partition.

### A First Look at CQL

Cassandra Query Language (**CQL**) looks deliberately like SQL to lower the learning curve, but the semantics differ. Here is a minimal end-to-end example using `cqlsh`, the interactive shell:

```sql
-- Create a keyspace (logical database) with replication
CREATE KEYSPACE store
  WITH replication = {
    'class': 'NetworkTopologyStrategy',
    'datacenter1': 3
  };

USE store;

-- Create a table modeled around a query: "get all orders for a customer"
CREATE TABLE orders_by_customer (
    customer_id uuid,
    order_id    timeuuid,
    total       decimal,
    status      text,
    PRIMARY KEY (customer_id, order_id)
) WITH CLUSTERING ORDER BY (order_id DESC);

-- Insert data
INSERT INTO orders_by_customer (customer_id, order_id, total, status)
VALUES (uuid(), now(), 49.99, 'SHIPPED');

-- Query: efficient because it reads a single partition
SELECT * FROM orders_by_customer
WHERE customer_id = 123e4567-e89b-12d3-a456-426614174000;
```

In the primary key `(customer_id, order_id)`, `customer_id` is the **partition key** (decides which node stores the data) and `order_id` is the **clustering column** (sorts rows inside the partition).

### When To Use Cassandra (and When Not To)

**Good fits:**

- Time-series data (IoT sensors, metrics, logs, event streams).
- Messaging, activity feeds, and notifications.
- Product catalogs, user profiles, personalization at scale.
- Write-heavy systems needing high availability across regions.
- AI/RAG vector stores (since 5.0, with SAI vector search).

**Poor fits:**

- Workloads needing **ACID transactions across many rows/tables**.
- Heavy **ad-hoc analytics**, joins, or aggregations (use Spark or a warehouse on top).
- Small datasets where a single PostgreSQL instance suffices — Cassandra's operational complexity is not worth it.
- Data with constantly changing query patterns you cannot anticipate.

### Cassandra vs. Relational Databases

| Feature | Cassandra | Relational DB |
|---------|-----------|---------------|
| Topology | Masterless, peer-to-peer | Usually primary/replica |
| Scaling | Horizontal, linear | Mostly vertical |
| Joins | None | Yes |
| Transactions | Limited (LWT, per-partition) | Full ACID |
| Consistency | Tunable (eventual → strong) | Strong by default |
| Schema | Flexible per row | Rigid |
| Best for | High write/availability at scale | Complex relational queries |

### Versions and Ecosystem

- **Cassandra 4.x** — virtual tables, audit logging, faster streaming, full-query logging; experimental SAI.
- **Cassandra 5.0** — production SAI, **vector search** (`vector<float, N>` type + ANN), **Unified Compaction Strategy (UCS)**, JDK 17 support, trie-based memtables/SSTables, dynamic data masking.
- **Drivers** — official DataStax drivers for Java, Python, Node.js, Go, C#, etc.
- **Tooling** — `nodetool` (cluster admin), `cqlsh` (CQL shell), `sstableloader` (bulk load), Reaper (repair), Medusa (backups), K8ssandra (Kubernetes).

### Key Takeaways

- Cassandra is a **masterless, distributed, wide-column NoSQL** database built for scale and availability.
- It descends from **Dynamo (distribution) + Bigtable (data model)**.
- The defining traits: **no single point of failure**, **linear horizontal scaling**, **tunable consistency**, and **fast append-only writes**.
- You **model around queries** and **denormalize**; there are no joins.
- **Cassandra 5.0** adds SAI, vector search, and Unified Compaction — making it viable as an AI/vector store.
- Use it for write-heavy, highly-available, geo-distributed workloads — not for ad-hoc analytics or cross-table transactions.
