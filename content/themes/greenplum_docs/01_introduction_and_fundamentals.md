# Greenplum
## 1. Introduction and Fundamentals

Greenplum is a **massively parallel processing (MPP)** analytical data warehouse built on top of **PostgreSQL**. It is engineered to manage, store, and analyze multi-terabyte to petabyte-scale datasets by distributing both data and query processing across a cluster of commodity servers that operate in parallel. Greenplum presents a single logical database to clients while transparently coordinating dozens or hundreds of underlying PostgreSQL instances.

### What Greenplum Is

Greenplum extends PostgreSQL with a **shared-nothing**, distributed execution engine. Where a single-node PostgreSQL server runs one process tree against one set of disks, Greenplum partitions every table across many **segments**, each a near-complete PostgreSQL instance with its own CPU, memory, and storage. A central **coordinator** (historically called the *master*) parses queries, builds distributed plans, and dispatches work to all segments simultaneously. Because every segment scans only its slice of the data, aggregate throughput scales roughly linearly as nodes are added.

Greenplum is purpose-built for **Online Analytical Processing (OLAP)**: large scans, complex joins, aggregations, window functions, and batch ETL. It is not designed for high-concurrency OLTP workloads with many small single-row reads and writes.

### Core Characteristics

| Characteristic | Description |
|----------------|-------------|
| **MPP / shared-nothing** | Data and compute distributed across independent segment nodes |
| **PostgreSQL-based** | Greenplum 7 is built on the PostgreSQL 12 kernel; full SQL, ANSI compliance |
| **Polymorphic storage** | Heap (row) or append-optimized (row/column) tables, optional compression |
| **Two query optimizers** | GPORCA (cost-based MPP optimizer) and the Postgres planner |
| **Parallel everything** | Parallel load (gpfdist), parallel backup (gpbackup), parallel query |
| **In-database analytics** | Integrates with Apache MADlib for ML, plus PL/Python, PL/R, PostGIS |

### A Brief History and the 2026 Landscape

Greenplum was founded in 2003 and acquired by EMC (2010), then folded into Pivotal, then VMware, and finally **Broadcom** after the 2023 VMware acquisition. A pivotal change for practitioners: in **May 2024 Broadcom closed-sourced Greenplum**. The public GitHub repositories were archived as read-only, and all future releases ship only as part of the commercial **VMware Tanzu Data Suite**.

In response, the original Greenplum engineers created an open-source successor, **Apache Cloudberry (Incubating)**, which entered the Apache Incubator in October 2024. Cloudberry is a Greenplum-compatible MPP database on a newer PostgreSQL kernel and is the recommended open-source path for new community deployments. Another fork, **Greengage DB**, is maintained by Arenadata. This knowledge base documents Greenplum concepts that apply equally to **VMware Greenplum 7** and its open-source descendants; differences are noted where relevant.

### How Greenplum Differs From Plain PostgreSQL

```text
Single-node PostgreSQL          Greenplum MPP
+---------------------+         +---------------------------------------+
|  postgres backend   |         |          Coordinator (master)         |
|  one set of disks   |         |   parse / plan / dispatch / gather     |
+---------------------+         +------------------+--------------------+
                                   | interconnect (UDPIFC over Ethernet) |
                          +--------+--------+--------+--------+
                          | seg0   | seg1   | seg2   | seg3   |  ...
                          | (PG)   | (PG)   | (PG)   | (PG)   |
                          | disks  | disks  | disks  | disks  |
                          +--------+--------+--------+--------+
```

A query that does `SELECT count(*) FROM sales` does not scan one big table. Instead each segment counts its local rows in parallel, then partial counts are summed at the coordinator. This **divide-and-conquer** execution is the central idea behind Greenplum's performance.

### When To Use Greenplum

**Good fits:**
- Enterprise data warehouses and data marts (star/snowflake schemas)
- Large-scale batch ETL/ELT pipelines
- Ad-hoc analytical SQL over billions of rows
- In-database machine learning and geospatial analytics

**Poor fits:**
- High-throughput transactional systems (use PostgreSQL/OLTP engines)
- Workloads dominated by single-row point lookups
- Sub-millisecond latency key-value access

### A First Look at SQL

Greenplum SQL is PostgreSQL SQL plus distribution clauses. The most important addition is `DISTRIBUTED BY`, which controls how rows are spread across segments.

```sql
-- Create a distributed fact table hashed on customer_id
CREATE TABLE sales (
    sale_id     bigint,
    sale_date   date,
    customer_id int,
    amount      numeric(12,2)
)
DISTRIBUTED BY (customer_id);

-- Insert data; rows are routed to segments by hashing customer_id
INSERT INTO sales VALUES (1, '2026-01-15', 1001, 250.00);

-- A normal analytical query runs in parallel across all segments
SELECT customer_id, sum(amount) AS total
FROM sales
GROUP BY customer_id
ORDER BY total DESC
LIMIT 10;
```

### Connecting To Greenplum

Greenplum speaks the **PostgreSQL wire protocol**, so any Postgres client works: `psql`, JDBC, ODBC, psycopg2, etc.

```bash
# Connect with psql to the coordinator on the default port 5432
psql -h gp-coordinator -p 5432 -d analytics -U gpadmin

# Check cluster topology from inside the database
SELECT content, role, status, hostname, port
FROM gp_segment_configuration
ORDER BY content, role;
```

### Key Concepts To Carry Forward

- **Coordinator (master):** entry point; holds the global catalog; plans and dispatches.
- **Segment:** a worker PostgreSQL instance holding a partition of every distributed table.
- **Interconnect:** the high-speed network layer connecting coordinator and segments.
- **Distribution:** how rows of a table are spread across segments (hash, random, replicated).
- **Mirror:** a synchronized copy of a primary segment for fault tolerance.

### Key Takeaways

- Greenplum is an **MPP, shared-nothing analytical warehouse** built on the PostgreSQL kernel (PostgreSQL 12 in Greenplum 7).
- A single **coordinator** plans queries; many **segments** execute them in parallel, each scanning only its slice of the data.
- It excels at **OLAP/data-warehouse** workloads, not high-concurrency OLTP.
- Since **May 2024 Greenplum is closed-source** under Broadcom; **Apache Cloudberry (Incubating)** is the open-source successor.
- Greenplum is **PostgreSQL-compatible** at the wire and SQL level, with `DISTRIBUTED BY` as the key new concept to learn first.
