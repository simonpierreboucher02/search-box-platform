# SingleStore
## 1. Introduction and Fundamentals

SingleStore (formerly **MemSQL**) is a distributed, relational, **MySQL wire-compatible** database designed for **HTAP** (Hybrid Transactional/Analytical Processing). A single SingleStore deployment can serve low-latency transactional (OLTP) queries and high-throughput analytical (OLAP) queries against the same data, eliminating the need to copy data between an operational store and a separate data warehouse.

### What "HTAP" Means in Practice

Traditional architectures split workloads: an OLTP database (e.g., MySQL, PostgreSQL) handles inserts/updates, and an ETL job ships data to a separate OLAP system (e.g., Redshift, Snowflake) for analytics. This creates latency, duplication, and operational complexity.

SingleStore collapses these tiers. It uses:

- A **distributed, shared-nothing architecture** for horizontal scale-out.
- A **vectorized, compiled query execution engine** for fast analytics.
- **Universal Storage** (disk-based columnstore that also handles transactions) plus an in-memory **rowstore** for the hottest data.

The result is a system where you can ingest streaming data and immediately run analytics on it with no ETL delay.

### Core Capabilities

| Capability | Description |
|------------|-------------|
| **MySQL compatibility** | Speaks the MySQL protocol; existing MySQL drivers, BI tools, and ORMs connect directly. |
| **Distributed SQL** | Tables are automatically sharded across nodes; queries are parallelized. |
| **Universal Storage** | Columnstore tables (default since 7.3) that support fast scans *and* seeks, upserts, and unique constraints. |
| **In-memory rowstore** | Lock-free, RAM-resident tables for ultra-low-latency point reads/writes. |
| **Pipelines** | Native, exactly-once streaming ingest from Kafka, S3, Azure Blob, GCS, HDFS, filesystem. |
| **Vector search** | Native `VECTOR` type with indexed ANN (HNSW, IVF) for AI / RAG workloads. |
| **Full-text search** | Built-in FTS v2 (Lucene-based) on columnstore tables. |
| **JSON** | Native `JSON` type with multi-value hash indexing. |

### Deployment Models

SingleStore comes in two primary forms:

1. **SingleStore Helios** — the fully managed cloud service (AWS, Azure, GCP). You provision *workspaces* attached to shared or dedicated storage; SingleStore manages the cluster.
2. **SingleStore Self-Managed** — software you install on your own VMs / bare metal / Kubernetes (via the SingleStore Operator). You manage the cluster lifecycle with the **Toolbox** CLI.

As of 2026 the current self-managed line is the **9.x** series (9.0 / 9.1), with 8.9 historically positioned as the most conservative production line and the 9.x series carrying the newer features. Helios tracks the latest engine continuously.

### Your First Connection

Because SingleStore is MySQL-compatible, you connect with the standard `mysql` client:

```bash
mysql -u admin -h svc-xxxx.svc.singlestore.com -P 3306 -p
```

```sql
-- Verify you are talking to SingleStore, not MySQL
SELECT @@version, @@memsql_version;

-- Create a database (this implicitly creates partitions across leaves)
CREATE DATABASE retail;
USE retail;

-- A simple columnstore table (columnstore is the default storage type)
CREATE TABLE orders (
    order_id    BIGINT,
    customer_id BIGINT,
    order_ts    DATETIME(6),
    amount      DECIMAL(12,2),
    status      VARCHAR(20),
    SHARD KEY (customer_id),
    SORT KEY (order_ts)
);

INSERT INTO orders VALUES
  (1, 1001, NOW(6), 49.99, 'PAID'),
  (2, 1002, NOW(6), 12.50, 'PENDING');

SELECT status, COUNT(*), SUM(amount)
FROM orders
GROUP BY status;
```

### Key Concepts Glossary

- **Aggregator** — a node that parses, plans, and routes queries; aggregates results from leaves. The **Master Aggregator (MA)** also runs DDL and cluster management.
- **Leaf** — a node that stores data partitions and does the actual scanning/filtering/joining.
- **Partition** — a shard; a slice of a database's data hosted on a leaf.
- **Shard key** — the column(s) whose hash determines which partition a row lands on.
- **Sort key** — the columnstore ordering key that defines segments and enables segment elimination.
- **Reference table** — a small table replicated in full to every partition (for join locality).
- **Universal Storage** — disk-based columnstore enhanced to also serve transactional access patterns.

### When SingleStore Is a Good Fit

- Real-time analytics dashboards over fresh operational data.
- Streaming ingestion (clickstream, IoT, financial ticks) with immediate query.
- AI applications needing combined SQL filtering + vector similarity search.
- Workloads that outgrow single-node MySQL but want to keep MySQL semantics.
- Mixed read/write workloads where you'd otherwise run two databases.

### When It Is Not Ideal

- Pure single-row OLTP at tiny scale where MySQL/Postgres is simpler and cheaper.
- Workloads requiring features outside the MySQL dialect (e.g., complex stored-procedure-heavy PL/pgSQL ports).
- Graph or document-native modeling (though JSON support is strong).

### Key Takeaways

- SingleStore is a **distributed, MySQL-compatible HTAP database** that unifies OLTP and OLAP on one engine.
- Its two-tier architecture (**aggregators** + **leaves**) provides horizontal scale and parallel query execution.
- **Universal Storage** (columnstore) is the default and handles both analytics and transactions; rowstore exists for the lowest-latency in-memory cases.
- It ships native **Pipelines**, **vector search**, **full-text search**, and **JSON** for modern data and AI workloads.
- You can connect today with any MySQL client — the learning curve for SQL is minimal, while the distributed-systems concepts (sharding, sort keys, redundancy) are where the depth lies.
