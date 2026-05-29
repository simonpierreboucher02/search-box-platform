# QuestDB
## 15. Deduplication

**Deduplication (DEDUP)** lets QuestDB treat repeated rows idempotently—essential for ingestion pipelines with at-least-once delivery, retries, and upserts. When enabled, QuestDB replaces existing rows that match on the configured keys instead of inserting duplicates.

### Why Deduplication Matters

Streaming pipelines (Kafka, ILP-over-HTTP retries, replays) frequently resend the same data after timeouts or restarts. Without dedup, this produces duplicate rows that corrupt aggregates. With dedup, re-sending the same logical record is a no-op (or an in-place update), so you can safely **retry, resend, and update**.

### How It Works

Dedup is defined by **UPSERT KEYS**—the set of columns that uniquely identify a logical row. The **designated timestamp must always be part of the keys**. When a new row arrives whose key values match an existing row, QuestDB replaces the existing row with the new one (upsert semantics) rather than appending.

Deduplication happens during the **WAL apply** step, so it only works on **WAL-enabled tables**.

### Enabling DEDUP At Creation

```sql
CREATE TABLE trades (
    symbol SYMBOL,
    venue  SYMBOL,
    price  DOUBLE,
    amount DOUBLE,
    ts     TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL
  DEDUP UPSERT KEYS(ts, symbol, venue);
```

Here a row is unique per `(ts, symbol, venue)`. Re-sending the same combination overwrites the prior values for `price`/`amount`.

### Enabling/Disabling After Creation

```sql
-- Enable on an existing WAL table
ALTER TABLE trades DEDUP ENABLE UPSERT KEYS(ts, symbol, venue);

-- Disable
ALTER TABLE trades DEDUP DISABLE;
```

Check status:

```sql
SELECT name, dedup FROM tables();
SHOW CREATE TABLE trades;
```

### Choosing UPSERT KEYS

- Always include the **designated timestamp**.
- Add the columns that, together with time, identify a logical record (e.g., `device_id`, `metric_name`, `venue`).
- Keys should be **stable and present on every row**; NULLs in key columns complicate matching.
- More keys = more comparison work; keep the key set minimal but sufficient.

### Upsert Semantics (Update Pattern)

Because matching rows are **replaced**, DEDUP doubles as an update mechanism for late corrections:

```sql
-- Original (sent earlier via ILP/insert)
-- ts=10:00:00, sensor=t1, temp=20.0

-- Corrected resend with same keys overwrites temp
INSERT INTO sensor_readings (reading_ts, sensor_id, temp_c)
VALUES ('2026-05-29T10:00:00Z', 't1', 20.5);
-- Result: single row with temp_c = 20.5
```

This makes ILP pipelines effectively idempotent and correctable without explicit `UPDATE` statements.

### Performance Considerations

- Deduplication adds overhead during apply. QuestDB's implementation is efficient—roughly an **~8% overhead when no actual duplicates are present** in recent versions—so it is cheap insurance for idempotency.
- Sending data in time order keeps dedup comparisons localized to recent partitions.
- Very wide key sets or extremely high duplicate rates increase apply cost; monitor `wal_tables()` apply lag.

### Interaction With Replication And Materialized Views

- Dedup runs on the primary's apply path; replicas receive already-deduplicated WAL, staying consistent.
- Materialized views built on a deduplicated base reflect the deduplicated (corrected) data after refresh.

### Common Use Cases

| Scenario | Benefit |
|----------|---------|
| Kafka consumer with at-least-once delivery | Safe replays without duplicates |
| ILP-over-HTTP automatic retries | Idempotent re-sends |
| Late data corrections | Upsert overwrites prior value |
| Backfills overlapping existing data | No double counting |

### Key Takeaways

- **DEDUP UPSERT KEYS** makes ingestion idempotent: matching rows are **replaced**, not duplicated.
- The **designated timestamp must be part of the keys**; dedup requires **WAL tables** and runs at apply time.
- It doubles as an **upsert/update** mechanism for late corrections.
- Overhead is low (~8% when no duplicates); keep key sets minimal and ingest in time order.
- Essential for Kafka at-least-once pipelines, ILP retries, and backfills.
