# InfluxDB
## 2. InfluxDB 3 Architecture and the IOx Engine

### A Ground-Up Rewrite

**InfluxDB 3** is a complete reimplementation of InfluxDB, written in **Rust** and originally developed as the open source project **InfluxDB IOx** ("Iron Oxide"). It replaces the Go-based **TSM** storage engine used in 1.x and 2.x. The motivations were clear: eliminate the **cardinality limits** of TSM, achieve **columnar analytics performance**, and embrace **open data formats** for interoperability.

InfluxData reports the new engine delivers roughly **10x ingest performance**, **10x better compression**, and up to **100x faster queries on high-cardinality data** compared to prior engines.

### The FDAP Stack

InfluxDB 3 is built on four Apache projects collectively called the **FDAP stack**:

| Component | Role |
|-----------|------|
| **Apache Flight** | High-performance gRPC framework for transporting Arrow data over the wire (query results). |
| **Apache DataFusion** | Rust-native, extensible SQL query engine and execution framework. |
| **Apache Arrow** | In-memory columnar data format used throughout the engine. |
| **Apache Parquet** | On-disk columnar file format for durable, compressed storage. |

By standardizing on Arrow and Parquet, InfluxDB 3 data is interoperable with the broader data ecosystem (Spark, pandas, DuckDB, Polars, etc.).

### Why Rust

Rust was chosen for **performance comparable to C/C++**, **memory safety without a garbage collector**, and **fearless concurrency**. The absence of GC pauses is especially valuable for a database handling sustained high-throughput ingestion and low-latency queries.

### The Columnar Model

TSM stored data in a time-structured merge tree keyed by series, which made **high tag-value cardinality** expensive — each new series consumed index memory. InfluxDB 3 instead stores data as **columns** (one column per tag/field) in Arrow and Parquet. This means:

- **Cardinality is effectively unlimited** — adding distinct tag values no longer degrades performance the way it did in TSM.
- **Compression is superior** — columnar layouts compress homogeneous data extremely well (run-length, dictionary, delta encodings).
- **Analytical queries are faster** — only the needed columns are scanned.

### The Logical Pipeline

A point's journey through InfluxDB 3:

```
Write (line protocol via HTTP/Flight)
        │
        ▼
   ┌─────────┐      every ~1s flush
   │ Ingester│──────────────────────► WAL (object store)
   └─────────┘
        │ buffer in Arrow (in-memory)
        ▼
   Persisted as Parquet files (object store)
        │
        ▼
   ┌──────────┐
   │ Compactor│  merges small Parquet → larger optimized files
   └──────────┘
        │ updates
        ▼
     Catalog (metadata: tables, columns, partitions, file locations)
        ▲
        │
   ┌─────────┐
   │ Querier │  reads Catalog + Parquet + in-memory buffer via DataFusion
   └─────────┘
```

### The Four Logical Roles

InfluxDB 3 separates responsibilities into distinct logical roles. In **Core** they run together in a single process; in **Enterprise** and the cloud products they can be separated across nodes:

1. **Ingester** — accepts writes, validates line protocol, writes the WAL, buffers data in Arrow, and persists Parquet.
2. **Querier** — executes SQL/InfluxQL queries with DataFusion, reading from both the in-memory buffer and persisted Parquet files.
3. **Compactor** — periodically merges many small Parquet files into fewer, larger, better-compressed files.
4. **Catalog** — the authoritative metadata store describing databases, tables, schemas, partitions, and the locations of Parquet files.

### Object Storage as the Durable Layer

Persisted data lives in an **object store** — local disk, **Amazon S3**, **Google Cloud Storage**, **Azure Blob Storage**, or any S3-compatible backend (MinIO, etc.). Decoupling compute from storage enables independent scaling and cost-efficient retention of large historical datasets.

```bash
# Example: start Core backed by S3
influxdb3 serve \
  --node-id host01 \
  --object-store s3 \
  --bucket my-influx-bucket \
  --aws-access-key-id "$AWS_ACCESS_KEY_ID" \
  --aws-secret-access-key "$AWS_SECRET_ACCESS_KEY"
```

### Query Execution with DataFusion

When a SQL query arrives, DataFusion:

1. Parses and plans the query, applying predicate and projection pushdown.
2. **Prunes** Parquet files using partition and column statistics (min/max), skipping irrelevant files.
3. Reads only the needed columns and row groups.
4. Executes vectorized operators over Arrow batches.
5. Streams results back via Apache Flight or the HTTP API.

InfluxDB extends DataFusion with **time-series-specific functions** and InfluxQL translation.

### Key Takeaways

- InfluxDB 3 / IOx is a Rust rewrite on the **FDAP stack** (Flight, DataFusion, Arrow, Parquet).
- A **columnar** design removes the cardinality penalty and dramatically improves compression and analytical query speed.
- The engine separates **Ingester, Querier, Compactor, and Catalog** roles, with durable data in **object storage** as Parquet.
- DataFusion provides the SQL execution engine, with InfluxDB-specific time-series extensions.
