# InfluxDB
## 1. Introduction and Fundamentals

### What Is InfluxDB?

**InfluxDB** is a purpose-built **time series database (TSDB)** developed by **InfluxData**. It is designed to ingest, store, query, and analyze large volumes of timestamped data with high throughput and low latency. Time series data is any data with an associated timestamp: server metrics, application telemetry, IoT sensor readings, financial ticks, network monitoring, and real-time analytics workloads.

Unlike general-purpose relational databases, InfluxDB is optimized for the dominant access pattern of time series workloads: **append-heavy writes** of new points and **range queries** over time windows, frequently combined with aggregation, downsampling, and grouping.

### Why Time Series Databases Exist

Time series workloads have characteristics that strain traditional databases:

- **Extremely high write rates** — millions of points per second are common.
- **Append-only nature** — data is rarely updated; old points are immutable.
- **Time-bounded queries** — most queries scan a recent or specific time window.
- **Retention and expiration** — old data is often downsampled or deleted automatically.
- **High cardinality** — many distinct series (combinations of identifiers).

A purpose-built TSDB like InfluxDB applies **columnar storage**, **time-based partitioning**, **aggressive compression**, and **time-aware query engines** to handle these patterns efficiently.

### The InfluxDB Version Landscape (2026)

InfluxDB has evolved through several major architectures. Understanding which version you are using is essential because the storage engine, query languages, and APIs differ substantially.

| Version | Storage Engine | Query Languages | Status (2026) |
|---------|---------------|-----------------|---------------|
| InfluxDB 1.x | TSM | InfluxQL | Legacy, maintenance |
| InfluxDB 2.x | TSM | Flux, InfluxQL | Supported, mature |
| InfluxDB 3 Core | InfluxDB 3 engine (IOx) | SQL, InfluxQL | Current, open source |
| InfluxDB 3 Enterprise | InfluxDB 3 engine (IOx) | SQL, InfluxQL | Current, commercial |
| InfluxDB Cloud Serverless / Dedicated / Clustered | InfluxDB 3 engine | SQL, InfluxQL | Managed cloud |

**InfluxDB 3** represents a ground-up rewrite in **Rust**, built on the **FDAP stack**: **Apache Flight**, **Apache DataFusion**, **Apache Arrow**, and **Apache Parquet**. It introduced native **SQL** support and **unlimited cardinality** — a fundamental departure from the TSM-based 1.x/2.x lineage.

### The Two Free/Commercial Tiers of InfluxDB 3

- **InfluxDB 3 Core**: A free, open source, single-node build focused on real-time, recent data workloads. It became generally available in April 2025. It is ideal for edge, development, and lightweight production use cases. Core limits historical query windows and is single-node.
- **InfluxDB 3 Enterprise**: Builds on Core, adding multi-node clustering, high availability, read replicas, dedicated compaction, historical data querying without time-range limits, and advanced security. It targets production deployments.

### Core Concepts You Will Use Constantly

- **Database / Bucket**: A named container for time series data (called a *bucket* in v2; *database* in v3).
- **Measurement / Table**: A logical grouping of points (a *measurement* in v1/v2; a *table* in v3 terminology, though "measurement" persists).
- **Tags**: Indexed key/value metadata used for filtering and grouping (string values).
- **Fields**: The actual measured values (numeric, string, boolean).
- **Timestamp**: Every point carries a timestamp, by default in nanosecond precision (UTC).
- **Series**: A unique combination of measurement + tag set (+ field key in some contexts).
- **Line protocol**: The text format used to write data into InfluxDB.

### A First Example: Line Protocol

The fundamental write format across all versions is **line protocol**:

```
weather,location=us-midwest,station=A temperature=82.0,humidity=71.0 1672531200000000000
```

This single line says: into the `weather` measurement, with tags `location=us-midwest` and `station=A`, write fields `temperature=82.0` and `humidity=71.0` at the given nanosecond timestamp.

### A First Query (InfluxDB 3, SQL)

```sql
SELECT mean(temperature) AS avg_temp, location
FROM weather
WHERE time >= now() - INTERVAL '1 hour'
GROUP BY location;
```

### Where InfluxDB Fits in an Architecture

InfluxDB rarely stands alone. A typical stack includes:

- **Telegraf** — the metrics collection agent that writes to InfluxDB.
- **InfluxDB** — storage and query layer.
- **Grafana** or **InfluxDB Explorer** — visualization and dashboards.
- **Client libraries** (Python, Go, JavaScript, Java, etc.) — application integration.

This combination historically formed the **TICK stack** (Telegraf, InfluxDB, Chronograf, Kapacitor), though Chronograf and Kapacitor are largely superseded in the v3 era by **InfluxDB Explorer**, **Grafana**, and the **Processing Engine**.

### Key Takeaways

- InfluxDB is a purpose-built time series database optimized for high-write, time-range query workloads.
- The 2026 landscape centers on **InfluxDB 3** (Core and Enterprise), a Rust rewrite on the FDAP stack with native SQL and unlimited cardinality.
- Legacy 1.x (TSM/InfluxQL) and 2.x (TSM/Flux) remain widely deployed.
- Master the vocabulary — measurements, tags, fields, series, line protocol — before going deeper.
