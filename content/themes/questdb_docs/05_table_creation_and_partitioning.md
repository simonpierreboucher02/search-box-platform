# QuestDB
## 5. Table Creation And Partitioning

Tables are the unit of storage and lifecycle management in QuestDB. This section covers `CREATE TABLE` in depth, partitioning strategy, and the `CREATE TABLE ... AS` pattern.

### Basic CREATE TABLE

```sql
CREATE TABLE trades (
    symbol SYMBOL,
    side   SYMBOL,
    price  DOUBLE,
    amount DOUBLE,
    ts     TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL;
```

Key clauses:

- **`TIMESTAMP(ts)`** — declares the designated timestamp.
- **`PARTITION BY <unit>`** — physically splits data by time.
- **`WAL`** — enables the Write-Ahead Log (required for partitioned tables that need concurrent writes, dedup, replication).

### Partitioning Units

| Unit | Typical fit |
|------|-------------|
| `HOUR` | Very high-frequency data (millions of rows/hour) |
| `DAY` | Most workloads (good default) |
| `WEEK` | Moderate volume |
| `MONTH` | Low-volume or long-retention tables |
| `YEAR` | Very sparse data |
| `NONE` | Tiny reference/dimension tables (no WAL) |

**Rule of thumb**: aim for partitions large enough to amortize overhead but small enough that pruning and lifecycle operations (drop, detach, Parquet conversion) stay granular. Tens to a few hundred million rows per partition is healthy. Over-partitioning (e.g., `HOUR` on low volume) creates too many small files and stresses file descriptors.

### WAL Requires Partitioning

A table must be **partitioned** to be WAL-enabled. Non-partitioned (`PARTITION BY NONE`) tables cannot use WAL and therefore miss out on concurrent ingestion, deduplication, and replication. Modern best practice (and the default behavior in recent versions) is **WAL + partitioned** for all time-series tables.

### SYMBOL Capacity And Indexes At Creation

```sql
CREATE TABLE events (
    user_id SYMBOL CAPACITY 1000000,
    action  SYMBOL CAPACITY 256 INDEX,
    ts      TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL;
```

- **`CAPACITY n`** pre-sizes a symbol's distinct-value table to avoid runtime resizing slowdowns. From 9.1.0 symbol capacity **auto-scales**, but pre-sizing high-cardinality symbols at creation still avoids ingestion hiccups.
- **`INDEX`** builds a bitmap index on the symbol for fast filtered lookups (see the indexing topic).

### Deduplication At Creation

```sql
CREATE TABLE metrics (
    host  SYMBOL,
    value DOUBLE,
    ts    TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL
  DEDUP UPSERT KEYS(ts, host);
```

`DEDUP UPSERT KEYS(...)` makes re-sent rows with the same key values idempotent—essential for at-least-once ingestion pipelines.

### TTL At Creation

```sql
CREATE TABLE logs (
    level SYMBOL,
    msg   VARCHAR,
    ts    TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL
  TTL 30 DAYS;
```

`TTL` automatically drops whole partitions older than the retention window.

### CREATE TABLE AS (CTAS)

Create and populate a table from a query in one statement—useful for transforms, downsampling, and migrations:

```sql
CREATE TABLE hourly_trades AS (
    SELECT symbol, ts, avg(price) AS avg_price
    FROM trades
    SAMPLE BY 1h
) TIMESTAMP(ts) PARTITION BY DAY WAL;
```

You can cast columns inline:

```sql
CREATE TABLE typed AS (
    SELECT cast(raw_id AS SYMBOL) id, cast(v AS DOUBLE) v, ts
    FROM staging
), INDEX(id) TIMESTAMP(ts) PARTITION BY DAY WAL;
```

### IF NOT EXISTS And Idempotent DDL

```sql
CREATE TABLE IF NOT EXISTS trades (
    symbol SYMBOL, price DOUBLE, ts TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL;
```

ILP ingestion also **auto-creates** tables and adds columns on the fly if they don't exist (when auto-creation is enabled), but explicit DDL gives you control over types, capacities, indexes, and partitioning.

### Altering Tables

```sql
ALTER TABLE trades ADD COLUMN exchange SYMBOL;
ALTER TABLE trades ALTER COLUMN action ADD INDEX;
ALTER TABLE trades ALTER COLUMN action DROP INDEX;
ALTER TABLE trades DROP COLUMN amount;
ALTER TABLE trades SET TTL 90 DAYS;
ALTER TABLE trades DROP PARTITION LIST '2026-01-01';
ALTER TABLE trades DEDUP ENABLE UPSERT KEYS(ts, symbol);
```

### Inspecting Tables

```sql
SHOW TABLES;
SHOW COLUMNS FROM trades;
SHOW CREATE TABLE trades;
SELECT * FROM table_partitions('trades');
```

### Key Takeaways

- Always declare a **designated timestamp**, **`PARTITION BY`**, and **`WAL`** for time-series tables.
- Choose a partition unit that keeps partitions reasonably large; avoid over-partitioning.
- Pre-size high-cardinality `SYMBOL CAPACITY`, add `INDEX`, `DEDUP`, and `TTL` at creation when known.
- Use **CTAS** for transforms and migrations; `IF NOT EXISTS` for idempotent DDL.
- `ALTER TABLE` supports adding/dropping columns, indexes, partitions, TTL, and dedup after creation.
