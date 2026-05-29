# Amazon Redshift
## 1. Introduction and Fundamentals

### What Is Amazon Redshift?

**Amazon Redshift** is a fully managed, petabyte-scale **cloud data warehouse**
service from Amazon Web Services (AWS). It is purpose-built for **Online
Analytical Processing (OLAP)** workloads: large-scale aggregations, joins,
window functions, and reporting over billions of rows. Redshift uses a
**massively parallel processing (MPP)**, **columnar** storage engine derived
originally from PostgreSQL 8.0.2, so much of its SQL dialect and wire protocol
is PostgreSQL-compatible.

Redshift is designed to answer analytical questions quickly, not to serve
high-throughput single-row transactional traffic. It powers business
intelligence dashboards, data lakes, log analytics, and machine learning
feature stores.

### OLAP vs. OLTP

| Dimension          | OLTP (e.g. RDS/Aurora)        | OLAP (Amazon Redshift)            |
|--------------------|-------------------------------|-----------------------------------|
| Workload           | Many small reads/writes       | Few large analytical scans        |
| Storage layout     | Row-oriented                  | Column-oriented (columnar)        |
| Typical query      | `SELECT * WHERE id = 42`      | `SUM/GROUP BY` over millions rows |
| Concurrency model  | Thousands of tiny txns        | Fewer, heavier queries            |
| Data volume        | GBs to low TBs                | TBs to PBs                        |
| Normalization      | Highly normalized (3NF)       | Star/snowflake, denormalized      |

Redshift is the OLAP complement to AWS transactional databases. A common
pattern is to capture transactions in Aurora/RDS, then load them into Redshift
for analytics.

### Why Columnar Storage Matters

In a **row store**, all columns of a row are stored together. Analytical
queries usually touch only a few columns out of many, so a row store wastes
I/O reading columns it does not need.

Redshift stores each column separately in **1 MB immutable disk blocks**.
This delivers three key advantages:

- **Reduced I/O** — only the columns referenced by a query are read.
- **Better compression** — values in a column share a data type and domain, so
  encodings such as `AZ64`, `ZSTD`, and `LZO` compress them dramatically.
- **Vectorized execution** — the engine processes blocks of column values at
  once using SIMD-style operations.

```sql
-- Analytical query: only reads 3 columns out of a 50-column table
SELECT category, date_trunc('month', sale_ts) AS mo, SUM(amount)
FROM sales
GROUP BY 1, 2;
```

### Core Concepts and Vocabulary

- **Cluster** — a collection of one **leader node** plus one or more
  **compute nodes** (provisioned model).
- **Redshift Serverless** — a capacity-on-demand option with no clusters to
  manage; you set capacity in **RPUs** (Redshift Processing Units).
- **Node** — a physical/virtual machine in a provisioned cluster.
- **Slice** — a partition of a compute node's memory and disk; slices process
  data in parallel.
- **RA3** — the current generation node family with **managed storage (RMS)**
  that separates compute scaling from storage scaling.
- **Redshift Managed Storage (RMS)** — an Amazon S3-backed storage tier that
  caches hot data on local SSD.
- **Distribution style / DISTKEY** — how rows are spread across slices.
- **Sort key / SORTKEY** — how rows are physically ordered within blocks to
  enable **zone maps** and block skipping.
- **Spectrum** — query data directly in Amazon S3 without loading it.
- **Redshift ML** — create and run ML models with SQL via SageMaker.

### Deployment Models at a Glance

```text
                 Amazon Redshift
        ┌───────────────────────────────┐
        │                               │
   Provisioned                     Serverless
   (clusters you size)        (auto capacity in RPUs)
        │                               │
   RA3 (ra3.xlplus,            Base capacity 4–1024 RPU
   ra3.4xlarge,                Pay-per-second when active
   ra3.16xlarge)               Auto-pause when idle
   DC2 (legacy, local SSD)
```

**RA3** is the recommended provisioned family because it decouples compute and
storage. **Serverless** is ideal for spiky, unpredictable, or intermittent
workloads where you do not want to manage cluster sizing.

### Where Redshift Fits in the AWS Analytics Ecosystem

- **Amazon S3** — the data lake; source for `COPY` loads and Spectrum queries.
- **AWS Glue Data Catalog** — shared metastore for external/Spectrum tables.
- **AWS Lake Formation** — fine-grained access governance over the lake.
- **Amazon SageMaker** — backs Redshift ML model training.
- **Amazon QuickSight / Tableau / Power BI** — BI front ends.
- **AWS DMS / Kinesis / Firehose** — ingestion pipelines.
- **Zero-ETL integrations** — Aurora and RDS can replicate into Redshift with
  minimal pipeline code.

### A First Look at SQL on Redshift

```sql
-- Create a simple analytics table
CREATE TABLE public.events (
    event_id    BIGINT,
    user_id     BIGINT,
    event_type  VARCHAR(64),
    event_ts    TIMESTAMP,
    amount      DECIMAL(12,2)
)
DISTSTYLE AUTO
SORTKEY AUTO;

-- Run an aggregation
SELECT event_type, COUNT(*) AS n, SUM(amount) AS total
FROM public.events
WHERE event_ts >= DATEADD(day, -30, CURRENT_DATE)
GROUP BY event_type
ORDER BY total DESC;
```

### When to Choose Redshift

Choose Redshift when you need:

- SQL analytics over large, structured/semi-structured datasets.
- High-concurrency BI dashboards with consistent performance.
- Tight integration with the S3 data lake (Spectrum, open formats).
- In-database machine learning without exporting data.
- A managed service that handles patching, backups, and scaling.

Avoid Redshift as a primary OLTP store, a key-value cache, or for sub-
millisecond single-row lookups; use Aurora, DynamoDB, or ElastiCache for
those.

### Key Takeaways

- Redshift is a **managed, MPP, columnar cloud data warehouse** optimized for
  **OLAP** analytics, not transactional workloads.
- **Columnar storage** plus **compression** and **vectorized execution** make
  large scans fast and cheap on I/O.
- Two deployment models exist: **provisioned (RA3/DC2)** and **Serverless
  (RPUs)**; RA3 separates compute from storage via **RMS**.
- Redshift is PostgreSQL-derived but tuned for analytics with **distribution
  styles**, **sort keys**, **Spectrum**, and **Redshift ML**.
- It sits at the center of the AWS analytics stack alongside **S3, Glue, Lake
  Formation, and SageMaker**.
