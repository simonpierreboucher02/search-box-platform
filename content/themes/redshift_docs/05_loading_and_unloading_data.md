# Amazon Redshift
## 5. Loading and Unloading Data (COPY and UNLOAD)

### Why COPY Instead of INSERT

The **`COPY`** command loads data **in parallel** from Amazon S3, Amazon EMR,
Amazon DynamoDB, or remote SSH hosts, exploiting the MPP architecture so every
slice ingests a share of the input. Single-row `INSERT` statements are
serialized through the leader and are **orders of magnitude slower** — use them
only for tiny lookups or testing. Bulk loads should always use `COPY`.

```sql
-- Anti-pattern for bulk data:
INSERT INTO orders VALUES (1, ...);   -- slow, one row at a time

-- Correct bulk load:
COPY orders FROM 's3://bucket/orders/' IAM_ROLE '...' FORMAT AS PARQUET;
```

### Basic COPY from Amazon S3

```sql
COPY sales_mart.orders
FROM 's3://my-bucket/orders/2026/01/'
IAM_ROLE 'arn:aws:iam::123456789012:role/RedshiftS3Role'
FORMAT AS CSV
IGNOREHEADER 1
DELIMITER ','
DATEFORMAT 'auto'
TIMEFORMAT 'auto'
REGION 'us-east-1';
```

### Supported Source Formats

```sql
-- Columnar formats (recommended for large loads)
COPY t FROM 's3://bucket/data/' IAM_ROLE '...' FORMAT AS PARQUET;
COPY t FROM 's3://bucket/data/' IAM_ROLE '...' FORMAT AS ORC;

-- Semi-structured
COPY t FROM 's3://bucket/data/' IAM_ROLE '...' FORMAT AS JSON 'auto';

-- Delimited text, gzip-compressed
COPY t FROM 's3://bucket/data/' IAM_ROLE '...'
     FORMAT AS CSV GZIP;
```

### Parallelism: Split Your Input Files

To keep all slices busy, **split large inputs into multiple files** so the work
divides evenly across slices. A good rule of thumb:

- Provide a number of files that is a **multiple of the cluster's slice
  count**, so each slice loads roughly equal data.
- Aim for files in the **tens-to-hundreds of MB (compressed)** range; avoid one
  giant file (no parallelism) and avoid millions of tiny files (overhead).
- **Compress** input files (gzip, bzip2, zstd) to cut S3 transfer time.

```text
Bad : s3://bucket/orders/all_data.csv        (1 file → 1 slice loads)
Good: s3://bucket/orders/part-0000.csv.gz ... part-0031.csv.gz
       (32 files → 32 slices load in parallel)
```

Use a **manifest file** to load a precise list of objects (and verify
completeness) instead of a prefix:

```sql
COPY orders FROM 's3://my-bucket/manifests/orders.manifest'
IAM_ROLE '...' FORMAT AS PARQUET MANIFEST;
```

### Automatic Compression on Load

`COPY` can analyze a sample and **apply optimal column encodings
automatically** when loading into an empty table. This is on by default for
empty tables; you can also force or disable it:

```sql
COPY orders FROM 's3://bucket/orders/' IAM_ROLE '...'
FORMAT AS CSV
COMPUPDATE ON          -- (re)compute compression encodings
STATUPDATE ON;         -- update table statistics after load
```

### Handling Errors and Data Quality

```sql
-- Allow a bounded number of bad rows, then inspect failures
COPY orders FROM 's3://bucket/orders/' IAM_ROLE '...'
FORMAT AS CSV MAXERROR 100;

-- Inspect load errors
SELECT starttime, filename, line_number, colname, err_reason
FROM sys_load_error_detail        -- (or stl_load_errors on older systems)
ORDER BY starttime DESC LIMIT 20;
```

Other useful options: `BLANKSASNULL`, `EMPTYASNULL`, `NULL AS '\\N'`,
`TRUNCATECOLUMNS`, `ACCEPTINVCHARS`, `TIMEFORMAT 'epochsecs'`.

### Loading from Other Sources

```sql
-- From DynamoDB
COPY events FROM 'dynamodb://EventsTable'
IAM_ROLE '...' READRATIO 50;

-- From remote SSH hosts (via a manifest describing endpoints/commands)
COPY logs FROM 's3://bucket/ssh-manifest.json'
IAM_ROLE '...' SSH;
```

