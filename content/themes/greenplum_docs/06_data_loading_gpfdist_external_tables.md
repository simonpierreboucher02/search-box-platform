# Greenplum
## 6. Data Loading: gpfdist, External Tables, and COPY

Loading data quickly is where MPP shines — or stalls. A single-threaded load through the coordinator wastes the cluster; **parallel loading** through **gpfdist** and **external tables** uses all segments at once. This chapter covers the loading toolbox, from simple `COPY` to high-throughput `gpfdist`, plus error handling and best practices.

### The Loading Toolbox

| Method | Parallel? | Path | Best for |
|--------|-----------|------|----------|
| **`COPY`** | No (via coordinator) | Coordinator → segments | Small files, quick loads |
| **`gpfdist` + external table** | Yes (all segments) | ETL host ↔ segments directly | High-volume parallel loads |
| **`gpload`** | Yes (wraps gpfdist) | YAML control file | Scripted/repeatable loads |
| **`gpfdists`** | Yes (TLS) | Encrypted gpfdist | Secure parallel loads |
| **`COPY ... ON SEGMENT`** | Yes | Local per-segment files | Special bulk patterns / backup |
| **PXF / S3 external** | Yes | External data sources | Lakehouse, HDFS, S3, JDBC |

### COPY — Simple but Serial

`COPY` streams a file through the **coordinator**, which routes rows to segments. It is convenient for small datasets but the coordinator is a bottleneck for large ones.

```sql
-- Load from a file readable by the coordinator process
COPY sales FROM '/data/loads/sales.csv'
  WITH (FORMAT csv, HEADER true, DELIMITER ',');

-- Client-side load via psql \copy (file lives on the client)
\copy sales FROM 'sales.csv' WITH (FORMAT csv, HEADER true)

-- Unload (export) a query result
COPY (SELECT * FROM sales WHERE sale_date >= '2026-01-01')
  TO '/data/exports/jan.csv' WITH (FORMAT csv, HEADER true);
```

### gpfdist — Parallel File Distribution

**`gpfdist`** is Greenplum's parallel file server. You run it on the **ETL/staging host**; segments connect to it directly and pull their share of the file **in parallel**, bypassing the coordinator entirely. This is the recommended high-throughput method.

```bash
# Start a gpfdist server on the ETL host, serving a directory on port 8081
gpfdist -d /data/staging -p 8081 -l /var/log/gpfdist.log &

# For records larger than the 32 KB default, raise the max line length
gpfdist -d /data/staging -p 8081 -m 1048576 &
```

**Best practice:** run **one gpfdist per NIC** on the ETL host and split source files evenly across them to maximize network bandwidth.

```bash
# Two NICs -> two gpfdist instances on different ports
gpfdist -d /data/staging -p 8081 &
gpfdist -d /data/staging -p 8082 &
```

### Readable External Tables (Load)

A **readable external table** maps a gpfdist `LOCATION` to a table definition. `SELECT`/`INSERT...SELECT` then loads data in parallel.

```sql
CREATE EXTERNAL TABLE ext_sales (
    sale_id bigint, sale_date date, customer_id int, amount numeric(12,2)
)
LOCATION (
  'gpfdist://etl-host:8081/sales_*.csv',
  'gpfdist://etl-host:8082/sales_*.csv'
)
FORMAT 'CSV' (HEADER DELIMITER ',')
LOG ERRORS SEGMENT REJECT LIMIT 1000 ROWS;

-- Parallel load: every segment pulls its share from gpfdist
INSERT INTO sales SELECT * FROM ext_sales;
```

### Error Handling: LOG ERRORS and REJECT LIMIT

`SEGMENT REJECT LIMIT` aborts the load if too many rows error; `LOG ERRORS` captures bad rows for inspection instead of failing the whole batch.

```sql
-- Inspect rejected rows captured by LOG ERRORS
SELECT * FROM gp_read_error_log('ext_sales');

-- Clear the error log when done
SELECT gp_truncate_error_log('ext_sales');
```

`SEGMENT REJECT LIMIT n ROWS` or `n PERCENT` sets the tolerance per segment before the operation aborts.

### Writable External Tables (Unload)

A **writable external table** exports query results in parallel through gpfdist.

```sql
CREATE WRITABLE EXTERNAL TABLE ext_sales_out (LIKE sales)
LOCATION ('gpfdist://etl-host:8081/out/sales_export_<SEGID>.csv')
FORMAT 'CSV' (HEADER DELIMITER ',')
DISTRIBUTED BY (customer_id);

INSERT INTO ext_sales_out SELECT * FROM sales WHERE sale_date >= '2026-01-01';
```

### gpload — YAML-Driven Loading

**`gpload`** wraps gpfdist and external tables behind a declarative **YAML** control file, useful for repeatable/scripted pipelines.

```yaml
# load_sales.yml
VERSION: 1.0.0.1
DATABASE: analytics
USER: gpadmin
HOST: gp-coordinator
PORT: 5432
GPLOAD:
  INPUT:
    - SOURCE:
        LOCAL_HOSTNAME: [ etl-host ]
        PORT: 8081
        FILE: [ /data/staging/sales_*.csv ]
    - FORMAT: csv
    - HEADER: true
    - ERROR_LIMIT: 1000
  OUTPUT:
    - TABLE: sales
    - MODE: INSERT
  PRELOAD:
    - TRUNCATE: false
```

```bash
gpload -f load_sales.yml
```

> Caution: `gpload` creates and drops external tables on each run, which can cause **catalog bloat** at very high frequency. For maximum performance and minimal catalog churn, prefer reusing **gpfdist external tables** directly.

### Loading From Object Stores and Lakehouses (PXF)

The **Platform Extension Framework (PXF)** provides external tables over S3, HDFS, Hive, JDBC sources, and more.

```sql
CREATE EXTERNAL TABLE ext_s3_parquet (id bigint, ts timestamptz, val numeric)
LOCATION ('pxf://my-bucket/events/?PROFILE=s3:parquet&SERVER=s3srv')
FORMAT 'CUSTOM' (FORMATTER='pxfwritable_import');

INSERT INTO fact_events SELECT * FROM ext_s3_parquet;
```

### Loading Performance Best Practices

- **Drop indexes** before bulk loads into existing tables; recreate after (faster than incremental index maintenance).
- Load into **append-optimized** tables for the lowest write overhead.
- Run **one gpfdist per NIC**; split files evenly; for `gpload`, run multiple instances when resources allow.
- Use **`LOG ERRORS` + `SEGMENT REJECT LIMIT`** so a few bad rows don't kill a large load.
- Run **`ANALYZE`** (or rely on auto-analyze) after big loads so the optimizer has fresh statistics.
- For staging tables with no good key, use `DISTRIBUTED RANDOMLY` to avoid skew during load.

```sql
-- Post-load hygiene
ANALYZE sales;
VACUUM sales;          -- if many updates/deletes occurred during load
```

### Key Takeaways

- **`COPY`** is simple but serial through the coordinator — fine for small data, a bottleneck for large.
- **`gpfdist` + external tables** is the high-throughput method: segments pull data **in parallel** directly from the ETL host.
- Run **one gpfdist per NIC**, split source files evenly, and raise `-m` for records over 32 KB.
- Use **`LOG ERRORS` + `SEGMENT REJECT LIMIT`** for resilient loads; inspect rejects with `gp_read_error_log()`.
- **`gpload`** offers YAML-driven repeatability (watch for catalog bloat); **PXF** loads from S3/HDFS/JDBC; always **`ANALYZE`** after large loads.
