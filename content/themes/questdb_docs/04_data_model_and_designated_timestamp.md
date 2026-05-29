# QuestDB
## 4. Data Model And Designated Timestamp

QuestDB's data model is relational—tables, columns, and types—but augmented with concepts that make time-series storage efficient. The most important of these is the **designated timestamp**.

### Data Types

| Category | Types |
|----------|-------|
| Integer | `BYTE`, `SHORT`, `INT`, `LONG` |
| Floating point | `FLOAT`, `DOUBLE` |
| Decimal | `DECIMAL(precision, scale)` (DECIMAL8 … DECIMAL256) |
| Boolean | `BOOLEAN` |
| Text | `VARCHAR`, `STRING`, `CHAR` |
| Categorical | `SYMBOL` |
| Temporal | `TIMESTAMP` (microsecond), `DATE` |
| Identifiers | `UUID`, `LONG256` |
| Network | `IPV4` |
| Geospatial | `GEOHASH(n)` |
| Arrays | N-dimensional `DOUBLE[]`, etc. |
| Binary | `BINARY` |

`VARCHAR` is the preferred string type (UTF-8, efficient layout). `SYMBOL` is a special interned-string type covered in the indexing topic. `DECIMAL` (added in 9.2) gives exact arithmetic for financial values. **N-dimensional arrays** (added in 9.0) store NumPy-like shaped-and-strided data with zero-copy slicing.

### The Designated Timestamp

Every time-series table should declare exactly one **designated timestamp** column using `TIMESTAMP(col)`:

```sql
CREATE TABLE trades (
    symbol SYMBOL,
    price  DOUBLE,
    amount DOUBLE,
    ts     TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL;
```

The designated timestamp is the **time axis** of the table. It is what enables:

- **Time-ordered storage** so range scans are sequential reads.
- **Partitioning** (`PARTITION BY DAY` requires a designated timestamp).
- **Time-series SQL operators** (`SAMPLE BY`, `LATEST ON`, `ASOF JOIN`) that assume an ordered time column.
- **Interval scans** like `WHERE ts IN '2026-05-29'`.

QuestDB stores `TIMESTAMP` with **microsecond** precision as a `LONG` count of microseconds since the Unix epoch (UTC).

### Time Ordering And Out-Of-Order Data

Logically, rows in a designated-timestamp table are kept ordered by time. When data arrives **out of order** (a row with an earlier timestamp than already-stored rows), QuestDB performs an **O3 (out-of-order) merge** during the WAL apply step to insert the row at its correct temporal position. This is transparent to the writer but consumes extra memory and CPU, so ingesting roughly in time order is still beneficial.

### Designating The Timestamp At Query Time

A subquery result that lacks an explicit designated timestamp can have one assigned with the `timestamp()` function so downstream time-series operators work:

```sql
SELECT * FROM (
    SELECT ts, price FROM trades
) timestamp(ts)
LATEST ON ts PARTITION BY price;
```

### NULL Handling And Timestamps

The designated timestamp column **cannot be NULL**. Each numeric type has a sentinel NULL representation; for example `INT` NULL is `Integer.MIN_VALUE` internally, but in SQL you simply use `NULL` and `IS NULL` / `IS NOT NULL`.

### Choosing A Schema For Time-Series

Good schema practices:

- Put the **designated timestamp last** by convention and name it consistently (`ts`, `timestamp`).
- Use **`SYMBOL`** for low-to-medium cardinality categorical columns (device id, ticker, region) instead of `VARCHAR`.
- Use **`DOUBLE`** for measurements; use **`DECIMAL`** only when exact decimal arithmetic is required (money).
- Avoid wide tables of mostly-NULL columns; consider separate tables per signal type.

### Example: An IoT Sensor Table

```sql
CREATE TABLE sensor_readings (
    sensor_id  SYMBOL CAPACITY 100000,
    site       SYMBOL,
    temp_c     DOUBLE,
    humidity   DOUBLE,
    status     SYMBOL,
    reading_ts TIMESTAMP
) TIMESTAMP(reading_ts) PARTITION BY DAY WAL
  DEDUP UPSERT KEYS(reading_ts, sensor_id);
```

This table is partitioned by day, WAL-enabled, deduplicated on `(reading_ts, sensor_id)`, and uses symbols for categorical fields.

### Key Takeaways

- QuestDB is relational with rich types, including `SYMBOL`, `DECIMAL`, `UUID`, `GEOHASH`, and N-dimensional arrays.
- The **designated timestamp** (`TIMESTAMP(col)`) defines the time axis and unlocks partitioning and time-series SQL.
- Timestamps are microsecond-precision UTC; the designated column cannot be NULL.
- Out-of-order rows are merged into time order automatically via the O3 path.
- Choose `SYMBOL` for categoricals and a consistent timestamp convention for clean schemas.
