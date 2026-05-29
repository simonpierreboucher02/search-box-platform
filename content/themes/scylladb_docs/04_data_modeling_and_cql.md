# ScyllaDB
## 4. Data Modeling & CQL

Data modeling is where most ScyllaDB projects succeed or fail. Because there are no hot-path JOINs and queries must hit known partitions, you design **tables around queries**, not entities. This chapter covers CQL fundamentals and the modeling patterns that keep clusters fast.

### Query-First Design

The workflow is the reverse of relational modeling:

1. Enumerate the **queries** the application must serve.
2. Design one table per query pattern, embedding the access path into the **primary key**.
3. Accept **denormalization** — the same fact may live in several tables, kept in sync by the application or by materialized views.

### CQL Data Types

| Category    | Types                                                              |
|-------------|-------------------------------------------------------------------|
| Numeric     | `tinyint, smallint, int, bigint, varint, float, double, decimal`  |
| Text        | `text` / `varchar`, `ascii`                                       |
| Time        | `timestamp, date, time, duration`                                 |
| Identity    | `uuid, timeuuid, inet`                                            |
| Boolean     | `boolean`                                                         |
| Binary      | `blob`                                                            |
| Collections | `list<T>, set<T>, map<K,V>`                                       |
| User-defined| `CREATE TYPE ...` (UDT), `tuple<...>`                             |
| Counters    | `counter`                                                        |

### Primary Keys: Partition vs. Clustering

The primary key determines both placement and order:

```cql
CREATE TABLE sensor_readings (
    sensor_id   uuid,            -- partition key: placement
    bucket      date,            -- part of composite partition key
    reading_ts  timestamp,       -- clustering key: order within partition
    temperature float,
    humidity    float,
    PRIMARY KEY ((sensor_id, bucket), reading_ts)
) WITH CLUSTERING ORDER BY (reading_ts DESC);
```

- `((sensor_id, bucket))` is a **composite partition key** — both columns are hashed together to pick replicas.
- `reading_ts` is the **clustering key** — rows are stored sorted by it.
- A query **must** supply the full partition key to be efficient.

```cql
-- Efficient: full partition key, range over clustering key
SELECT temperature FROM sensor_readings
WHERE sensor_id = 5f... AND bucket = '2026-05-29'
  AND reading_ts >= '2026-05-29 00:00:00';
```

### Avoiding Hot and Large Partitions

Two classic anti-patterns:

- **Large partitions** — one partition grows unbounded (e.g., all readings for a sensor forever). Reads and compaction suffer.
- **Hot partitions** — one partition gets disproportionate traffic, overloading a single shard.

**Fixes:**

- **Bucketing / time-windowing** — add a `bucket` (day/hour) to the partition key, as above, to cap partition size.
- **High-cardinality partition keys** — use user IDs or UUIDs, not low-cardinality values like `country` or `status`.
- Detect problems with tooling:

```bash
# Find the hottest partitions on a table
nodetool toppartitions store.orders 5000

# Report tables with oversized partitions
nodetool tablestats store.sensor_readings | grep -i "partition"
```

### Collections and User-Defined Types

```cql
CREATE TYPE address (
    street text,
    city   text,
    zip    text
);

CREATE TABLE users (
    user_id    uuid PRIMARY KEY,
    name       text,
    emails     set<text>,
    prefs      map<text, text>,
    home       frozen<address>
);

UPDATE users SET emails = emails + {'me@example.com'} WHERE user_id = 8d...;
UPDATE users SET prefs['theme'] = 'dark' WHERE user_id = 8d...;
```

Keep collections **small** (hundreds of elements, not millions) — they are read and written whole within a row.

### Time-To-Live (TTL) and Timestamps

ScyllaDB can auto-expire data, ideal for caches and time-series:

```cql
-- Row expires 86400 seconds (1 day) after write
INSERT INTO sessions (sid, payload) VALUES (?, ?) USING TTL 86400;

-- Default TTL for the whole table
ALTER TABLE sessions WITH default_time_to_live = 604800;
```

Expired data becomes a **tombstone** until compaction removes it — pair TTL workloads with **TWCS** (Chapter 6).

### Counters

```cql
CREATE TABLE page_views (
    page    text PRIMARY KEY,
    views   counter
);

UPDATE page_views SET views = views + 1 WHERE page = '/home';
```

Counter tables cannot mix with non-counter columns and have weaker consistency semantics; use deliberately.

### Materialized Views and Secondary Indexes

When you need to query by a non-key column, you have three tools:

```cql
-- Secondary index (global): query by a non-partition-key column
CREATE INDEX ON orders (status);
SELECT * FROM orders WHERE status = 'PAID';

-- Materialized view: a server-maintained denormalized table
CREATE MATERIALIZED VIEW orders_by_status AS
  SELECT * FROM orders
  WHERE status IS NOT NULL AND user_id IS NOT NULL AND order_ts IS NOT NULL
  PRIMARY KEY (status, user_id, order_ts);
```

As of **ScyllaDB 2025.4**, **materialized views, secondary indexes, CDC, and LWT all work with tablet-based keyspaces**, closing the prior feature gap. Prefer query-specific tables or MVs over high-cardinality global indexes for predictable performance.

### Prepared Statements and Batches

Always use **prepared statements** in application code (parse once, execute many) — they are faster and shard-aware. Use **batches** only for atomicity within a single partition, not for bulk loading across partitions:

```cql
-- Logged batch: atomic within a single partition (good)
BEGIN BATCH
  INSERT INTO orders (user_id, order_ts, order_id, amount, status)
    VALUES (8d..., '2026-05-29 10:00:00', 1a..., 10.00, 'NEW');
  INSERT INTO orders (user_id, order_ts, order_id, amount, status)
    VALUES (8d..., '2026-05-29 10:05:00', 2b..., 20.00, 'NEW');
APPLY BATCH;
```

### Lightweight Transactions (LWT)

For compare-and-set semantics, use `IF`, which uses Paxos for linearizability (more expensive — use sparingly):

```cql
INSERT INTO users (user_id, name) VALUES (8d..., 'Ada') IF NOT EXISTS;
UPDATE accounts SET balance = 50 WHERE id = 1 IF balance = 100;
```

### Key Takeaways

- Model **query-first**: one table per access pattern, denormalize freely.
- The **primary key** = partition key (placement) + clustering key (order); always query by the full partition key.
- Prevent **large/hot partitions** with bucketing and high-cardinality keys; diagnose with `nodetool toppartitions`.
- Use **TTL** for expiring data (with TWCS), **collections/UDTs** kept small, and **counters** only where appropriate.
- **MVs, secondary indexes, CDC, and LWT** now work with tablets (2025.4); prefer MVs/query tables over high-cardinality global indexes, and always use **prepared statements**.
