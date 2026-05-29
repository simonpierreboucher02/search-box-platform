# Apache Cassandra
## 4. Data Modeling: Keyspaces, Tables & Primary Keys

Data modeling is where most Cassandra projects succeed or fail. Unlike relational design, which starts from entities and relationships, Cassandra design starts from **queries**. This topic covers the query-first methodology, primary key anatomy, partition sizing, and denormalization patterns.

### The Golden Rules

1. **Model around your queries, not your entities.** Each query should hit exactly one partition.
2. **Spread data evenly.** Choose partition keys with high cardinality to avoid hot spots.
3. **Minimize partitions read per query.** Reading many partitions is slow and unscalable.
4. **Bound partition size.** Keep partitions under ~100 MB and ideally below ~100,000 rows.
5. **Denormalize freely.** Duplicating data is normal and expected — disk is cheap, joins do not exist.

### Keyspaces

A **keyspace** is the top-level container and defines the replication strategy. Create one per application/service.

```sql
CREATE KEYSPACE ecommerce
  WITH replication = {
    'class': 'NetworkTopologyStrategy',
    'us_east': 3,
    'eu_west': 3
  }
  AND durable_writes = true;

-- Modify replication later
ALTER KEYSPACE ecommerce
  WITH replication = {'class': 'NetworkTopologyStrategy', 'us_east': 5, 'eu_west': 3};

DROP KEYSPACE ecommerce;
```

### Anatomy of the Primary Key

The **primary key** has two parts and they mean very different things:

```
PRIMARY KEY ( (partition_key_columns), clustering_columns )
              └── partition key ──┘  └── clustering cols ─┘
```

- **Partition key** — hashed to a token; decides **which node** stores the row. All rows sharing it form one partition.
- **Clustering columns** — define the **sort order of rows within** a partition and enable range scans inside it.

```sql
-- Single column partition key
PRIMARY KEY (user_id)

-- Partition key + one clustering column
PRIMARY KEY (user_id, post_id)

-- Composite partition key + multiple clustering columns
PRIMARY KEY ((country, year), month, day, event_id)
```

The first element is always the partition key. To make several columns the partition key, wrap them in extra parentheses.

### Query-First Worked Example: Activity Feed

Suppose the access patterns are:

- Q1: Get the most recent posts for a user.
- Q2: Get a single post by its ID.

You build **one table per query**.

```sql
-- Q1: posts by user, newest first
CREATE TABLE posts_by_user (
    user_id    uuid,
    created_at timeuuid,
    post_id    uuid,
    body       text,
    PRIMARY KEY (user_id, created_at)
) WITH CLUSTERING ORDER BY (created_at DESC);

-- Q2: lookup a single post
CREATE TABLE posts_by_id (
    post_id uuid PRIMARY KEY,
    user_id uuid,
    body    text
);
```

When a user posts, the application **writes to both tables**. This duplication is the cost of fast, single-partition reads.

### Clustering Order and Range Queries

Clustering columns let you scan a slice of a partition efficiently.

```sql
SELECT * FROM posts_by_user
WHERE user_id = 8b1c... 
  AND created_at > maxTimeuuid('2026-01-01 00:00:00')
LIMIT 20;
```

Range conditions are only allowed on **clustering columns** within a single partition, and only in clustering order. You cannot range-scan the partition key.

### Avoiding Large and Hot Partitions: Bucketing

Time-series data tends to grow unbounded per partition. The fix is **bucketing** — adding a time component to the partition key.

```sql
-- BAD: one ever-growing partition per sensor
CREATE TABLE readings_bad (
    sensor_id uuid,
    ts        timestamp,
    value     double,
    PRIMARY KEY (sensor_id, ts)
);

-- GOOD: partition per sensor per day, bounded size
CREATE TABLE readings (
    sensor_id uuid,
    day       date,          -- bucket
    ts        timestamp,
    value     double,
    PRIMARY KEY ((sensor_id, day), ts)
) WITH CLUSTERING ORDER BY (ts DESC);
```

Now each partition holds at most one day of data. Queries spanning multiple days issue one query per bucket (or use `IN`, sparingly).

### CQL Data Types

| Category | Types |
|----------|-------|
| Numeric | `int`, `bigint`, `smallint`, `tinyint`, `varint`, `decimal`, `float`, `double` |
| Text | `text`/`varchar`, `ascii` |
| Time | `timestamp`, `date`, `time`, `timeuuid` |
| Identity | `uuid`, `timeuuid` |
| Boolean/Binary | `boolean`, `blob` |
| Network | `inet` |
| Counter | `counter` (special, in dedicated tables) |
| Collections | `list<T>`, `set<T>`, `map<K,V>` |
| Vector (5.0) | `vector<float, N>` |

### Collections and User-Defined Types

```sql
CREATE TYPE address (
    street text,
    city   text,
    zip    text
);

CREATE TABLE users (
    user_id   uuid PRIMARY KEY,
    name      text,
    emails    set<text>,
    phones    map<text, text>,
    home      frozen<address>
);

UPDATE users SET emails = emails + {'new@example.com'} WHERE user_id = ...;
```

Keep collections **small** (hundreds of items max) — the whole collection is read and rewritten together. Use `frozen` for UDTs and nested collections.

### Counters

Counters are a distributed type for increment/decrement, in their own table:

```sql
CREATE TABLE page_views (
    page_id text PRIMARY KEY,
    views   counter
);
UPDATE page_views SET views = views + 1 WHERE page_id = 'home';
```

### What NOT to Do

- **No joins** — denormalize instead.
- **Avoid `ALLOW FILTERING`** — it scans across partitions and does not scale.
- **Avoid unbounded partitions** — always bound size with bucketing.
- **Avoid low-cardinality partition keys** (e.g., `gender`, `status`) — they create hot spots.
- **Avoid frequent deletes/overwrites in one partition** — they generate **tombstones** that hurt read performance (see topic 7).

### Modeling Methodology Summary

1. List every application query (access patterns) first.
2. Design one table per query (table-per-query pattern).
3. Pick a partition key that spreads load and bounds size; add buckets if needed.
4. Choose clustering columns for sort/range needs.
5. Accept denormalization; write to all relevant tables on update.
6. Validate estimated partition sizes and write/read fan-out.

### Key Takeaways

- Cassandra modeling is **query-first** and uses the **table-per-query** pattern.
- The **partition key** decides data placement and must be **high-cardinality and size-bounded**; **clustering columns** sort within a partition.
- Use **bucketing** (e.g., by day) to keep partitions small for time-series data.
- **Denormalize and duplicate** data across tables — there are no joins.
- Keep collections small, use `frozen` UDTs, and **avoid `ALLOW FILTERING`** and unbounded/hot partitions.
