# CockroachDB
## 1. Introduction & Fundamentals

CockroachDB is a **distributed, cloud-native SQL database** built to survive disasters, scale horizontally, and provide strong transactional consistency. It speaks the **PostgreSQL wire protocol**, so most existing PostgreSQL drivers, ORMs, and tools work against it with little or no change. The name comes from the idea that cockroaches are famously hard to kill — the database is engineered to keep running through node, zone, and even whole-region failures.

### Why CockroachDB Exists

Traditional relational databases (PostgreSQL, MySQL, Oracle) give you **strong consistency and SQL**, but scaling them across many machines historically required manual sharding, read replicas, and brittle failover scripts. NoSQL systems (Cassandra, DynamoDB) gave you **horizontal scale and resilience**, but typically sacrificed SQL, joins, secondary indexes, and ACID transactions.

CockroachDB belongs to the **NewSQL / Distributed SQL** category. It aims to deliver:

- **Horizontal scalability** — add nodes to increase throughput and capacity.
- **Strong consistency** — serializable transactions across the whole cluster.
- **High availability** — automatic replication and failover with no single point of failure.
- **Geo-distribution** — data can be pinned to regions for latency and compliance.
- **Familiar SQL** — PostgreSQL-compatible dialect.

### Core Design Principles

1. **No single point of failure.** Every node is symmetric. Any node can receive any query and route it to the data. There is no special "primary" node.
2. **Consensus replication.** Data is replicated using the **Raft** consensus algorithm. A write is only acknowledged once a **majority (quorum)** of replicas agree.
3. **Automatic data distribution.** Data is split into **ranges** and automatically rebalanced across nodes as the cluster grows or shrinks.
4. **Serializable by default.** The default isolation level is **SERIALIZABLE**, the strongest ANSI level, preventing all standard concurrency anomalies.

### A Simple Mental Model

CockroachDB is best understood as layers stacked on top of one another:

| Layer | Responsibility |
|-------|----------------|
| **SQL** | Parses SQL, plans and optimizes queries, turns them into KV operations |
| **Transactional** | Provides ACID, serializable isolation across many ranges |
| **Distribution** | Maps keys to ranges; routes requests to the right range |
| **Replication** | Replicates each range with Raft; handles failover |
| **Storage** | Persists key-value data on local disk (Pebble storage engine) |

Underneath SQL, **everything is a sorted key-value (KV) map**. Tables, indexes, and rows are all encoded into keys and values in one giant logically sorted keyspace, which is then chopped into ranges.

### Editions and Deployment Options

- **CockroachDB Cloud** — a fully managed service (Basic, Standard, and Advanced tiers).
- **CockroachDB Self-Hosted** — you run the `cockroach` binary on your own machines / Kubernetes.
- **Open source core** — the core is available under the CockroachDB Community License / BSL.

Releases follow a quarterly cadence named `vYY.R.PP` (for example **v25.4**, where `25` is the year, `4` is the major release of that year, and the patch is appended). Recent 2026 releases include the **v25.x** series, with **LTS (Long-Term Support)** designations on selected versions for production stability.

### Your First Cluster (Local Demo)

The fastest way to explore CockroachDB is the built-in single-node demo, which spins up an in-memory cluster with sample data and a SQL shell:

```bash
# Start an interactive demo cluster with the movr sample workload
cockroach demo --no-example-database

# Or load a built-in dataset
cockroach demo movr
```

Inside the SQL shell you can immediately run standard SQL:

```sql
CREATE TABLE accounts (
    id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name STRING NOT NULL,
    balance DECIMAL NOT NULL DEFAULT 0
);

INSERT INTO accounts (name, balance) VALUES ('alice', 100), ('bob', 50);

SELECT name, balance FROM accounts ORDER BY name;
```

### Connecting With PostgreSQL Tools

Because CockroachDB is wire-compatible with PostgreSQL, you can connect using `psql` or any Postgres driver:

```bash
psql "postgresql://root@localhost:26257/defaultdb?sslmode=disable"
```

In application code (Python example using `psycopg`):

```python
import psycopg

conn = psycopg.connect(
    "postgresql://root@localhost:26257/defaultdb?sslmode=disable"
)
with conn.cursor() as cur:
    cur.execute("SELECT name, balance FROM accounts")
    print(cur.fetchall())
```

### What CockroachDB Is Good For

- **Global / multi-region applications** needing low latency near users.
- **Systems that must never go down** during maintenance, upgrades, or outages.
- **Transactional workloads (OLTP)** that have outgrown a single PostgreSQL instance.
- **Compliance-driven workloads** requiring data residency (data domiciling).

### What It Is Not

CockroachDB is **not** an analytics warehouse (use it for OLTP, not heavy OLAP). It is not a drop-in for every PostgreSQL extension — some features (stored procedures in older versions, certain extensions, XML types, range types, `CREATE DOMAIN`) are unsupported or limited. It trades a little single-node latency for cluster-wide resilience and consistency.

### Key Takeaways

- CockroachDB is a **Distributed SQL** database: PostgreSQL-compatible SQL with NoSQL-grade scalability and resilience.
- Its architecture is **layered**, with a sorted **key-value store** at the bottom and SQL at the top.
- It is **strongly consistent** (serializable by default) and **highly available** through Raft consensus.
- Every node is **symmetric** — no single point of failure.
- It excels at **geo-distributed, always-on OLTP** workloads, not heavy analytics.
- You can start instantly with `cockroach demo` and connect with any PostgreSQL client.
