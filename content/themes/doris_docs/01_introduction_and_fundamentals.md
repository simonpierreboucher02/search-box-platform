# Apache Doris
## 1. Introduction and Fundamentals

Apache Doris is an open-source, **real-time analytical (OLAP) database** built on a
**Massively Parallel Processing (MPP)** architecture. It is designed to deliver
sub-second query latency on large datasets while supporting high-concurrency
point queries, ad-hoc analytics, and real-time data ingestion through a familiar
**MySQL-compatible** interface.

Doris began as Baidu's internal "Palo" engine, was donated to the Apache Software
Foundation, and graduated as a **Top-Level Apache Project** in 2022. As of 2026,
the current generation is the **3.x line** (3.0 introduced the cloud-native
compute-storage decoupled mode), with active 3.1.x patch releases.

### What Doris Is For

Doris targets the gap between traditional batch data warehouses and streaming
systems. It is commonly used as a **unified analytics layer** that replaces
multi-component stacks (e.g., Hadoop + Hive + Presto + Kylin).

| Workload | Description |
|----------|-------------|
| **Real-time reporting** | Dashboards refreshed seconds after ingestion |
| **Ad-hoc / self-service BI** | Interactive SQL over billions of rows |
| **High-concurrency point queries** | Thousands of QPS on user-facing apps |
| **Log & observability analytics** | Inverted-index full-text search on logs |
| **Data lakehouse querying** | Federated queries over Hive, Iceberg, Hudi |

### Core Design Principles

- **Simplicity of operation** — Only two core process types in the classic mode
  (Frontend and Backend); no external dependency on ZooKeeper, Hadoop, or
  external metadata stores.
- **MySQL protocol compatibility** — Connect with any MySQL client, JDBC/ODBC
  driver, or BI tool. Standard ANSI SQL is supported.
- **Columnar storage** — Data is stored column-by-column with encoding and
  compression for analytical scan efficiency.
- **Vectorized execution** — The query engine processes data in batches
  (vectors) rather than row-by-row, maximizing CPU cache and SIMD usage.
- **Cost-based optimizer (Nereids)** — The modern planner performs join
  reordering, transparent materialized-view rewrite, and runtime filtering.

### Key Capabilities at a Glance

```text
+--------------------------------------------------------------+
|                     Apache Doris                             |
+--------------------------------------------------------------+
|  MySQL protocol  |  ANSI SQL  |  JDBC / ODBC / BI tools       |
+--------------------------------------------------------------+
|  Nereids optimizer  |  Vectorized MPP execution engine       |
+--------------------------------------------------------------+
|  Table models: Duplicate / Aggregate / Unique (MoW)          |
|  Columnar storage  |  Inverted / bitmap / bloom indexes      |
+--------------------------------------------------------------+
|  Real-time ingestion: Stream/Routine/Broker Load, Flink CDC  |
+--------------------------------------------------------------+
|  Local storage (coupled)  OR  Object storage / HDFS (decoupled)|
+--------------------------------------------------------------+
```

### Why MPP and Columnar Matter

In an MPP system, a query is decomposed into fragments that run **in parallel
across many Backend nodes**, each scanning a shard of the data. Columnar storage
means a query touching 3 of 50 columns only reads those 3 columns from disk.
Combined with vectorized execution, this yields the multi-second-to-sub-second
performance Doris is known for. Public TPC-H / TPC-DS benchmarks position Doris
as roughly **3–5x faster than Trino/Presto** on comparable hardware.

### Doris vs. Related Systems

| System | Positioning vs. Doris |
|--------|-----------------------|
| **ClickHouse** | Both columnar MPP; Doris emphasizes standard SQL, joins, updates, and easier ops |
| **Trino / Presto** | Query engines without native storage; Doris has its own optimized storage |
| **Druid / Pinot** | Specialized time-series/serving; Doris is more general-purpose SQL |
| **Snowflake / BigQuery** | Cloud DW; Doris is open-source and self-hostable, with a decoupled cloud mode |

### A First Look

Because Doris speaks the MySQL protocol, your first interaction can be as simple
as connecting with the standard `mysql` client:

```bash
mysql -h 127.0.0.1 -P 9030 -u root
```

```sql
CREATE DATABASE demo;
USE demo;

CREATE TABLE pageviews (
    event_date  DATE,
    user_id     BIGINT,
    page        VARCHAR(128),
    duration_ms INT
)
DUPLICATE KEY(event_date, user_id)
DISTRIBUTED BY HASH(user_id) BUCKETS 10
PROPERTIES ("replication_num" = "1");

INSERT INTO pageviews VALUES ('2026-05-29', 1001, '/home', 320);

SELECT page, COUNT(*) AS views, AVG(duration_ms) AS avg_ms
FROM pageviews
GROUP BY page
ORDER BY views DESC;
```

This single example already touches the major concepts covered later in this
guide: a **table model** (Duplicate Key), **data distribution** (hash bucketing),
**replication**, and **standard analytical SQL**.

### Key Terminology Preview

- **FE (Frontend)** — Java process: SQL parsing, planning, metadata, coordination.
- **BE (Backend)** — C++ process: storage and parallel query execution.
- **Tablet** — The smallest physical data shard, the unit of replication and scheduling.
- **Rowset / Segment** — Files produced by each ingestion that compose a tablet.
- **Compaction** — Background merging of rowsets into larger, query-efficient files.

### Key Takeaways

- Apache Doris is a **real-time MPP OLAP database** with MySQL-protocol
  compatibility and standard SQL.
- It uses **columnar storage** and **vectorized execution** for fast analytics,
  with a **cost-based Nereids optimizer**.
- The classic deployment has just two roles — **Frontend (FE)** and
  **Backend (BE)** — while **3.x adds a compute-storage decoupled (cloud-native)
  mode**.
- Doris is designed to **unify** real-time ingestion, high-concurrency point
  queries, ad-hoc BI, log analytics, and lakehouse federation in one engine.
- It positions itself as a simpler-to-operate, SQL-first alternative to
  multi-component analytics stacks.
