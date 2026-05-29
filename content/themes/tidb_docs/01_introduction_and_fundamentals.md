# TiDB
## 1. Introduction and Fundamentals

**TiDB** (pronounced "Ti-D-B", where *Ti* stands for *Titanium*) is an open-source, **distributed SQL database** created by **PingCAP**. It is **MySQL-compatible** and supports **HTAP** (Hybrid Transactional and Analytical Processing) workloads, meaning it can serve both real-time transactions (**OLTP**) and large analytical queries (**OLAP**) from a single system without ETL pipelines moving data between separate stores.

This first chapter establishes the mental model you need before diving into architecture, deployment, and operations.

### What Problem Does TiDB Solve?

Traditional relational databases like MySQL scale **vertically** (bigger machines) and rely on manual **sharding** or **read replicas** to grow beyond one node. This introduces operational pain: application-aware sharding logic, cross-shard transactions that are hard or impossible, and replicas that are eventually consistent.

TiDB addresses these problems directly:

- **Horizontal scalability** — add nodes to scale compute and storage independently and transparently. The application sees one logical database.
- **Strong consistency** — data is replicated using the **Raft** consensus protocol, giving ACID guarantees across the cluster.
- **High availability** — with the default of three replicas, the cluster tolerates node and even data-center failures with automatic failover.
- **MySQL compatibility** — applications and tools speak the MySQL wire protocol, so migration is often a connection-string change.
- **Real-time analytics (HTAP)** — the columnar engine **TiFlash** runs analytical queries on fresh transactional data with workload isolation.

### Core Design Philosophy

TiDB **separates compute from storage**. This is the single most important idea in the system:

| Layer | Component | Role | State |
|-------|-----------|------|-------|
| SQL / Compute | **TiDB server** | Parse SQL, optimize, execute | Stateless |
| Storage (row) | **TiKV** | Transactional key-value store | Stateful |
| Storage (column) | **TiFlash** | Columnar analytical replica | Stateful |
| Coordination | **PD** (Placement Driver) | Metadata, scheduling, timestamps | Stateful (Raft) |

Because the SQL layer is **stateless**, you can scale it out behind a load balancer, restart nodes freely, and treat TiDB servers as disposable. Persistent state lives only in TiKV/TiFlash (data) and PD (metadata).

### How a Query Flows Through TiDB

A simple `SELECT` traverses the full stack:

```sql
SELECT name, balance FROM accounts WHERE id = 42;
```

1. A MySQL client connects to a **TiDB server** on port `4000`.
2. The TiDB server **parses** the SQL, builds a logical plan, and the **cost-based optimizer (CBO)** chooses a physical plan, deciding whether to read from **TiKV** (row store) or **TiFlash** (column store).
3. TiDB asks **PD** for the locations of the data **Regions** holding `id = 42`.
4. TiDB sends a **coprocessor** request to the right **TiKV** node(s); TiKV pushes down filters and returns rows.
5. TiDB assembles the result and returns it over the MySQL protocol.

### Data Distribution: Regions

TiKV splits the entire key space into contiguous chunks called **Regions** (about 96 MiB each by default). Each Region is a **Raft group** with multiple replicas spread across nodes. As data grows, a Region **splits**; as it shrinks, Regions **merge**. PD continuously **balances** Regions across nodes to even out load. You never manage shards manually — this happens automatically.

### Connecting to TiDB

Because TiDB speaks MySQL, the standard `mysql` client works out of the box:

```bash
mysql --host 127.0.0.1 --port 4000 -u root
```

```sql
SELECT tidb_version()\G
CREATE DATABASE shop;
USE shop;
CREATE TABLE products (
  id   BIGINT PRIMARY KEY AUTO_RANDOM,
  name VARCHAR(200) NOT NULL,
  price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO products (name, price) VALUES ('Keyboard', 49.99);
SELECT * FROM products;
```

Note the use of `AUTO_RANDOM` instead of `AUTO_INCREMENT` — a TiDB-specific feature that avoids write **hotspots** on monotonically increasing primary keys (covered in later chapters).

### TiDB vs. MySQL: Quick Orientation

| Aspect | MySQL (single node) | TiDB |
|--------|---------------------|------|
| Scaling | Vertical + manual sharding | Horizontal, automatic |
| Replication | Async/semi-sync binlog | Raft (synchronous, majority) |
| Consistency | Per-node | Cluster-wide ACID |
| Analytics | Same engine, contends with OLTP | TiFlash columnar, isolated |
| Storage engine | InnoDB | TiKV (rows) + TiFlash (columns) |
| Max practical size | TBs | PBs |

### Versions and Release Model

TiDB follows a **Long-Term Support (LTS)** model. **TiDB 8.5** is the current LTS line (first released December 2024), receiving regular patch releases (e.g., 8.5.x as of 2026). LTS releases get extended maintenance and are the recommended choice for production. Between LTS versions, **Development Milestone Releases (DMRs)** introduce new features but are not intended for production. Always pin to a specific patch version (e.g., `v8.5.4`) in deployment files.

### When to Use TiDB (and When Not To)

**Good fits:**
- Workloads that have outgrown a single MySQL instance.
- Applications needing strong consistency at scale (fintech, e-commerce, gaming).
- Real-time analytics on operational data (HTAP dashboards, fraud detection).
- Multi-region deployments requiring high availability.

**Poorer fits:**
- Tiny single-node apps where MySQL/Postgres is simpler and cheaper.
- Workloads requiring features TiDB does not support (e.g., stored procedures, triggers, full event scheduler — see the MySQL compatibility chapter).
- Pure low-latency cache-style key lookups where a dedicated KV store is better.

### Deployment Options

- **TiUP** — the official package manager and cluster orchestrator for self-managed on-prem or cloud VM deployments.
- **TiDB Operator** — Kubernetes-native operator for running TiDB on K8s.
- **TiDB Cloud** — the fully managed DBaaS (Serverless/Starter and Dedicated tiers) run by PingCAP on AWS, Google Cloud, and Azure.

### Key Takeaways

- TiDB is an open-source, MySQL-compatible, **distributed HTAP** SQL database from PingCAP.
- It **separates stateless SQL compute (TiDB server)** from **stateful storage (TiKV rows, TiFlash columns)**, coordinated by **PD**.
- Data is sharded automatically into **Regions**, each a **Raft group** with three replicas by default, giving horizontal scale, strong consistency, and HA.
- It speaks the **MySQL protocol** on port 4000, so existing clients and tools work.
- **TiDB 8.5 LTS** is the production-recommended line as of 2026; always pin a specific patch version.
- Choose TiDB when you have outgrown single-node MySQL and need scale + consistency + real-time analytics.
