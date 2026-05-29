# Apache Doris
## 5. Data Ingestion (Stream Load, Broker Load, Routine Load, Flink/Kafka)

Apache Doris supports both **real-time** and **batch** ingestion through several
purpose-built load methods, plus first-class ecosystem connectors for **Flink**
and **Kafka**. Every load runs as a **transaction** and is atomic with respect to
a labeled job.

### Load Methods at a Glance

| Method | Source | Mode | Typical use |
|--------|--------|------|-------------|
| **Stream Load** | Local file / HTTP stream | Synchronous, push | Micro-batches, app integrations |
| **Broker Load** | HDFS / object storage | Asynchronous, pull | Large batch from data lake |
| **Routine Load** | Kafka topic | Continuous, pull | Streaming from Kafka |
| **INSERT INTO** | SQL / `SELECT` / table-valued fns | Synchronous | Small inserts, ETL, S3 file query |
| **Flink Connector** | Flink / Flink CDC | Streaming | Exactly-once CDC pipelines |
| **Kafka Connector** | Kafka Connect | Streaming | Avro/Protobuf/JSON from Kafka |

### Stream Load

Stream Load pushes data over **HTTP PUT** to a BE (or via the FE, which
redirects). It is synchronous: the response tells you immediately whether the
load succeeded.

```bash
# CSV file
curl --location-trusted -u root:password \
  -H "label:order_load_20260529_01" \
  -H "column_separator:," \
  -H "columns:order_id,order_date,amount" \
  -T orders.csv \
  http://fe_host:8030/api/demo/orders/_stream_load
```

```bash
# JSON file
curl --location-trusted -u root:password \
  -H "label:user_load_20260529_01" \
  -H "format:json" \
  -H "jsonpaths:[\"$.user_id\",\"$.email\"]" \
  -H "strip_outer_array:true" \
  -T users.json \
  http://fe_host:8030/api/demo/users/_stream_load
```

Useful headers: `label` (idempotency/dedup), `where` (filter), `max_filter_ratio`
(tolerated bad rows), `merge_type` (`APPEND`/`DELETE`/`MERGE`),
`partial_columns:true` (partial update on MoW Unique tables).

### Broker Load

Broker Load is an **asynchronous** job that pulls large files from **HDFS or
object storage** (S3/OSS) directly into BEs.

```sql
LOAD LABEL demo.sales_batch_20260529
(
    DATA INFILE("s3://my-bucket/sales/2026-05-29/*.parquet")
    INTO TABLE daily_sales
    FORMAT AS "parquet"
    (sale_date, store_id, product_id, total_amount, order_count)
)
WITH S3
(
    "s3.endpoint"   = "s3.us-east-1.amazonaws.com",
    "s3.region"     = "us-east-1",
    "s3.access_key" = "AKIA...",
    "s3.secret_key" = "..."
)
PROPERTIES
(
    "timeout"          = "3600",
    "max_filter_ratio" = "0.01"
);

-- Track progress:
SHOW LOAD WHERE LABEL = "sales_batch_20260529"\G
```

### Routine Load

Routine Load creates a **persistent job** that continuously consumes a **Kafka**
topic and writes to a table. It supports CSV and JSON.

```sql
CREATE ROUTINE LOAD demo.events_kafka ON web_events
COLUMNS TERMINATED BY ",",
COLUMNS(event_time, user_id, event_type, url, bytes_sent)
PROPERTIES
(
    "desired_concurrent_number" = "3",
    "max_batch_interval"        = "10",
    "max_batch_rows"            = "300000",
    "format"                    = "csv"
)
FROM KAFKA
(
    "kafka_broker_list"  = "10.1.3.50:9092,10.1.3.51:9092",
    "kafka_topic"        = "web-events",
    "property.group.id"  = "doris-events",
    "property.kafka_default_offsets" = "OFFSET_BEGINNING"
);
```

Manage the job:

```sql
SHOW ROUTINE LOAD FOR demo.events_kafka\G
PAUSE  ROUTINE LOAD FOR demo.events_kafka;
RESUME ROUTINE LOAD FOR demo.events_kafka;
STOP   ROUTINE LOAD FOR demo.events_kafka;
```

