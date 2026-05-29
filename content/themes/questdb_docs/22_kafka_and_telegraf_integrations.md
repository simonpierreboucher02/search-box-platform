# QuestDB
## 22. Kafka And Telegraf Integrations

QuestDB integrates with the broader streaming and metrics ecosystem. Two of the most common pipelines are **Apache Kafka** (via the QuestDB Kafka Connect sink) and **Telegraf** (via the InfluxDB Line Protocol). Both feed QuestDB's high-throughput ingestion path.

### Telegraf Integration

**Telegraf** is a metrics collection agent. Because QuestDB speaks ILP, Telegraf's InfluxDB output plugin can write straight to QuestDB—no custom code:

```toml
# telegraf.conf
[[outputs.influxdb_v2]]
  urls = ["http://questdb-host:9000"]
  # QuestDB accepts ILP over HTTP on port 9000
  # token/bucket/org are placeholders (QuestDB ignores them or uses auth)
  token = "ignored"
  organization = "questdb"
  bucket = "telegraf"

[[inputs.cpu]]
  percpu = true
  totalcpu = true

[[inputs.mem]]
[[inputs.disk]]
```

Each Telegraf measurement becomes a QuestDB table; tags become `SYMBOL` columns; fields become numeric columns. ILP on the ingestion path handles **millions of metrics per second** with sub-millisecond latency, making QuestDB an excellent long-term metrics store.

> Note: some Telegraf setups target the dedicated ILP port (9009 over TCP) or 9000 over HTTP. HTTP is recommended for error feedback and retries.

### Apache Kafka Integration

QuestDB provides a **Kafka Connect sink connector** that consumes records from Kafka topics and writes them to QuestDB over ILP.

#### Sink Connector Configuration

```json
{
  "name": "questdb-sink",
  "config": {
    "connector.class": "io.questdb.kafka.QuestDBSinkConnector",
    "tasks.max": "4",
    "topics": "trades",
    "client.conf.string": "http::addr=questdb-host:9000;",
    "table": "trades",
    "key.converter": "org.apache.kafka.connect.storage.StringConverter",
    "value.converter": "org.apache.kafka.connect.json.JsonConverter",
    "value.converter.schemas.enable": "false",
    "timestamp.field.name": "ts",
    "symbols": "symbol,side"
  }
}
```

Key settings:

| Setting | Purpose |
|---------|---------|
| `client.conf.string` | ILP connection (HTTP recommended) |
| `table` | Target QuestDB table |
| `timestamp.field.name` | Field mapped to designated timestamp |
| `symbols` | Fields to store as `SYMBOL` |
| `tasks.max` | Parallel consumer tasks |

Deploy it like any Kafka Connect connector via the Connect REST API.

#### Exactly-Once Considerations

Kafka delivery is typically **at-least-once**, so combine the sink with QuestDB **deduplication** to keep ingestion idempotent across replays/rebalances:

```sql
ALTER TABLE trades DEDUP ENABLE UPSERT KEYS(ts, symbol, side);
```

### Apache Flink

QuestDB also offers a **Flink** connector (sink) for stream-processing pipelines, writing results to QuestDB over ILP—useful when you need windowing/enrichment in Flink before storage.

### Reference Streaming Architecture

A common end-to-end stack:

```
Producers ──> Kafka ──(QuestDB Kafka sink/ILP)──> QuestDB ──> Grafana (PGWire)
                                                     │
                                              Jupyter / pandas (PGWire / Parquet)
```

QuestDB publishes a streaming-analytics template combining **Kafka (ingest)**, **QuestDB (storage/analytics)**, **Grafana (dashboards)**, and **Jupyter (data science)** to bootstrap such pipelines.

### Operational Tips

- Use **HTTP transport** in `client.conf.string` for retries and error visibility.
- Enable **DEDUP** to neutralize Kafka replays and connector restarts.
- Pre-create tables with correct types, `SYMBOL CAPACITY`, partitioning, and TTL rather than relying solely on auto-creation.
- Scale `tasks.max` (Kafka) and QuestDB apply workers together to keep apply lag low.
- Monitor `wal_tables()` and Prometheus metrics to catch backpressure early.

### Key Takeaways

- **Telegraf** writes to QuestDB via ILP (InfluxDB output plugin)—zero custom code, ideal for metrics.
- The **QuestDB Kafka Connect sink** ingests topics over ILP; map `timestamp.field.name` and `symbols` appropriately.
- Pair Kafka/Flink pipelines with **DEDUP** to handle at-least-once delivery idempotently.
- Prefer **HTTP transport**, pre-create tables, and scale tasks + apply workers together.
- A reference Kafka → QuestDB → Grafana → Jupyter template accelerates streaming-analytics builds.
