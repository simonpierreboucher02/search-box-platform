# QuestDB
## 25. Migration To QuestDB

Migrating to QuestDB typically comes from **InfluxDB**, **TimescaleDB/PostgreSQL**, or generic CSV/Parquet exports. This section covers strategy, schema mapping, data transfer methods, and validation.

### Migration Strategy Overview

1. **Inventory** source tables/measurements, schemas, cardinalities, and retention.
2. **Design QuestDB schemas**: choose designated timestamps, partitioning, `SYMBOL` columns, `DEDUP`, `TTL`, indexes.
3. **Backfill** historical data (bulk import).
4. **Dual-write / cutover** live ingestion.
5. **Validate** counts, ranges, and sample queries.
6. **Decommission** the old system after a verification window.

### Migrating From InfluxDB

QuestDB speaks the **same InfluxDB Line Protocol**, so live ingestion migration is often trivial—repoint Telegraf or your ILP producers at QuestDB:

```toml
# Telegraf: change the output URL to QuestDB (ILP over HTTP)
[[outputs.influxdb_v2]]
  urls = ["http://questdb-host:9000"]
```

Schema mapping:

| InfluxDB | QuestDB |
|----------|---------|
| Measurement | Table |
| Tag | `SYMBOL` column |
| Field (float) | `DOUBLE` |
| Field (int) | `LONG` |
| `_time` | designated `TIMESTAMP` |

For history, export InfluxDB data to line protocol or CSV and bulk-load it (see below). Queries change from Flux/InfluxQL to **SQL** (`SAMPLE BY`, `LATEST ON`, etc.).

### Migrating From TimescaleDB / PostgreSQL

Since QuestDB supports the Postgres wire protocol, much SQL ports directly, but time-series idioms change:

| TimescaleDB / Postgres | QuestDB equivalent |
|------------------------|--------------------|
| `time_bucket('1h', ts)` + `GROUP BY` | `SAMPLE BY 1h` |
| `DISTINCT ON (key) ... ORDER BY ts DESC` | `LATEST ON ts PARTITION BY key` |
| LATERAL/window for nearest-prior join | `ASOF JOIN` |
| Hypertable chunk interval | `PARTITION BY DAY/HOUR` |
| `now() - interval '1 day'` | `dateadd('d', -1, now())` |

Export from Postgres/Timescale via `COPY ... TO` (CSV), then import into QuestDB.

### Data Transfer Methods

#### Bulk CSV Import (REST /imp)

```bash
curl -F data=@history.csv \
  "http://questdb-host:9000/imp?name=trades&partitionBy=DAY&timestamp=ts"
```

Keep per-file batches in **non-overlapping time ranges** (distinct days/weeks) to avoid O3 merge slowdowns during backfill.

#### Bulk Via ILP Replay

Stream historical line protocol through an official client; batch heavily and send roughly in time order.

#### Parquet / External Tables

If history exists as Parquet, you can load it into QuestDB, and QuestDB can also write cold partitions as Parquet—useful for bidirectional interoperability with lakehouse tooling.

#### CREATE TABLE AS (in-database transforms)

Once raw data is loaded into a staging table, reshape it:

```sql
CREATE TABLE trades AS (
    SELECT cast(sym AS SYMBOL) symbol,
           cast(px AS DOUBLE) price,
           cast(qty AS DOUBLE) amount,
           cast(t AS TIMESTAMP) ts
    FROM staging
), INDEX(symbol) TIMESTAMP(ts) PARTITION BY DAY WAL;
```

### Handling Out-Of-Order Backfills

Backfilling old data into a table that also receives live data triggers O3 merges. To minimize impact:

- Backfill into the correct partitions in **time order** where possible.
- Load distinct, non-overlapping time ranges per batch.
- Consider backfilling into a separate table, then `ATTACH PARTITION` or `INSERT ... SELECT`.
- Enable **DEDUP** so re-runs are idempotent.

### Cutover Patterns

- **Dual-write**: send live data to both old and new systems during a validation window, then switch readers.
- **Hard cutover**: stop old writes, drain, repoint producers (simplest if a brief gap is acceptable).

### Validation

```sql
-- Row counts and time coverage
SELECT count() FROM trades;
SELECT min(ts), max(ts) FROM trades;

-- Spot-check aggregates against the source
SELECT symbol, count(), avg(price)
FROM trades WHERE ts IN '2026-05-29' GROUP BY symbol;

-- Partition layout
SELECT * FROM table_partitions('trades');
```

Compare counts and sampled aggregates against the source system before decommissioning.

### Key Takeaways

- From **InfluxDB**: reuse ILP—repoint producers/Telegraf; map measurement→table, tag→SYMBOL, field→numeric; rewrite Flux/InfluxQL to SQL.
- From **TimescaleDB/Postgres**: translate `time_bucket`→`SAMPLE BY`, `DISTINCT ON`→`LATEST ON`, nearest-prior joins→`ASOF JOIN`.
- Backfill via **REST `/imp`** or ILP replay in **non-overlapping, time-ordered batches**; reshape with **CTAS**.
- Use **DEDUP** for idempotent re-runs and **dual-write** for safe cutover.
- **Validate** counts, ranges, and aggregates before decommissioning the source.