For JSON, set `"format" = "json"` and supply `"jsonpaths"`.

### INSERT INTO and Table-Valued Functions

`INSERT INTO` works for small inserts and for ETL from query results, including
directly reading external files via the **`S3` / `HDFS` table-valued functions**:

```sql
INSERT INTO demo.orders
SELECT order_id, order_date, amount
FROM S3 (
    "uri"        = "s3://my-bucket/orders/2026-05-29/data.parquet",
    "format"     = "parquet",
    "s3.endpoint"= "s3.us-east-1.amazonaws.com",
    "s3.region"  = "us-east-1",
    "s3.access_key" = "AKIA...",
    "s3.secret_key" = "..."
);
```

### Flink Doris Connector

The **Flink Doris Connector** reads from and writes to Doris, and integrates
**Flink CDC** for full-database synchronization from upstream databases such as
MySQL. Under the hood it batches records during each Flink checkpoint and flushes
them via **Stream Load**, providing **exactly-once** semantics with two-phase
commit.

```sql
-- Flink SQL: define a Doris sink table
CREATE TABLE doris_sink (
    user_id  BIGINT,
    email    STRING,
    PRIMARY KEY (user_id) NOT ENFORCED
) WITH (
    'connector'    = 'doris',
    'fenodes'      = '10.1.3.10:8030',
    'table.identifier' = 'demo.users',
    'username'     = 'root',
    'password'     = 'password',
    'sink.label-prefix' = 'flink_users',
    'sink.enable-2pc'   = 'true'
);

INSERT INTO doris_sink SELECT user_id, email FROM source_stream;
```

For whole-database CDC, the connector ships a **Flink CDC** entrypoint that
auto-creates Doris tables and streams MySQL changes (insert/update/delete) into
Unique Key (MoW) tables.

### Kafka Connector (Kafka Connect)

The **Doris Kafka Connector** is a Kafka Connect sink that natively parses
complex formats including **Avro and Protobuf** (via Schema Registry) as well as
JSON, writing directly into Doris.

```json
{
  "name": "doris-sink-connector",
  "config": {
    "connector.class": "org.apache.doris.kafka.connector.DorisSinkConnector",
    "topics": "web-events",
    "doris.urls": "10.1.3.10",
    "doris.http.port": "8030",
    "doris.query.port": "9030",
    "doris.user": "root",
    "doris.password": "password",
    "doris.database": "demo",
    "doris.topic2table.map": "web-events:web_events",
    "converter.mode": "record_value"
  }
}
```

### Reliability, Labels, and Atomicity

- Every load carries a **`label`**. Reusing a label is rejected if a prior load
  with that label succeeded, giving **idempotent, at-least-once → effectively
  exactly-once** ingestion when you control labels.
- Each load is a **transaction**: it either fully commits and becomes visible, or
  is aborted — no partial visibility.
- Tune **`max_filter_ratio`** to control tolerance for malformed rows; inspect
  the returned `ErrorURL` to debug rejected records.

### Choosing a Method

```text
Local file / app push, need immediate result --> Stream Load
Big files already in S3/HDFS                  --> Broker Load (or INSERT + S3 fn)
Continuous Kafka stream, SQL-managed          --> Routine Load
Complex pipelines / CDC / exactly-once        --> Flink Doris Connector
Avro/Protobuf via Kafka Connect ecosystem     --> Doris Kafka Connector
```

### Key Takeaways

- Doris ingests via **Stream Load** (HTTP push, synchronous), **Broker Load**
  (batch pull from HDFS/object storage), **Routine Load** (continuous Kafka), and
  **INSERT INTO** (incl. S3/HDFS table-valued functions).
- The **Flink Doris Connector** (with **Flink CDC**) provides **exactly-once**
  streaming and whole-database synchronization; the **Kafka Connector** handles
  **Avro/Protobuf/JSON** through Kafka Connect.
- Every load is a **labeled transaction** — atomic and idempotent — with
  `max_filter_ratio` controlling bad-row tolerance.
- Combine **Routine Load / Flink CDC** with **Unique Key (MoW)** tables and
  **partial column updates** for real-time upsert pipelines.
- Match the method to the source: push vs. pull, batch vs. stream, simple vs.
  CDC/exactly-once.
