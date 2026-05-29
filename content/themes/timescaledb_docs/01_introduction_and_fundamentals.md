# TimescaleDB
## 1. Introduction and Fundamentals

### What Is TimescaleDB?

**TimescaleDB** is an open-source **time-series database** implemented as a **PostgreSQL extension**. Rather than being a separate database engine, it loads into a standard PostgreSQL server and augments it with automatic time-based partitioning, columnar compression, continuous aggregation, and a rich library of time-series functions. Because it is "just Postgres," you keep full SQL, ACID transactions, joins, the entire PostgreSQL ecosystem (drivers, ORMs, extensions like PostGIS), and operational familiarity.

The project is maintained by **Tiger Data** (formerly named *Timescale Inc.*). The managed cloud offering is now branded **Tiger Cloud**, while the extension itself is still distributed as `timescaledb`.

### Why Time-Series Data Is Different

**Time-series data** is a sequence of measurements recorded over time. It has distinctive characteristics:

- **Append-heavy**: writes are mostly inserts of recent data; updates and deletes are rare.
- **Time-ordered**: new rows almost always carry increasing timestamps.
- **High volume**: millions to billions of rows accumulate quickly (sensors, metrics, trades, events).
- **Recent data is hot**: queries usually focus on recent windows; old data is summarized or archived.

Vanilla PostgreSQL slows down as a single table grows to billions of rows because indexes no longer fit in memory and bulk deletes become expensive. TimescaleDB solves this with **hypertables** and **chunks**.

### Core Building Blocks

| Concept | Purpose |
|---------|---------|
| **Hypertable** | A virtual table that behaves like one big table but is auto-partitioned |
| **Chunk** | A child table holding one time (and optional space) range of data |
| **Hypercore** | Hybrid row + columnar storage engine providing compression |
| **Continuous aggregate** | Incrementally refreshed materialized view for rollups |
| **Hyperfunctions** | Specialized SQL functions (`time_bucket`, `last`, gapfilling, etc.) |
| **Policies** | Background jobs for compression, retention, and refresh |

### A First Example

```sql
-- 1. Enable the extension (once per database)
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- 2. Create a normal table
CREATE TABLE conditions (
    time        TIMESTAMPTZ       NOT NULL,
    device_id   TEXT              NOT NULL,
    temperature DOUBLE PRECISION,
    humidity    DOUBLE PRECISION
);

-- 3. Turn it into a hypertable partitioned by time
SELECT create_hypertable('conditions', by_range('time'));

-- 4. Insert and query exactly like normal SQL
INSERT INTO conditions VALUES (now(), 'sensor-01', 21.3, 45.0);

SELECT time_bucket('1 hour', time) AS bucket,
       avg(temperature)
FROM conditions
WHERE time > now() - INTERVAL '1 day'
GROUP BY bucket
ORDER BY bucket;
```

### When To Use TimescaleDB

**Great fit:** IoT/sensor telemetry, application and infrastructure metrics, financial tick data, event logging, energy/utility data, real-time analytics dashboards.

**Less ideal:** purely transactional OLTP workloads with no time dimension, or graph/document workloads better served by purpose-built stores. For those, plain PostgreSQL or another engine is usually the right call.

### Editions and Licensing

- **Community Edition** (Timescale License, TSL) ships the headline features: hypertables, Hypercore compression, continuous aggregates, retention, and job scheduling. Free to use, source-available.
- **Apache 2 core** provides the basic hypertable engine under a permissive license.
- **Tiger Cloud** is the fully managed service adding tiered (bottomless) storage, automated HA, backups, and point-in-time recovery.

### Scale and Performance

Single-node TimescaleDB has been benchmarked past **10-billion-row** hypertables on commodity hardware without losing insert throughput. Compression routinely yields **90%+** storage reduction, and continuous aggregates turn expensive scans into cheap lookups.

### Key Takeaways

- TimescaleDB is a PostgreSQL extension purpose-built for time-series workloads.
- You get full SQL plus automatic partitioning, compression, and rollups.
- The fundamental abstraction is the **hypertable**, which transparently splits data into **chunks**.
- It excels for append-heavy, time-ordered, high-volume data such as IoT, metrics, and finance.
- It is now developed by Tiger Data; the managed product is Tiger Cloud.
