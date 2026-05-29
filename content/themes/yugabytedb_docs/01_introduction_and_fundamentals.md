# YugabyteDB
## 1. Introduction & Fundamentals

YugabyteDB is an open-source, **cloud-native distributed SQL database** built for mission-critical applications that require horizontal scalability, resilience, and geo-distribution while preserving the familiar relational model. It combines the developer productivity of PostgreSQL with the linear scale-out and fault tolerance traditionally associated with NoSQL systems. The project is licensed under **Apache 2.0**, and as of early 2025 all formerly commercial enterprise features (distributed backups, encryption at rest, read replicas) are part of the open-source core.

### What Problem Does It Solve?

Traditional monolithic SQL databases (single-node PostgreSQL, MySQL, Oracle) struggle with three things at scale:

1. **Write scalability** — a single primary node caps write throughput.
2. **High availability** — failover is manual or slow, and split-brain risks exist.
3. **Geo-distribution** — replicating across regions while keeping strong consistency is hard.

YugabyteDB addresses all three by automatically **sharding** tables into **tablets**, replicating each tablet with the **Raft consensus protocol**, and exposing the cluster through wire-compatible APIs so existing application code largely "just works."

### Distributed SQL in a Nutshell

A **distributed SQL** database has these defining properties:

- **SQL API** with relational features (JOINs, foreign keys, transactions).
- **Automatic sharding & rebalancing** across nodes.
- **Strongly consistent, synchronous replication** for resilience.
- **Distributed ACID transactions** spanning multiple shards/nodes.
- **Horizontal scalability** — add nodes to grow throughput and storage.

YugabyteDB delivers all of these. It is a **CP system** (Consistent and Partition-tolerant in CAP terms) that defaults to strong consistency.

### The Two APIs

YugabyteDB exposes two independent query layers on top of one common storage engine (**DocDB**):

| API     | Compatible With        | Best For                                            |
|---------|------------------------|-----------------------------------------------------|
| **YSQL** | PostgreSQL (wire-compatible, PG 15 fork) | Relational OLTP, JOINs, referential integrity, global apps |
| **YCQL** | Apache Cassandra CQL   | Internet-scale OLTP/HTAP, high ingest, key-based access |

**Important:** the two APIs are isolated. Data written through YSQL is **not** visible through YCQL and vice versa, because each API uses its own keyspace/schema namespace within DocDB.

### Two-Layer Logical Architecture

Every YugabyteDB node runs the same software and participates in two logical layers:

- **Query layer** — parses SQL/CQL, plans queries, and routes requests to the nodes holding the relevant data. (Implemented by the **YB-TServer** process.)
- **Storage layer (DocDB)** — a transactional, document-oriented key-value store based on a customized **RocksDB**, responsible for persistence, replication, and consistency.

```
   Application
       |
   YSQL / YCQL  (query layer)
       |
   DocDB         (distributed document store: RocksDB + Raft + MVCC)
       |
   Local disk
```

### Key Components

- **YB-TServer (Tablet Server):** hosts tablets (shards), serves reads/writes, runs the query layer.
- **YB-Master:** manages cluster metadata, tablet assignment, load balancing, and automatic tablet splitting. It does not sit on the data path.
- **Tablet:** a horizontal shard of a table's data. Each table is auto-split into many tablets.
- **Raft group:** the set of tablet replicas (peers) for one tablet, which elect a leader and replicate writes consistently.

### A First Taste of YSQL

YugabyteDB ships with `ysqlsh`, a fork of PostgreSQL's `psql`. After starting a local single-node cluster with `yugabyted start`, connect and run standard SQL:

```sql
-- Connect: ysqlsh -h 127.0.0.1
CREATE TABLE users (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email      TEXT NOT NULL UNIQUE,
    full_name  TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

INSERT INTO users (email, full_name)
VALUES ('ada@example.com', 'Ada Lovelace');

SELECT id, email, created_at FROM users;
```

### A First Taste of YCQL

The `ycqlsh` shell speaks CQL:

```sql
CREATE KEYSPACE IF NOT EXISTS store;

CREATE TABLE store.products (
    product_id  UUID PRIMARY KEY,
    name        TEXT,
    price       DECIMAL,
    tags        SET<TEXT>
);

INSERT INTO store.products (product_id, name, price, tags)
VALUES (uuid(), 'Keyboard', 79.99, {'electronics', 'input'});
```

### Deployment Options

- **YugabyteDB (core):** self-managed open-source database.
- **YugabyteDB Anywhere (YBA):** self-managed control plane for operating clusters ("universes") across clouds and on-prem with a UI/automation.
- **YugabyteDB Aeon:** fully managed DBaaS operated by Yugabyte.

### Versioning Model

Yugabyte uses a calendar-style version scheme. Releases are grouped into series:

- **LTS (Long-Term Support)** — e.g., `v2025.2`, recommended for production.
- **STS (Standard-Term Support)** — e.g., `v2025.1`, shorter support window.
- **Preview** — bleeding-edge features, not for production.

The 2025 series notably rebased the YSQL layer onto **PostgreSQL 15**, adding stored generated columns, foreign keys on partitioned tables, and improved planner features, plus native **pgvector** support for AI/embedding workloads.

### When To Choose YugabyteDB

Good fits:
- Apps outgrowing single-node PostgreSQL that need write scale-out.
- Systems requiring zero-downtime resilience and automatic failover.
- Multi-region or data-residency (compliance) requirements.
- Cloud-native, Kubernetes-based stateful workloads.

Less ideal:
- Tiny single-node apps with no scale or HA needs (overhead not justified).
- Pure analytical data-warehouse workloads (use a columnar OLAP engine).

### Key Takeaways

- YugabyteDB is an **open-source, CP, distributed SQL** database combining PostgreSQL compatibility with NoSQL-grade scale and resilience.
- It exposes **two isolated APIs**: **YSQL** (PostgreSQL-compatible) and **YCQL** (Cassandra-compatible), both backed by the common **DocDB** storage engine.
- Architecture splits into a **query layer (YB-TServer)** and a **storage layer (DocDB on RocksDB)**, with **YB-Master** handling control-plane metadata.
- Data is automatically **sharded into tablets** and replicated via **Raft** for strong consistency and high availability.
- The 2025 LTS series modernized YSQL to a **PostgreSQL 15** base and added native vector search.
