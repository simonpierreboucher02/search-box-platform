# Snowflake
## 1. Introduction & Fundamentals

Snowflake is a fully managed, cloud-native **data platform** delivered as a **SaaS** (Software-as-a-Service). It began as a cloud data warehouse but has grown into a broad platform spanning data warehousing, data lakes, data engineering, data sharing, applications, and—since the AI wave—**Cortex AI**, **Snowpark**, and **Snowflake ML**. There is no hardware to provision, no software to install, and no manual tuning of indexes or partitions: Snowflake manages infrastructure, optimization, availability, and patching for you.

### Why Snowflake exists

Traditional data warehouses coupled storage and compute on fixed hardware. Scaling meant buying bigger boxes (shared-disk) or sharding data across nodes (shared-nothing). Both approaches forced trade-offs: concurrency bottlenecks, expensive over-provisioning, and painful resizing. Snowflake's founders designed a new architecture that **separates storage from compute** while keeping a single shared copy of data, eliminating these trade-offs.

### Core value propositions

- **Separation of storage and compute** — Scale them independently. Pay for storage by the terabyte and compute by the second.
- **Near-unlimited concurrency** — Spin up multiple independent compute clusters (**virtual warehouses**) against the same data without contention.
- **Multi-cloud** — Runs on **AWS, Microsoft Azure, and Google Cloud Platform**. The same Snowflake experience works on any of them, and you can replicate across clouds/regions.
- **Standard ANSI SQL** — A familiar SQL dialect with rich extensions (semi-structured data, time travel, cloning).
- **Zero-copy cloning & secure data sharing** — Share live data without copying it.
- **Usage-based pricing** — Compute is billed in **credits** consumed per-second (60-second minimum per warehouse start).

### Key terminology

| Term | Meaning |
|------|---------|
| **Account** | Your Snowflake instance on a specific cloud + region. |
| **Virtual Warehouse** | A named cluster of compute used to run queries and DML. |
| **Database / Schema** | Logical containers for tables, views, and other objects. |
| **Micro-partition** | The immutable ~50–500 MB compressed columnar storage unit. |
| **Credit** | The unit of compute billing. |
| **Stage** | A pointer to a file location (internal or external cloud storage) for loading/unloading. |
| **Snowsight** | The modern web UI for Snowflake. |

### Editions

Snowflake offers tiered editions with increasing capabilities and price:

- **Standard** — Core data warehouse features.
- **Enterprise** — Adds multi-cluster warehouses, extended Time Travel (up to 90 days), materialized views, column-level security.
- **Business Critical** — Adds HIPAA/PCI compliance support, customer-managed keys (Tri-Secret Secure), failover/failback.
- **Virtual Private Snowflake (VPS)** — A dedicated, isolated environment for the most security-sensitive customers.

Editions matter: features such as **Time Travel beyond 1 day**, **multi-cluster warehouses**, and **column-level security** require Enterprise or above.

### Semi-structured and unstructured data

Snowflake is not limited to relational tables. The **`VARIANT`** data type natively stores JSON, Avro, ORC, Parquet, and XML, queryable with dot/bracket notation. **Unstructured files** (PDFs, images) can be stored and referenced through stages and accessed by Cortex AI functions.

```sql
-- Querying JSON stored in a VARIANT column
SELECT
    raw:customer.id::INT          AS customer_id,
    raw:customer.name::STRING     AS customer_name,
    raw:items[0].sku::STRING      AS first_sku
FROM raw_events
WHERE raw:event_type::STRING = 'purchase';
```

### Connecting to Snowflake

You interact with Snowflake through multiple interfaces:

- **Snowsight** — The browser-based UI (worksheets, dashboards, monitoring).
- **SnowSQL** — The command-line client.
- **Drivers/Connectors** — JDBC, ODBC, Python, Node.js, Go, .NET, Spark, Kafka.
- **Snowpark** — DataFrame APIs and server-side code in Python, Java, and Scala.
- **REST APIs** — SQL API and Snowpipe REST API.

```bash
# Connect with SnowSQL
snowsql -a <org>-<account> -u my_user
# Then run SQL interactively
my_user#COMPUTE_WH@MYDB.PUBLIC> SELECT CURRENT_VERSION();
```

```python
# Connect with the Python connector
import snowflake.connector

conn = snowflake.connector.connect(
    account="myorg-myaccount",
    user="my_user",
    authenticator="externalbrowser",  # SSO; or password / key-pair
    warehouse="COMPUTE_WH",
    database="ANALYTICS",
    schema="PUBLIC",
)
cur = conn.cursor()
cur.execute("SELECT CURRENT_ROLE(), CURRENT_WAREHOUSE()")
print(cur.fetchone())
```

### A first end-to-end example

```sql
-- 1. Use a role and a warehouse
USE ROLE SYSADMIN;
USE WAREHOUSE COMPUTE_WH;

-- 2. Create a database, schema, and table
CREATE DATABASE IF NOT EXISTS demo_db;
CREATE SCHEMA IF NOT EXISTS demo_db.sales;
CREATE OR REPLACE TABLE demo_db.sales.orders (
    order_id   INT,
    customer   STRING,
    amount     NUMBER(10,2),
    order_ts   TIMESTAMP_NTZ
);

-- 3. Insert and query
INSERT INTO demo_db.sales.orders VALUES
    (1, 'Acme',   199.99, CURRENT_TIMESTAMP()),
    (2, 'Globex', 49.50,  CURRENT_TIMESTAMP());

SELECT customer, SUM(amount) AS total
FROM demo_db.sales.orders
GROUP BY customer
ORDER BY total DESC;
```

### Pricing model in brief

- **Storage** is billed monthly per TB (compressed), at cloud-storage-like rates.
- **Compute** is billed in **credits** consumed by running warehouses and serverless features (Snowpipe, automatic clustering, materialized view maintenance, Cortex AI).
- **Cloud Services** are billed only when they exceed 10% of daily compute usage (most accounts never pay extra here).

This consumption model means cost discipline (auto-suspend, right-sizing) directly controls spend—a theme that recurs throughout this guide.

### Key Takeaways

- Snowflake is a **SaaS multi-cloud data platform**, not just a warehouse—it covers engineering, sharing, apps, and AI.
- Its defining innovation is the **separation of storage and compute** with a single shared copy of data.
- Compute is organized into **virtual warehouses** billed per-second in **credits**; storage is billed per TB.
- It speaks **ANSI SQL**, handles **semi-structured (`VARIANT`)** and unstructured data, and is reached via Snowsight, SnowSQL, drivers, Snowpark, and REST APIs.
- **Editions** (Standard → Enterprise → Business Critical → VPS) gate advanced features like extended Time Travel and multi-cluster warehouses.
