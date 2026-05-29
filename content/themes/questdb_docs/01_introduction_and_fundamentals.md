# QuestDB
## 1. Introduction And Fundamentals

QuestDB is a **high-performance, open-source, relational time-series database** designed for fast ingestion and low-latency SQL analytics. It combines a familiar **SQL interface** with purpose-built time-series extensions, a **column-oriented storage engine**, vectorized (SIMD) execution, and a JIT-compiled query engine. As of 2026, QuestDB ships in two editions: the open-source core (Apache 2.0 licensed) and **QuestDB Enterprise**, which adds replication, role-based access control, TLS everywhere, and cloud-object-store tiering.

### What Problem Does QuestDB Solve?

Time-series workloads have a distinctive shape: enormous, append-heavy ingestion streams keyed by time, combined with analytical queries that slice, aggregate, and downsample over time windows. General-purpose databases struggle with this pattern. QuestDB is engineered specifically for it:

- **Ingest** millions of rows per second per instance over the InfluxDB Line Protocol (ILP).
- **Query** with standard SQL plus time-series operators such as `SAMPLE BY`, `LATEST ON`, and `ASOF JOIN`.
- **Store** data in a compact, time-partitioned columnar format that can tier down to Parquet on object storage.

### Core Design Principles

| Principle | Description |
|-----------|-------------|
| **Designated timestamp** | Each table has one column marked as the time axis, enabling time-ordered storage and fast range scans. |
| **Columnar storage** | Each column is a separate memory-mapped file, enabling vectorized reads and high compression. |
| **Time partitioning** | Data is split by `DAY`, `HOUR`, `MONTH`, etc., so queries prune irrelevant partitions. |
| **WAL write path** | A Write-Ahead Log decouples concurrent writers from the columnar store. |
| **SQL-first** | ANSI-style SQL with PostgreSQL wire-protocol compatibility. |

### A First Look

Creating a table and querying it feels like any SQL database, with a few time-series twists:

```sql
CREATE TABLE trades (
    symbol  SYMBOL,
    price   DOUBLE,
    amount  DOUBLE,
    ts      TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL;

SELECT symbol, avg(price)
FROM trades
WHERE ts IN '2026-05-29'
SAMPLE BY 1h;
```

The `SAMPLE BY 1h` clause downsamples to hourly buckets, an operation that would require verbose `date_trunc` + `GROUP BY` gymnastics in a generic database.

### How QuestDB Differs From Other Time-Series Databases

- **Versus InfluxDB**: QuestDB speaks the same ILP ingestion protocol, so existing Telegraf/InfluxDB pipelines can point at QuestDB with minimal change, but you query with real SQL instead of Flux/InfluxQL.
- **Versus TimescaleDB**: QuestDB is a purpose-built engine (not a Postgres extension), so it avoids row-store overhead and offers native columnar performance, while still exposing the Postgres wire protocol for clients.
- **Versus ClickHouse**: Both are columnar and fast, but QuestDB specializes in the time-series shape (designated timestamp, out-of-order ingestion, ASOF joins) and prioritizes streaming ingestion latency.

### Typical Use Cases

- **Financial market data**: tick storage, order books, trade/quote enrichment via ASOF joins.
- **Industrial IoT and sensors**: high-frequency telemetry, predictive maintenance.
- **Application & infrastructure metrics**: replacing or complementing Prometheus long-term storage.
- **Connected vehicles / logistics**: geospatial time-series with geohash types.

### Interfaces At A Glance

QuestDB exposes several network endpoints by default:

| Port | Purpose |
|------|---------|
| 9000 | REST API + Web Console (HTTP) |
| 8812 | PostgreSQL wire protocol (PGWire) |
| 9009 | InfluxDB Line Protocol over TCP |
| 9003 | Prometheus metrics + health check |

The **Web Console** at `http://localhost:9000` provides an interactive SQL editor, import wizard, and schema browser, making it easy to get started without external tooling.

### Open Formats Philosophy

A defining theme in recent QuestDB releases is **openness of storage**. Older partitions can be converted to **Apache Parquet**, allowing external tools (DuckDB, Spark, pandas) to read cold data directly. This positions QuestDB within the modern data stack, bridging operational time-series storage and lakehouse analytics.

### Key Takeaways

- QuestDB is a purpose-built, columnar, SQL time-series database optimized for fast ingestion and low-latency analytics.
- It uses a **designated timestamp**, **time partitioning**, and a **WAL** write path as its foundational concepts.
- Ingest via ILP for throughput; query via SQL over PGWire or REST.
- Time-series SQL extensions (`SAMPLE BY`, `LATEST ON`, `ASOF JOIN`) make it dramatically more ergonomic than general-purpose databases for temporal analytics.
- The Enterprise edition layers on replication, security, and object-store tiering for production deployments.
