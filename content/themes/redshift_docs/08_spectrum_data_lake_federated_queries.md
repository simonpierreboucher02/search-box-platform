# Amazon Redshift
## 8. Redshift Spectrum, Data Lake, and Federated Queries

### Querying Beyond Local Tables

Redshift can query data that never lands in its managed storage:

- **Redshift Spectrum** — query files **in Amazon S3** (Parquet, ORC, JSON,
  CSV, Avro) via **external tables** in the Glue Data Catalog.
- **Federated query** — query **live data in RDS/Aurora (PostgreSQL/MySQL)**
  directly, joining it with warehouse tables.
- **Apache Iceberg** — read managed open-table-format data in the lake.

This turns Redshift into a query engine over a **lakehouse**, avoiding
unnecessary ETL while still allowing heavy analytics on local data.

### Redshift Spectrum

**Spectrum** lets you efficiently query structured and semi-structured S3 data
**without loading it** into Redshift. You define an **external schema** backed
by the **AWS Glue Data Catalog** (or a Hive metastore), then create **external
tables** describing the S3 layout. Spectrum uses a fleet of AWS-managed
Spectrum nodes to scan S3 in parallel.

```sql
-- Point an external schema at the Glue Data Catalog
CREATE EXTERNAL SCHEMA spectrum_lake
FROM DATA CATALOG
DATABASE 'lake_db'
IAM_ROLE 'arn:aws:iam::123456789012:role/RedshiftSpectrumRole'
CREATE EXTERNAL DATABASE IF NOT EXISTS;
```

### Defining External Tables

```sql
CREATE EXTERNAL TABLE spectrum_lake.web_logs (
    request_id  BIGINT,
    user_id     BIGINT,
    url         VARCHAR(2048),
    status_code SMALLINT,
    bytes       BIGINT,
    event_ts    TIMESTAMP
)
PARTITIONED BY (dt DATE, country VARCHAR(2))
STORED AS PARQUET
LOCATION 's3://my-data-lake/web_logs/';
```

Register partitions so the optimizer can prune them:

```sql
ALTER TABLE spectrum_lake.web_logs
ADD PARTITION (dt='2026-05-01', country='US')
LOCATION 's3://my-data-lake/web_logs/dt=2026-05-01/country=US/';
```

Glue Crawlers or partition projection can automate partition registration.

### Querying and Joining External Data

```sql
-- Join S3 external data with a local dimension table
SELECT c.segment, COUNT(*) AS hits, SUM(l.bytes) AS bytes
FROM spectrum_lake.web_logs l
JOIN dim_customer c ON c.customer_id = l.user_id
WHERE l.dt BETWEEN '2026-05-01' AND '2026-05-07'   -- partition pruning
  AND l.country = 'US'
GROUP BY c.segment
ORDER BY hits DESC;
```

### Spectrum Performance Best Practices

- **Use columnar formats** (**Parquet** or **ORC**); reserve CSV for tiny
  dimension tables. Columnar formats let Spectrum read only needed columns.
- **Partition** data on common filter columns (e.g. date, region) and always
  filter on partition columns to enable **partition pruning** and cut scanned
  bytes.
- **Compress** files and keep them appropriately sized (avoid millions of tiny
  files; avoid single huge files).
- **Push down predicates and aggregations** to Spectrum so less data returns to
  the cluster; review plans for predicate pushdown.
- For frequently joined small datasets, **materialize** them into local tables
  so the optimizer has full statistics.

> Spectrum is billed by **bytes scanned in S3** (on provisioned clusters).
> Partitioning and columnar formats directly reduce that cost. On Serverless,
> S3 external queries are included in RPU-hour billing.

### Apache Iceberg Tables

Redshift can query **Apache Iceberg** tables cataloged in Glue, giving you
schema evolution, snapshots, and ACID semantics managed by the lake.

```sql
CREATE EXTERNAL SCHEMA iceberg_schema
FROM DATA CATALOG
DATABASE 'iceberg_db'
IAM_ROLE 'arn:aws:iam::123456789012:role/RedshiftSpectrumRole';

SELECT * FROM iceberg_schema.orders_iceberg WHERE order_date = '2026-05-01';
```

### Federated Queries to RDS/Aurora

**Federated query** lets Redshift reach into **live** PostgreSQL/MySQL
databases (RDS/Aurora), so you can join operational data with the warehouse
without an ETL hop. Credentials are stored in **AWS Secrets Manager**.

```sql
CREATE EXTERNAL SCHEMA pg_live
FROM POSTGRES
DATABASE 'appdb' SCHEMA 'public'
URI 'mydb.abc123.us-east-1.rds.amazonaws.com' PORT 5432
IAM_ROLE 'arn:aws:iam::123456789012:role/RedshiftFederatedRole'
SECRET_ARN 'arn:aws:secretsmanager:us-east-1:123456789012:secret:rds-creds';

-- Join live operational rows with warehouse history
SELECT o.order_id, live.current_status
FROM fact_orders o
JOIN pg_live.orders live ON live.id = o.order_id
WHERE o.order_ts >= CURRENT_DATE;
```

#### Federated Query Best Practices

- The optimizer **pushes predicates down** to the source DB; review plans to
  confirm filters reach the remote side and limit data transfer.
- For large federated results, **insert the subquery result into a local
  (temp/permanent) table first** so Redshift has accurate statistics for joins.
- Filter aggressively before joining; avoid pulling whole remote tables.

### Governance with AWS Lake Formation

**AWS Lake Formation** centrally defines and enforces **database-, table-, and
column-level** (and row-level) access policies over S3 data. Once data is
registered with the **Glue Data Catalog** under Lake Formation, Spectrum
queries honor those grants automatically.

```sql
-- Access is governed by Lake Formation grants; Spectrum reads enforce them.
SELECT url, status_code FROM spectrum_lake.web_logs WHERE dt = '2026-05-01';
```

### When to Use Each Option

| Need                                   | Use                         |
|----------------------------------------|-----------------------------|
| Query cold/large historical data in S3 | **Spectrum external tables**|
| Open table format with snapshots/ACID  | **Iceberg via Glue**        |
| Join live operational rows             | **Federated query**         |
| Centralized lake access control        | **Lake Formation + Glue**   |
| Hot, repeatedly queried data           | **Load into local tables**  |

### Key Takeaways

- **Spectrum** queries S3 directly via **external schemas/tables** in the Glue
  Data Catalog — no load required.
- **Partition** on filter columns and use **Parquet/ORC + compression** to
  prune data and reduce **bytes scanned** (and cost).
- **Federated query** joins live **RDS/Aurora** data using **Secrets
  Manager**; push predicates down and stage large results locally.
- Redshift reads **Apache Iceberg** tables for open lakehouse formats.
- Govern lake access centrally with **AWS Lake Formation**; Spectrum enforces
  those fine-grained grants.
