# Google BigQuery
## 5. Loading & Streaming Data: Batch Loads, Streaming Inserts & External Tables

### Choosing an Ingestion Strategy

BigQuery offers several ways to get data in. The right choice depends on **latency requirements**, **volume**, and **cost**:

| Method | Latency | Cost | Best for |
|--------|---------|------|----------|
| **Batch load** (from GCS/local) | Minutes | **Free** | Hourly/daily bulk loads |
| **Storage Write API** | Seconds | ~$0.025/GB (streaming mode) | Real-time pipelines |
| **Legacy streaming (`tabledata.insertAll`)** | Seconds | ~$0.05/GB | Legacy pipelines (avoid for new work) |
| **External tables** | Query-time | No load cost | Small, rarely queried data; data lakes |
| **Data Transfer Service** | Scheduled | Varies | SaaS connectors (Google Ads, etc.) |

> **Rule of thumb:** Batch-load whenever you can (it's free). Use the **Storage Write API** for real-time. Use **external tables** for data you don't want to copy. All new streaming pipelines should use the **Storage Write API** — it supersedes the legacy streaming insert API with higher throughput, lower cost, and exactly-once semantics.

### Batch Loading

Batch loads are **atomic**: either all rows load or none do. Supported source formats include **CSV, JSON (newline-delimited), Avro, Parquet, ORC**, and Datastore/Firestore exports. Avro and Parquet are preferred for large loads because they are self-describing and split efficiently.

#### Load from Cloud Storage (CLI)

```bash
# Load newline-delimited JSON from GCS, auto-detecting the schema
bq load --source_format=NEWLINE_DELIMITED_JSON \
  --autodetect \
  my-analytics-prod:sales.orders \
  gs://my-bucket/orders/*.json

# Load Parquet (schema comes from the files)
bq load --source_format=PARQUET \
  my-analytics-prod:sales.events \
  gs://my-bucket/events/*.parquet
```

#### Load with SQL

```sql
LOAD DATA INTO `my-analytics-prod.sales.orders`
FROM FILES (
  format = 'PARQUET',
  uris = ['gs://my-bucket/orders/*.parquet']
);
```

#### Write dispositions

Control how a load interacts with existing data:

```bash
bq load --replace ...     # WRITE_TRUNCATE: overwrite the table
bq load --noreplace ...   # WRITE_APPEND  (default): append rows
# WRITE_EMPTY: only succeed if the table is empty
```

#### Load best practices

- Prefer **Avro/Parquet** over CSV/JSON for speed and reliability.
- For large loads, **many medium files** parallelize better than one giant file or millions of tiny files. Target file sizes in the hundreds of MB.
- Loads do not consume your query slots and **do not cost query dollars**.

### Streaming with the Storage Write API

The **Storage Write API** is the modern, unified ingestion API. It combines **streaming** and **batch** into one high-performance interface and supports **exactly-once delivery** via stream offsets.

It offers several stream types:
- **Default stream** — simplest; at-least-once semantics, data available immediately.
- **Committed type** — exactly-once, rows available as soon as committed (real-time).
- **Pending type** — buffered then committed atomically (batch-style, all-or-nothing).
- **Buffered type** — row-level control over when data becomes visible.

#### Python example (default stream)

```python
from google.cloud import bigquery_storage_v1
from google.cloud.bigquery_storage_v1 import types, writer
from google.protobuf import descriptor_pb2

client = bigquery_storage_v1.BigQueryWriteClient()
parent = client.table_path("my-analytics-prod", "sales", "events")
write_stream = f"{parent}/streams/_default"

# (In practice you build an AppendRowsRequest with serialized protobuf rows)
# The default stream makes rows queryable within seconds with at-least-once delivery.
```

For most teams, higher-level frameworks (Dataflow, Apache Beam's BigQueryIO, or the BigQuery client's streaming helpers) wrap the Storage Write API so you do not hand-write protobuf.

#### Streaming buffer note

Freshly streamed rows land in a **streaming buffer** before being written to columnar storage. They are immediately queryable, but clustering/partitioning benefits on that newest data are delayed until background reorganization completes.

### External Tables

An **external table** lets you query data that **stays in its source** (Cloud Storage, Google Drive, Bigtable, Cloud SQL via federation). Nothing is loaded into BigQuery storage.

```sql
-- Define an external table over Parquet files in GCS
CREATE EXTERNAL TABLE `my-analytics-prod.lake.raw_events`
OPTIONS (
  format = 'PARQUET',
  uris = ['gs://my-data-lake/events/*.parquet']
);

-- Query it like any table
SELECT COUNT(*) FROM `my-analytics-prod.lake.raw_events`;
```

External tables trade performance for flexibility: no storage cost and no copy step, but queries are slower and you lose features like clustering. They are best for **small, infrequently queried** data or as the ingestion edge of a data lake. For frequently queried lake data, prefer **BigLake tables**, which add metadata caching, fine-grained security, and better performance over open formats.

### Federated and Scheduled Ingestion

- **BigQuery Data Transfer Service (DTS)** automates scheduled imports from sources like Google Ads, YouTube, Cloud Storage, Amazon S3, and other warehouses.
- **Federated queries** (`EXTERNAL_QUERY`) let you reach into Cloud SQL or Spanner live:

```sql
SELECT * FROM EXTERNAL_QUERY(
  'my-analytics-prod.us.my_cloudsql_conn',
  'SELECT id, name FROM customers WHERE active = true'
);
```

### MERGE for Upserts

For change-data-capture or upsert patterns after loading into a staging table:

```sql
MERGE `my-analytics-prod.sales.orders` AS target
USING `my-analytics-prod.staging.orders_delta` AS source
ON target.order_id = source.order_id
WHEN MATCHED THEN
  UPDATE SET amount = source.amount, order_date = source.order_date
WHEN NOT MATCHED THEN
  INSERT (order_id, customer, amount, order_date)
  VALUES (source.order_id, source.customer, source.amount, source.order_date);
```

### Key Takeaways

- **Batch loading from Cloud Storage is free** — use it whenever latency permits; loads are **atomic**.
- Prefer **Avro/Parquet** and appropriately sized files for fast, reliable loads.
- For real-time ingestion, use the **Storage Write API** (exactly-once, higher throughput, ~half the cost of legacy streaming). Avoid the legacy `insertAll` API for new pipelines.
- **External / BigLake tables** query data in place with no load step — ideal for data lakes and infrequently accessed data.
- Use the **Data Transfer Service** for scheduled SaaS imports and **`EXTERNAL_QUERY`** for live federation.
- Use **`MERGE`** for upsert and change-data-capture patterns.
