# YugabyteDB
## 5. YCQL: The Cassandra-Compatible API

**YCQL** is YugabyteDB's semi-relational API, modeled on the **Apache Cassandra Query Language (CQL)**. It targets internet-scale OLTP and HTAP workloads that need massive ingest, predictable low-latency key-based access, native JSON, and flexible collection types — while still offering **strong consistency** and **distributed ACID transactions**, which Apache Cassandra lacks.

### YCQL vs Apache Cassandra

YugabyteDB is a **CP** (Consistent + Partition-tolerant) database, whereas Apache Cassandra is **AP** (Available + Partition-tolerant). Key consequences:

| Aspect                  | Apache Cassandra        | YCQL (YugabyteDB)                       |
|-------------------------|-------------------------|-----------------------------------------|
| Consistency model       | Tunable, eventual (AP)  | Strong / linearizable per row (CP)      |
| Single-row reads/writes | May be stale            | Strongly consistent (guaranteed)        |
| Secondary indexes       | Eventually consistent   | Strongly consistent, distributed        |
| Multi-row transactions  | Limited (LWT only)      | Distributed ACID transactions           |
| JSON                    | No native type          | Native `JSONB` column type              |

### Connecting

YCQL listens on port **9042**. Use `ycqlsh` or any Cassandra driver (DataStax drivers, gocql, etc.).

```bash
ycqlsh 10.0.0.1 9042 -u cassandra -p cassandra
```

### Keyspaces & Tables

A **keyspace** is the namespace (analogous to a database). YCQL data modeling is **query-driven**: you design the primary key around your access patterns.

```sql
CREATE KEYSPACE IF NOT EXISTS social;

CREATE TABLE social.user_feed (
    user_id    UUID,
    post_ts    TIMESTAMP,
    post_id    UUID,
    author     TEXT,
    body       TEXT,
    PRIMARY KEY ((user_id), post_ts, post_id)
) WITH CLUSTERING ORDER BY (post_ts DESC);
```

### Primary Key Structure

YCQL primary keys have two parts:

- **Partition key** — the value(s) in the **first parentheses** `((user_id))`. Hashed to choose the tablet; determines data locality. All rows with the same partition key live together on one tablet.
- **Clustering columns** — the remaining key columns (`post_ts`, `post_id`). They **sort rows within the partition** (here newest-first via `CLUSTERING ORDER BY ... DESC`).

This makes "fetch the latest N posts for a user" a single-partition, single-node, sorted read — extremely fast.

```sql
SELECT post_id, author, body
FROM social.user_feed
WHERE user_id = 11111111-1111-1111-1111-111111111111
LIMIT 20;     -- already in DESC post_ts order
```

### Data Types & Collections

YCQL supports CQL types plus native **`JSONB`**, and collection types `LIST`, `SET`, `MAP`, `FROZEN`, plus `COUNTER`.

```sql
CREATE TABLE social.profiles (
    user_id  UUID PRIMARY KEY,
    handle   TEXT,
    emails   SET<TEXT>,
    prefs    MAP<TEXT, TEXT>,
    profile  JSONB
);

INSERT INTO social.profiles (user_id, handle, emails, prefs, profile)
VALUES (uuid(), 'ada', {'a@x.com','a@y.com'}, {'theme':'dark'},
        '{"bio":"engineer","links":["site.com"]}');

-- Update a collection element and a JSON field
UPDATE social.profiles SET prefs = prefs + {'lang':'en'} WHERE user_id = ...;
UPDATE social.profiles SET profile->'bio' = '"writer"' WHERE user_id = ...;
```

### Counters

```sql
CREATE TABLE social.post_likes (
    post_id UUID PRIMARY KEY,
    likes   COUNTER
);
UPDATE social.post_likes SET likes = likes + 1 WHERE post_id = ...;
```

### Time-To-Live (TTL)

A standout YCQL feature is per-row/per-column **TTL**, ideal for time-series and ephemeral data. Expired rows are reclaimed efficiently via DocDB's TTL-aware compaction.

```sql
INSERT INTO social.sessions (sid, data) VALUES (uuid(), 'token')
USING TTL 3600;          -- expires in 1 hour

-- Table-level default TTL
CREATE TABLE social.tmp (k UUID PRIMARY KEY, v TEXT)
WITH default_time_to_live = 86400;
```

### Secondary Indexes

Unlike Cassandra, YCQL secondary indexes are **strongly consistent** and can be covering. They are backed by their own internal tables and kept in sync via distributed transactions.

```sql
CREATE INDEX idx_feed_author
  ON social.user_feed (author)
  INCLUDE (body);        -- covering index

SELECT body FROM social.user_feed WHERE author = 'ada';
```

### Transactions

YCQL supports multi-row, multi-table distributed ACID transactions using `BEGIN TRANSACTION ... END TRANSACTION`, running at **Snapshot** isolation.

```sql
BEGIN TRANSACTION
  INSERT INTO social.user_feed (user_id, post_ts, post_id, author, body)
    VALUES (..., totimestamp(now()), uuid(), 'ada', 'hello');
  UPDATE social.post_likes SET likes = likes + 0 WHERE post_id = ...;
END TRANSACTION;
```

For single-row conditional writes, lightweight transactions (LWT) use `IF`:

```sql
INSERT INTO social.profiles (user_id, handle)
VALUES (uuid(), 'ada') IF NOT EXISTS;

UPDATE social.profiles SET handle = 'ada2'
WHERE user_id = ... IF handle = 'ada';
```

### Prepared Statements & Drivers

YCQL works with standard Cassandra drivers; YugabyteDB also offers cluster-aware forks that route requests to the partition leader for optimal latency. Always use prepared statements for hot paths.

### When To Choose YCQL Over YSQL

Pick **YCQL** when:
- The workload is dominated by **single-partition** key access (high throughput, low latency).
- You need **massive ingest** (time-series, IoT, feeds, messaging).
- You want native **TTL** and flexible **collections/JSON** without heavy JOINs.

Pick **YSQL** when you need JOINs, referential integrity, and complex relational queries across keys (at the cost of cross-node coordination).

### Key Takeaways

- **YCQL** is Cassandra-CQL-compatible (port **9042**) but **strongly consistent (CP)**, with strongly-consistent secondary indexes and distributed ACID transactions.
- Primary keys split into a **partition key** (hash → tablet/locality) and **clustering columns** (sorted within partition) — model around your query patterns.
- Native **`JSONB`**, collections (`SET`/`MAP`/`LIST`), `COUNTER`, and per-row/column **TTL** make it excellent for time-series, IoT, and feed workloads.
- Use **`BEGIN/END TRANSACTION`** for multi-row ACID and `IF`-conditional **LWT** for single-row compare-and-set.
- Choose YCQL for **single-partition, high-ingest** access; choose YSQL for relational JOIN-heavy workloads.
