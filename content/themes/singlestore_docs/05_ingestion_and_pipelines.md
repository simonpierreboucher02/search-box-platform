# SingleStore
## 5. Ingestion and Pipelines

Getting data in is a first-class concern in SingleStore. Beyond ordinary `INSERT`, the platform provides **Pipelines** — a native, parallel, **exactly-once** streaming ingest mechanism — plus high-throughput bulk loaders. This chapter covers all the main paths.

### Loading Approaches

| Method | Use case |
|--------|----------|
| `INSERT` / `INSERT ... SELECT` | App writes, ETL transforms inside the DB. |
| `LOAD DATA` | One-shot bulk file load (CSV/TSV/JSON/Avro/Parquet). |
| **Pipelines** (`CREATE PIPELINE`) | Continuous streaming from Kafka, S3, Azure, GCS, HDFS, filesystem. |
| Replication / `singlestore-flow` (CDC) | Replicate from MySQL and other sources. |

### LOAD DATA (Bulk)

```sql
LOAD DATA INFILE '/data/customers.csv'
INTO TABLE customers
FIELDS TERMINATED BY ','
ENCLOSED BY '"'
LINES TERMINATED BY '\n'
IGNORE 1 LINES
(customer_id, name, email, @signup)
SET signup_date = STR_TO_DATE(@signup, '%Y-%m-%d');
```

`LOAD DATA` is parallelized across leaves and supports column expressions, skipping errors, and JSON/Parquet/Avro formats.

### Pipelines: The Core Concept

A **Pipeline** is a persistent, declarative ingest job that the cluster runs continuously. SingleStore tracks the exact offset/file already consumed in cluster metadata, giving **exactly-once semantics** even across leaf failures. Each partition pulls its own slice of the source in parallel, so throughput scales with the cluster.

Lifecycle:

```sql
CREATE PIPELINE ...;   -- define
START PIPELINE  mypipe;
STOP PIPELINE   mypipe;
TEST PIPELINE   mypipe LIMIT 5;   -- dry-run: see what rows would load
SHOW PIPELINES;
DROP PIPELINE   mypipe;
```

### Kafka Pipeline

```sql
CREATE PIPELINE orders_kafka AS
LOAD DATA KAFKA 'broker1:9092,broker2:9092/orders-topic'
CONFIG '{
    "security.protocol": "SASL_SSL",
    "sasl.mechanism": "PLAIN",
    "sasl.username": "API_KEY"
}'
CREDENTIALS '{ "sasl.password": "API_SECRET" }'
SKIP DUPLICATE KEY ERRORS
INTO TABLE orders
FORMAT JSON (
    order_id    <- order_id,
    customer_id <- customer_id,
    amount      <- amount,
    order_ts    <- ts
);

START PIPELINE orders_kafka;
```

Listing multiple brokers gives availability. Each Kafka partition is consumed by a SingleStore partition, parallelizing ingest. Offsets are committed in SingleStore metadata, not Kafka, ensuring exactly-once.

### S3 Pipeline

```sql
CREATE PIPELINE events_s3 AS
LOAD DATA S3 's3://my-bucket/events/'
CONFIG '{ "region": "us-east-1" }'
CREDENTIALS '{
    "aws_access_key_id": "AKIA...",
    "aws_secret_access_key": "...."
}'
INTO TABLE events
FORMAT PARQUET (
    event_id   <- event_id,
    user_id    <- user_id,
    event_type <- type,
    event_ts   <- ts
);
```

The S3 pipeline lists the bucket/prefix and ingests new objects as they appear; each file is processed exactly once. You may use an IAM **role ARN** (`"role_arn": "arn:aws:iam::123:role/loader"`) instead of static keys. Required permissions: `s3:GetObject`, `s3:ListBucket`.

### Pipelines with Transforms

A pipeline can pipe each record through an external transform program (executable / script) before loading — useful for decoding, enrichment, or format conversion:

```sql
CREATE PIPELINE enriched AS
LOAD DATA S3 's3://my-bucket/raw/'
CREDENTIALS '{ "aws_access_key_id": "...", "aws_secret_access_key": "..." }'
WITH TRANSFORM ('http://download-host/transform.tar.gz', 'transform.py', '')
INTO TABLE enriched_events;
```

### Pipelines INTO Stored Procedure

For complex routing (fan-out to several tables, conditional upserts, dedup), load into a stored procedure that receives the batch as a query-typed argument:

```sql
DELIMITER //
CREATE PROCEDURE load_orders(batch QUERY(order_id BIGINT, amount DECIMAL(12,2)))
AS BEGIN
    INSERT INTO orders (order_id, amount)
    SELECT order_id, amount FROM batch
    ON DUPLICATE KEY UPDATE amount = VALUES(amount);
END //
DELIMITER ;

CREATE PIPELINE orders_proc AS
LOAD DATA KAFKA 'broker:9092/orders'
INTO PROCEDURE load_orders
FORMAT JSON (order_id <- id, amount <- amt);
```

### Monitoring Pipelines

```sql
SELECT * FROM information_schema.PIPELINES_BATCHES_SUMMARY
WHERE pipeline_name = 'orders_kafka'
ORDER BY batch_id DESC LIMIT 10;

SELECT * FROM information_schema.PIPELINES_ERRORS
WHERE pipeline_name = 'orders_kafka';
```

`BATCH_STATE`, `ROWS_STREAMED`, and latency columns tell you whether a pipeline is keeping up. Errors surface in `PIPELINES_ERRORS` and can be skipped or stopped-on depending on policy.

### Best Practices

- **Match parallelism**: more Kafka partitions / more S3 files → more parallel ingest. Keep source partitions ≥ DB partitions.
- **Use `SKIP DUPLICATE KEY ERRORS` or `SKIP PARSER ERRORS`** deliberately; monitor `PIPELINES_ERRORS`.
- **Prefer columnstore targets** for high-volume streams (cheap storage, compression).
- **Batch size** is auto-managed, but right-size source files (avoid millions of tiny S3 objects).
- **Pipelines are durable**: they resume from the committed offset after restarts/failover.

### Key Takeaways

- **Pipelines** are SingleStore's native streaming ingest: declarative, parallel-per-partition, and **exactly-once** because offsets live in cluster metadata.
- A single `CREATE PIPELINE` statement ingests from **Kafka, S3, Azure Blob, GCS, HDFS, or filesystem** in CSV/JSON/Avro/Parquet.
- Use `WITH TRANSFORM` for preprocessing and `INTO PROCEDURE` for complex routing/upserts.
- `TEST PIPELINE` dry-runs before `START`; monitor via `PIPELINES_BATCHES_SUMMARY` and `PIPELINES_ERRORS`.
- For one-shot loads use `LOAD DATA`; for CDC from MySQL use replication / SingleStore Flow.
