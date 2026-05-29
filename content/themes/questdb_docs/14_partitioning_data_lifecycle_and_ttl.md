# QuestDB
## 14. Partitioning Data Lifecycle And TTL

Time partitioning is not just a storage detail—it is the unit of **data lifecycle management** in QuestDB. Partitions can be dropped, detached, attached, converted to Parquet, and expired via **TTL**. This section covers managing data over its lifetime.

### Partitions As Lifecycle Units

Each time partition (e.g., one day) is a self-contained directory of column files. Because operations work at partition granularity, you can:

- **Drop** old partitions instantly (no row-by-row delete).
- **Detach/attach** partitions to move them between systems or cold storage.
- **Convert** old partitions to **Parquet** for compression and external access.
- **Expire** partitions automatically with **TTL**.

### TTL: Automatic Retention

`TTL` drops whole partitions once their data ages beyond the window. Set at creation or via `ALTER`:

```sql
CREATE TABLE logs (
    level SYMBOL, msg VARCHAR, ts TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL
  TTL 30 DAYS;

ALTER TABLE logs SET TTL 90 DAYS;
```

TTL units include `HOURS`, `DAYS`, `WEEKS`, `MONTHS`, `YEARS`. TTL operates at **partition** granularity: a partition is dropped only when all of its data is older than the TTL boundary, so the effective retention can slightly exceed the configured window depending on partition size. Choose a partition unit consistent with your TTL precision needs (e.g., `PARTITION BY DAY` with `TTL 30 DAYS`).

### Manually Dropping Partitions

```sql
-- Drop specific partitions
ALTER TABLE trades DROP PARTITION LIST '2026-01-01', '2026-01-02';

-- Drop everything before a date
ALTER TABLE trades DROP PARTITION WHERE ts < '2026-01-01';
```

This is the idiomatic way to delete old data—fast and metadata-only.

### Detaching And Attaching Partitions

Detach moves a partition out of the active table (e.g., to archive or migrate):

```sql
ALTER TABLE trades DETACH PARTITION LIST '2025-12-31';
-- ... move/copy the detached partition directory ...
ALTER TABLE trades ATTACH PARTITION LIST '2025-12-31';
```

Detached partitions live in a `detached/` directory and can be copied to another server's table and re-attached, enabling tiering and migration.

### Converting Partitions To Parquet

Older partitions can be converted to **Apache Parquet** for better compression and to make cold data readable by external tools (DuckDB, Spark, pandas):

```sql
ALTER TABLE trades CONVERT PARTITION TO PARQUET WHERE ts < '2026-01-01';
```

Parquet partitions remain queryable through QuestDB while also being open-format. In Enterprise, cold partitions can live on **object storage**.

### Inspecting Partitions

```sql
SELECT * FROM table_partitions('trades');
```

Returns each partition's name, row count, size on disk, min/max timestamp, and whether it is detached, attached, or in Parquet format—useful for capacity and lifecycle decisions.

### Materialized Views For Rollups

While not a partition operation, **materialized views** are central to lifecycle: keep raw data on a short TTL and pre-aggregated rollups on a long TTL.

```sql
CREATE MATERIALIZED VIEW trades_1h AS (
    SELECT ts, symbol, avg(price) AS avg_price, sum(amount) AS volume
    FROM trades
    SAMPLE BY 1h
) PARTITION BY DAY;
```

Recent QuestDB versions support multiple refresh modes:

| Refresh mode | Behavior |
|--------------|----------|
| **Incremental** | Auto-refresh as base data changes |
| **TIMER** | Refresh on a schedule |
| **MANUAL** | Refresh only on demand |
| **PERIOD** | Time-zone-aware, calendar-scheduled, only complete buckets |

```sql
REFRESH MATERIALIZED VIEW trades_1h FULL;
```

### A Tiering Strategy Example

1. Raw `trades`: `PARTITION BY DAY`, `TTL 7 DAYS`.
2. `trades_1m` materialized view: `TTL 90 DAYS`.
3. `trades_1h` materialized view: `TTL 2 YEARS`.
4. Partitions older than 30 days converted to Parquet for cheap, open archival.

### Key Takeaways

- **Partitions** are the unit of lifecycle: drop, detach/attach, convert to Parquet, or expire via TTL—all metadata-fast.
- **TTL** auto-drops aged partitions; it operates at partition granularity.
- **DETACH/ATTACH** enables archival and migration; **Parquet conversion** gives compression and open-format access.
- **Materialized views** with incremental/TIMER/MANUAL/PERIOD refresh power rollups and tiered retention.
- Inspect with `table_partitions()` and design a short-raw / long-rollup tiering strategy.
