# ScyllaDB
## 1. Introduction & Fundamentals

ScyllaDB is a high-performance, distributed **wide-column NoSQL database** written in **C++** on top of the **Seastar** asynchronous framework. It is designed as a drop-in, API-compatible replacement for **Apache Cassandra** (CQL) and **Amazon DynamoDB** (via the Alternator API), while delivering dramatically higher throughput and lower, more predictable latency on the same hardware.

This first chapter establishes the vocabulary, the data model, and the design philosophy you need before diving into architecture and operations.

### What Problem Does ScyllaDB Solve?

Traditional JVM-based databases like Cassandra suffer from **garbage collection pauses**, lock contention across cores, and inefficient page-cache usage. ScyllaDB was built from scratch to eliminate these bottlenecks:

- **No JVM, no GC pauses** — predictable p99/p999 latencies.
- **Shard-per-core** design — each CPU core owns a slice of data and runs without locks.
- **Own cache and I/O scheduler** — bypasses the OS page cache for tighter control.
- **Self-tuning** — automatically adapts to available CPU, RAM, and disk.

The result: a single ScyllaDB node frequently replaces several Cassandra nodes, lowering infrastructure cost and operational complexity.

### The Wide-Column Data Model

ScyllaDB stores data in **keyspaces** (analogous to databases/schemas) that contain **tables**. Each table is a collection of **partitions**, and each partition contains one or more **rows**. The model is best understood as a distributed, sorted, multi-dimensional map:

```
Keyspace
 └── Table
      └── Partition (identified by the partition key)
           └── Rows (sorted by clustering columns)
                └── Columns (regular + static)
```

Unlike a relational database, ScyllaDB is **query-first**: you design tables around the queries you must serve, often duplicating (denormalizing) data into multiple tables. There are no expensive cross-partition JOINs in the hot path.

### Keyspaces, Tables, and Primary Keys

A **primary key** has two parts:

- The **partition key** — determines which node(s) store the data.
- The **clustering key** (optional) — determines the sort order of rows *within* a partition.

```cql
-- Create a keyspace with tablet-based replication (default in modern ScyllaDB)
CREATE KEYSPACE store
  WITH replication = {
    'class': 'NetworkTopologyStrategy',
    'replication_factor': 3
  };

USE store;

-- A table whose partition key is user_id and clustering key is order_ts
CREATE TABLE orders (
    user_id     uuid,
    order_ts    timestamp,
    order_id    uuid,
    amount      decimal,
    status      text,
    PRIMARY KEY (user_id, order_ts)
) WITH CLUSTERING ORDER BY (order_ts DESC);
```

In the example above, `user_id` is the partition key and `order_ts` is the clustering key. All orders for a user live together on the same replicas and are stored newest-first.

### CQL: The Primary Interface

**CQL (Cassandra Query Language)** is ScyllaDB's primary query language. It looks SQL-like but maps directly to the wide-column model. You typically interact through `cqlsh`:

```bash
# Connect to a node
cqlsh 127.0.0.1 9042

# Or with authentication
cqlsh 127.0.0.1 9042 -u cassandra -p cassandra
```

```cql
INSERT INTO orders (user_id, order_ts, order_id, amount, status)
VALUES (uuid(), toTimestamp(now()), uuid(), 49.99, 'PAID');

SELECT order_id, amount, status
FROM orders
WHERE user_id = 8d8c... AND order_ts > '2026-01-01';
```

### API Compatibility

| API            | Compatible With         | Port (default) | Notes                                   |
|----------------|-------------------------|----------------|-----------------------------------------|
| CQL            | Apache Cassandra        | 9042           | Use existing Cassandra drivers          |
| Alternator     | Amazon DynamoDB         | 8000 / 8043    | HTTP/HTTPS, AWS SDK compatible          |
| Thrift         | Legacy Cassandra        | 9160           | Deprecated, avoid for new work          |

Because ScyllaDB speaks the Cassandra wire protocol, you reuse existing **drivers** (Java, Python, Go, Rust, Node.js). ScyllaDB also ships **shard-aware drivers** that route requests directly to the owning core for extra performance.

### Editions and Licensing (2026)

- **ScyllaDB** — the current unified release line (e.g., **2025.4**, announced January 2026). Since **2025.1**, ScyllaDB is **source-available**, consolidating the formerly separate Open Source and Enterprise editions into one production-ready line with STS (Short Term Support) and LTS (Long Term Support) tracks.
- **ScyllaDB Cloud** — fully managed DBaaS, including **ScyllaDB X Cloud** for elastic, tablet-driven scaling.

### Where ScyllaDB Fits

ScyllaDB excels at **high-throughput, low-latency** workloads with large data volumes:

- Real-time personalization and recommendation engines
- Time-series, IoT, and event/clickstream data
- Messaging, feeds, and social graphs
- Caching-layer replacement (durable, queryable)
- DynamoDB migration targets seeking lower cost

It is **not** a general-purpose relational database, an OLAP warehouse, or a system for ad-hoc multi-table JOINs.

### Key Takeaways

- ScyllaDB is a C++/Seastar, Cassandra- and DynamoDB-compatible wide-column NoSQL database with no JVM and no GC pauses.
- The data model is keyspace → table → partition → rows, driven by a **primary key** split into a **partition key** (placement) and **clustering key** (in-partition order).
- **CQL** is the main interface; the **Alternator** API provides DynamoDB compatibility.
- Design **query-first** and denormalize; there are no hot-path JOINs.
- Since 2025.1, ScyllaDB is a single source-available product line; **2025.4** (Jan 2026) is the current STS release.
