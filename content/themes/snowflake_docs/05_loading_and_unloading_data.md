# Snowflake
## 5. Loading & Unloading Data (Stages, COPY, Snowpipe)

Getting data in and out of Snowflake centers on three concepts: **stages** (where files live), the **`COPY INTO`** command (the workhorse for batch movement), and **continuous ingestion** services (**Snowpipe** and **Snowpipe Streaming**). This chapter covers each, plus file formats and unloading.

### Stages

A **stage** is a named pointer to a file location used for loading and unloading. There are two broad kinds:

- **Internal stages** — Cloud storage that Snowflake manages for you.
  - **User stage** (`@~`) — one per user.
  - **Table stage** (`@%mytable`) — one per table.
  - **Named internal stage** (`@my_stage`) — explicitly created, reusable, recommended.
- **External stages** — A reference to *your own* cloud bucket (S3 / Azure Blob / GCS) via a storage integration.

```sql
-- Named internal stage
CREATE STAGE my_int_stage
  FILE_FORMAT = (TYPE = CSV FIELD_OPTIONALLY_ENCLOSED_BY = '"');

-- External stage backed by S3 via a storage integration (secure, no keys in SQL)
CREATE STORAGE INTEGRATION s3_int
  TYPE = EXTERNAL_STAGE
  STORAGE_PROVIDER = 'S3'
  ENABLED = TRUE
  STORAGE_AWS_ROLE_ARN = 'arn:aws:iam::123456789012:role/snowflake-role'
  STORAGE_ALLOWED_LOCATIONS = ('s3://my-bucket/data/');

CREATE STAGE my_ext_stage
  STORAGE_INTEGRATION = s3_int
  URL = 's3://my-bucket/data/'
  FILE_FORMAT = (TYPE = PARQUET);
```

### File formats

A **file format** object captures parsing rules so you don't repeat them.

```sql
CREATE FILE FORMAT csv_ff
  TYPE = CSV
  SKIP_HEADER = 1
  FIELD_OPTIONALLY_ENCLOSED_BY = '"'
  NULL_IF = ('', 'NULL')
  ERROR_ON_COLUMN_COUNT_MISMATCH = FALSE;

CREATE FILE FORMAT json_ff TYPE = JSON STRIP_OUTER_ARRAY = TRUE;
CREATE FILE FORMAT parquet_ff TYPE = PARQUET;
```

### Uploading local files (PUT)

For internal stages, the SnowSQL/driver `PUT` command uploads local files (compressing them by default).

```sql
-- In SnowSQL: upload then load
PUT file:///data/orders/*.csv @my_int_stage AUTO_COMPRESS=TRUE;
LIST @my_int_stage;            -- inspect staged files
```

### Bulk loading with COPY INTO

`COPY INTO <table>` is the primary **batch** load command. It loads staged files using a virtual warehouse you control, tracks load history to avoid reloading the same file, and supports transformations.

```sql
COPY INTO orders
FROM @my_int_stage
FILE_FORMAT = (FORMAT_NAME = csv_ff)
ON_ERROR = 'CONTINUE'          -- skip bad rows; or ABORT_STATEMENT / SKIP_FILE
PURGE = FALSE;                 -- keep files after load

-- Load with column transformation / reordering during COPY
COPY INTO orders (order_id, amount, order_ts)
FROM (
  SELECT $1::INT, $2::NUMBER(12,2), TO_TIMESTAMP($3)
  FROM @my_ext_stage/2026/01/
)
FILE_FORMAT = (FORMAT_NAME = csv_ff);

-- Validate without loading
COPY INTO orders FROM @my_int_stage
  FILE_FORMAT = (FORMAT_NAME = csv_ff)
  VALIDATION_MODE = 'RETURN_ERRORS';
```

**Loading best practices:** aim for compressed files of **roughly 100–250 MB each**; split very large files and avoid huge numbers of tiny files. Match warehouse size to file count (more files = more parallelism benefits from a larger warehouse).

### Continuous loading: Snowpipe

**Snowpipe** loads new files **automatically within minutes** of their arrival in a stage, using **serverless** compute (you don't run a warehouse; you pay per-file compute). It's ideal for micro-batch, file-based pipelines.

```sql
CREATE PIPE orders_pipe
  AUTO_INGEST = TRUE            -- triggered by cloud event notifications (S3/SNS, etc.)
AS
  COPY INTO orders
  FROM @my_ext_stage
  FILE_FORMAT = (FORMAT_NAME = csv_ff);

-- Inspect pipe status and load history
SELECT SYSTEM$PIPE_STATUS('orders_pipe');
SELECT * FROM TABLE(INFORMATION_SCHEMA.COPY_HISTORY(
    TABLE_NAME => 'ORDERS', START_TIME => DATEADD(hour, -1, CURRENT_TIMESTAMP())));
```

Snowpipe can also be driven by the **Snowpipe REST API** (`insertFiles`) for systems that explicitly notify Snowflake of new files.

### Real-time loading: Snowpipe Streaming

**Snowpipe Streaming** ingests data at the **row level in real time**, writing rows directly into tables with **low (often sub-second) latency** and **no intermediate staged files**. It is accessed through the Snowpipe Streaming SDK/connectors (including the **Kafka connector** in streaming mode). Use it when you need fresh streaming data rather than file batches.

```
Producer app / Kafka  ──(rows)──▶  Snowpipe Streaming  ──▶  Snowflake table
                                   (no files, row-level, low latency)
```

Choose your method:

| Method | Latency | Granularity | Compute |
|--------|---------|-------------|---------|
| **COPY INTO** | minutes–on demand | files (batch) | your warehouse |
| **Snowpipe** | ~1 min after file arrives | files (micro-batch) | serverless |
| **Snowpipe Streaming** | sub-second | rows | serverless |

### Unloading data (COPY INTO location)

Exporting works in reverse: `COPY INTO <stage>` writes query results to files.

```sql
COPY INTO @my_ext_stage/exports/orders_
FROM (SELECT * FROM orders WHERE order_ts >= '2026-01-01')
FILE_FORMAT = (TYPE = PARQUET)
HEADER = TRUE
MAX_FILE_SIZE = 134217728      -- 128 MB per file
SINGLE = FALSE
OVERWRITE = TRUE;

-- Then download internal-stage files locally (SnowSQL)
GET @my_int_stage/exports/ file:///local/out/;
```

### Handling errors and re-loads

```sql
-- See rejected rows from the most recent load
SELECT * FROM TABLE(VALIDATE(orders, JOB_ID => '_last'));

-- Force a reload of already-loaded files
COPY INTO orders FROM @my_int_stage
  FILE_FORMAT = (FORMAT_NAME = csv_ff)
  FORCE = TRUE;
```

### Key Takeaways

- **Stages** point to file locations: **internal** (Snowflake-managed) or **external** (your S3/Azure/GCS via a **storage integration**—no keys in SQL).
- **`COPY INTO <table>`** is the batch workhorse; it dedupes by load history, supports in-flight transforms, and `VALIDATION_MODE`. Target **~100–250 MB compressed files**.
- **Snowpipe** auto-loads files within minutes using **serverless** compute (event-driven via `AUTO_INGEST` or REST API).
- **Snowpipe Streaming** writes **rows in real time** with sub-second latency and no staged files (great with the Kafka connector).
- Unload with **`COPY INTO <stage>`** plus a file format; retrieve internal-stage files with `GET`.
