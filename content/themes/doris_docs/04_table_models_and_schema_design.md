# Apache Doris
## 4. Table Models (Duplicate, Aggregate, Unique) and Schema Design

Apache Doris offers **three table models** that determine how rows with the same
key are stored: **Duplicate Key**, **Aggregate Key**, and **Unique Key**. Choosing
the right model is the single most important schema decision, because it dictates
update semantics, storage footprint, and query performance.

### Overview of the Three Models

| Model | Key behavior | Storage keeps | Best for |
|-------|--------------|---------------|----------|
| **Duplicate Key** | Keys may repeat | Every row, as written | Raw logs/events, full detail |
| **Aggregate Key** | Same key is aggregated | Pre-aggregated values | Pre-rolled metrics/reports |
| **Unique Key** | Key is unique | Latest row per key | Upserts / CDC / dimension tables |

Relative query performance (best → worst):
**Duplicate > Unique (Merge-on-Write) > Unique (Merge-on-Read) ≈ Aggregate.**

### Duplicate Key Model

The Duplicate Key model preserves **all** inserted rows; the key columns are only
used for **sorting** (prefix index), not for deduplication.

```sql
CREATE TABLE web_events (
    event_time  DATETIME,
    user_id     BIGINT,
    event_type  VARCHAR(32),
    url         VARCHAR(512),
    bytes_sent  INT
)
DUPLICATE KEY(event_time, user_id)
DISTRIBUTED BY HASH(user_id) BUCKETS 16
PROPERTIES ("replication_num" = "3");
```

Use it for **append-only** detail data (clickstreams, logs, IoT readings) where
you must retain every record.

### Aggregate Key Model

The Aggregate Key model merges rows that share the same key columns, applying a
declared **aggregation function** to each value column. Supported aggregations
include `SUM`, `MAX`, `MIN`, `REPLACE`, `REPLACE_IF_NOT_NULL`, `HLL_UNION`,
`BITMAP_UNION`.

```sql
CREATE TABLE daily_sales (
    sale_date     DATE,
    store_id      INT,
    product_id    BIGINT,
    -- value columns declare an aggregation type:
    total_amount  DECIMAL(18,2) SUM,
    order_count   BIGINT        SUM,
    max_price     DECIMAL(18,2) MAX,
    uv            BITMAP        BITMAP_UNION
)
AGGREGATE KEY(sale_date, store_id, product_id)
DISTRIBUTED BY HASH(product_id) BUCKETS 16
PROPERTIES ("replication_num" = "3");
```

Each load **pre-aggregates** into the existing buckets, dramatically reducing
storage and accelerating roll-up queries. Note: in this model you cannot easily
retrieve individual raw rows — only aggregated results.

### Unique Key Model

The Unique Key model guarantees **one row per key**, keeping only the latest
written values. It is the model for **upserts**, CDC sync, and mutable dimension
tables.

```sql
CREATE TABLE users (
    user_id     BIGINT,
    username    VARCHAR(64),
    email       VARCHAR(128),
    status      TINYINT,
    updated_at  DATETIME
)
UNIQUE KEY(user_id)
DISTRIBUTED BY HASH(user_id) BUCKETS 16
PROPERTIES (
    "replication_num" = "3",
    "enable_unique_key_merge_on_write" = "true"
);
```

#### Merge-on-Write vs. Merge-on-Read

Since **Doris 2.1, Merge-on-Write (MoW) is the default and recommended**
implementation for Unique Key tables:

- **Merge-on-Write (MoW)** — Deduplication happens **at write time**; only the
  final merged result is stored. This enables **predicate pushdown** and avoids
  per-query merging, giving near-Duplicate query speed at the cost of slightly
  heavier writes.
- **Merge-on-Read (MoR)** — The legacy mode that merges versions **at query
  time**, faster to write but slower to read.

A repeated insert of the same key simply **upserts**:

```sql
INSERT INTO users VALUES (1, 'alice', 'a@x.com', 1, '2026-05-29 10:00:00');
INSERT INTO users VALUES (1, 'alice', 'alice@x.com', 1, '2026-05-29 11:00:00');
-- Result: a single row for user_id=1 with email 'alice@x.com'
```

#### Partial Column Update

MoW Unique tables support **partial column updates** — load only the columns you
want to change without supplying the full row:

```sql
-- Stream Load example header:
--   -H "partial_columns:true"
--   -H "columns:user_id,email"
```

### Partitioning and Bucketing

Within any model, distribute data with **partitions** (pruning) and **buckets**
(parallelism).

```sql
CREATE TABLE orders (
    order_id    BIGINT,
    order_date  DATE,
    amount      DECIMAL(18,2)
)
DUPLICATE KEY(order_id)
PARTITION BY RANGE(order_date) (
    PARTITION p202604 VALUES LESS THAN ('2026-05-01'),
    PARTITION p202605 VALUES LESS THAN ('2026-06-01')
)
DISTRIBUTED BY HASH(order_id) BUCKETS 16
PROPERTIES ("replication_num" = "3");
```

#### Dynamic and Auto Partitioning

Avoid manual partition management with **dynamic partitions**:

```sql
PROPERTIES (
    "dynamic_partition.enable"    = "true",
    "dynamic_partition.time_unit" = "DAY",
    "dynamic_partition.start"     = "-7",   -- keep 7 days back
    "dynamic_partition.end"       = "3",    -- pre-create 3 days ahead
    "dynamic_partition.prefix"    = "p",
    "dynamic_partition.buckets"   = "16"
);
```

Doris 2.1+ also supports **Auto Partition** (`AUTO PARTITION BY RANGE/LIST`),
which creates partitions on demand as new values arrive.

#### Bucketing Guidance

- Choose a **high-cardinality** bucket column (e.g., `user_id`, `order_id`) for
  even distribution.
- Target roughly **1–10 GB per tablet**; size `BUCKETS` accordingly, or use
  `BUCKETS AUTO` to let Doris estimate.
- Use `DISTRIBUTED BY RANDOM` only for Duplicate tables where no good hash key
  exists.

### Data Types and Key Ordering

- Common types: `TINYINT/SMALLINT/INT/BIGINT/LARGEINT`, `DECIMAL`, `FLOAT/DOUBLE`,
  `DATE/DATETIME`, `CHAR/VARCHAR/STRING`, `BOOLEAN`, plus `ARRAY`, `MAP`, `STRUCT`,
  `JSON`, `BITMAP`, `HLL`, and `VARIANT` (semi-structured).
- **Key columns form a sorted prefix index** — order them from most to least
  frequently filtered, and keep keys short. Place the columns you filter on first.

### Choosing a Model — Decision Guide

```text
Need every raw row?              --> Duplicate Key
Need upserts / latest value?     --> Unique Key (Merge-on-Write)
Need pre-aggregated metrics?     --> Aggregate Key
Need full-text search on text?   --> any model + inverted index (see ch. 8)
```

### Key Takeaways

- Doris has **three table models**: **Duplicate** (keep all rows), **Aggregate**
  (pre-aggregate by key), and **Unique** (one latest row per key).
- **Unique Key uses Merge-on-Write by default since 2.1**, giving upserts with
  near-Duplicate query speed and support for **partial column updates**.
- The **key columns are a sorted prefix index** — order them by filter frequency
  and keep them short.
- Use **partitions** for pruning/lifecycle and **hash buckets** on a
  high-cardinality column for parallelism; prefer **dynamic/auto partitioning** to
  avoid manual maintenance.
- Pick the model from the workload: **append-only → Duplicate, mutable → Unique,
  pre-rolled metrics → Aggregate**.