### Streaming and Continuous Ingestion

- **Streaming ingestion**: create a **materialized view** over a Kinesis Data
  Stream or Amazon MSK (Kafka) topic to pull events with low latency.
- **Auto-copy from S3**: define a **COPY JOB** so new files arriving in an S3
  path are loaded automatically without re-issuing `COPY`.

```sql
-- Auto-copy: continuously ingest new files landing under the prefix
COPY orders FROM 's3://my-bucket/orders/'
IAM_ROLE '...' FORMAT AS PARQUET
JOB CREATE orders_autoload AUTO ON;
```

```sql
-- Streaming ingestion from Kinesis via materialized view
CREATE EXTERNAL SCHEMA kds FROM KINESIS
  IAM_ROLE 'arn:aws:iam::123456789012:role/RedshiftS3Role';

CREATE MATERIALIZED VIEW mv_clicks AUTO REFRESH YES AS
SELECT approximate_arrival_timestamp AS ts,
       JSON_EXTRACT_PATH_TEXT(FROM_VARBYTE(kinesis_data,'utf-8'),'user') AS user
FROM kds."click-stream";
```

### Post-Load Maintenance

After loading, modifying, or deleting significant data:

```sql
-- Reclaim space and re-sort rows (RA3 often automates this)
VACUUM orders;          -- VACUUM FULL | SORT ONLY | DELETE ONLY | REINDEX

-- Refresh planner statistics
ANALYZE orders;
```

On modern Redshift, **Auto VACUUM** and **Auto ANALYZE** run in the background,
but explicit runs are useful after very large batch loads.

### UNLOAD: Exporting Query Results to S3

**`UNLOAD`** writes the result of a query to **multiple files in S3** in
parallel (text, CSV, JSON, or **Parquet**). Parquet is up to ~2x faster to
unload and uses up to ~6x less S3 storage than text.

```sql
UNLOAD ('SELECT * FROM fact_sales WHERE date_key >= 20260101')
TO 's3://my-bucket/exports/sales_2026/'
IAM_ROLE 'arn:aws:iam::123456789012:role/RedshiftS3Role'
FORMAT AS PARQUET
PARTITION BY (date_key)
ALLOWOVERWRITE
MAXFILESIZE 256 MB;
```

Common `UNLOAD` options:

```sql
UNLOAD ('SELECT ...')
TO 's3://bucket/csv/'
IAM_ROLE '...'
FORMAT AS CSV
HEADER
GZIP
PARALLEL ON                 -- one file per slice (default)
MANIFEST                    -- write a manifest of output files
ENCRYPTED                   -- SSE-S3 by default; or KMS_KEY_ID for SSE-KMS
CLEANPATH;                  -- remove existing files in the target path first
```

Use `PARALLEL OFF` only when you need a single output file (slower, no
parallelism). To reload unloaded data, point `COPY` at the same prefix or
manifest.

### Idempotent Load Patterns

- Load into a **staging table**, validate, then **swap or merge** into the
  target with a transaction.
- Use a **MERGE** statement (upsert) for change-data-capture style loads:

```sql
MERGE INTO orders USING staging_orders s
ON orders.order_id = s.order_id
WHEN MATCHED THEN UPDATE SET total_amount = s.total_amount, status = s.status
WHEN NOT MATCHED THEN INSERT VALUES (s.order_id, s.customer_id, s.order_ts,
                                     s.status, s.total_amount);
```

### Key Takeaways

- Always bulk-load with **`COPY`** (parallel, MPP-aware); reserve `INSERT` for
  trivial cases.
- **Split and compress input files** (multiple of slice count) and consider a
  **manifest** for precise, verifiable loads.
- Let `COPY` apply **automatic compression** and update statistics; check
  `sys_load_error_detail` for rejected rows.
- For continuous ingestion use **auto-copy JOBs** or **streaming ingestion
  materialized views** (Kinesis/MSK).
- Export with **`UNLOAD`** to parallel S3 files; prefer **Parquet** for speed
  and storage, and run **VACUUM/ANALYZE** (or rely on Auto) after big loads.
