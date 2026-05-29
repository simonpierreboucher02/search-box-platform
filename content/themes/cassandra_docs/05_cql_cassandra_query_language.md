# Apache Cassandra
## 5. CQL: Cassandra Query Language

**CQL** is Cassandra's primary interface. It looks like SQL on purpose, but its execution model is distributed and query-restricted. This topic is a practical reference: DDL, DML, querying rules, batches, TTL, lightweight transactions, and the `cqlsh` shell.

### The cqlsh Shell

```bash
cqlsh 10.0.0.11 9042 -u admin -p secret
cqlsh> USE ecommerce;
cqlsh:ecommerce> DESCRIBE TABLES;
cqlsh:ecommerce> DESCRIBE TABLE orders;
cqlsh:ecommerce> CONSISTENCY QUORUM;     -- set CL for the session
cqlsh:ecommerce> SOURCE 'schema.cql';    -- run a file
cqlsh:ecommerce> COPY orders TO 'orders.csv';   -- export
cqlsh:ecommerce> COPY orders FROM 'orders.csv'; -- import
```

### DDL: Defining Schema

```sql
CREATE KEYSPACE shop
  WITH replication = {'class':'NetworkTopologyStrategy','dc1':3};

CREATE TABLE shop.products (
    category   text,
    product_id uuid,
    name       text,
    price      decimal,
    tags       set<text>,
    PRIMARY KEY (category, product_id)
) WITH CLUSTERING ORDER BY (product_id ASC)
  AND default_time_to_live = 0
  AND comment = 'Catalog by category';

-- Evolve schema
ALTER TABLE shop.products ADD in_stock boolean;
ALTER TABLE shop.products DROP tags;
DROP TABLE shop.products;
TRUNCATE shop.products;     -- delete all rows, keep schema
```

You can **add and drop columns** but cannot change a column's type or alter the primary key — that requires a new table and migration.

### DML: Writing Data

#### INSERT (an upsert)

In Cassandra, `INSERT` and `UPDATE` are both **upserts** — they create the row if absent, overwrite columns if present. There is no "row already exists" error.

```sql
INSERT INTO shop.products (category, product_id, name, price)
VALUES ('books', uuid(), 'CQL Guide', 29.99);

-- Insert only if it does not exist (lightweight transaction)
INSERT INTO shop.products (category, product_id, name)
VALUES ('books', 11111111-1111-1111-1111-111111111111, 'New')
IF NOT EXISTS;
```

#### UPDATE

```sql
UPDATE shop.products
SET price = 24.99, in_stock = true
WHERE category = 'books' AND product_id = 1111...;

-- Conditional update (LWT)
UPDATE shop.products SET price = 19.99
WHERE category = 'books' AND product_id = 1111...
IF price = 24.99;
```

#### DELETE

```sql
DELETE FROM shop.products WHERE category='books' AND product_id=1111...;
DELETE price FROM shop.products WHERE category='books' AND product_id=1111...;  -- one column
DELETE FROM shop.products WHERE category='books';   -- whole partition
```

Every delete writes a **tombstone** (a marker), not an immediate removal. Excessive tombstones degrade reads — design to minimize deletes.

### Querying Data: The Rules

The single most important CQL rule: **you can only filter efficiently by the full partition key, plus a prefix of the clustering columns.**

```sql
-- Valid: full partition key
SELECT * FROM shop.products WHERE category = 'books';

-- Valid: partition key + clustering column
SELECT * FROM shop.products
WHERE category = 'books' AND product_id = 1111...;

-- Valid: range on clustering column within a partition
SELECT * FROM readings
WHERE sensor_id = ... AND day = '2026-05-29' AND ts >= '2026-05-29 08:00:00';

-- INVALID: filtering by a non-key column without an index
SELECT * FROM shop.products WHERE name = 'CQL Guide';
-- Error unless you add ALLOW FILTERING (slow) or an index
```

#### ALLOW FILTERING (use with caution)

```sql
SELECT * FROM shop.products WHERE price < 20 ALLOW FILTERING;
```

This forces a scan across partitions on every node. It is acceptable only for small tables or admin tasks — **never on a hot production path**. Prefer designing a query table or adding an SAI index (topic 8).

#### Ordering and Limits

```sql
SELECT * FROM posts_by_user WHERE user_id = ...
ORDER BY created_at DESC
LIMIT 20;
```

`ORDER BY` is only allowed on clustering columns and only in (or reverse of) their defined clustering order.

### Time To Live (TTL)

TTL auto-expires data — perfect for caches, sessions, and time-series retention.

```sql
INSERT INTO sessions (id, data) VALUES ('abc', 'x') USING TTL 3600;  -- 1 hour
UPDATE sessions USING TTL 86400 SET data = 'y' WHERE id = 'abc';

-- Inspect remaining TTL and write time
SELECT id, TTL(data), WRITETIME(data) FROM sessions WHERE id='abc';

-- Table-wide default
ALTER TABLE sessions WITH default_time_to_live = 604800;
```

Expired data becomes a tombstone until compaction removes it.

### Batches

CQL `BATCH` groups statements. **Important nuance:** batches are for **atomicity, not performance**. A batch spanning many partitions adds coordinator overhead and can hurt throughput. Use **single-partition batches** for atomic multi-row writes.

```sql
BEGIN BATCH
  INSERT INTO posts_by_user (user_id, created_at, post_id, body)
    VALUES (u1, now(), p1, 'hi');
  INSERT INTO posts_by_id (post_id, user_id, body)
    VALUES (p1, u1, 'hi');
APPLY BATCH;
```

Use `UNLOGGED BATCH` for single-partition batches to skip the batch log overhead. Avoid large multi-partition `LOGGED BATCH`.

### Lightweight Transactions (LWT)

LWT provides **linearizable, compare-and-set** semantics using the **Paxos** protocol — for the cases you genuinely need conditional writes (uniqueness, optimistic locking).

```sql
-- Atomic account creation
INSERT INTO accounts (username, email) VALUES ('alice', 'a@x.com')
IF NOT EXISTS;

-- Optimistic concurrency
UPDATE inventory SET qty = 4 WHERE sku = 'A1' IF qty = 5;
-- returns [applied]=true/false
```

LWT is **much slower** than normal writes (4 round trips for Paxos) and is scoped to a single partition. Use sparingly.

### Functions, JSON, and TUPLE

```sql
SELECT toTimestamp(now());                 -- time functions
SELECT * FROM products WHERE category='books' ;

-- JSON support
INSERT INTO products JSON '{"category":"toys","product_id":"...","name":"Top"}';
SELECT JSON * FROM products WHERE category = 'toys';
```

### Paging

Large result sets are automatically paged by drivers (fetch size, default 5000 rows). In `cqlsh`, paging is on by default; control with `PAGING 100;` or `PAGING OFF;`.

### Key Takeaways

- CQL **resembles SQL** but `INSERT`/`UPDATE` are **upserts**, and there are no joins or arbitrary `WHERE` clauses.
- Filter only by the **full partition key + clustering prefix**; avoid `ALLOW FILTERING` on hot paths.
- **TTL** auto-expires data; deletes create **tombstones** — minimize them.
- Use **single-partition batches** for atomicity (not for speed); avoid large multi-partition `LOGGED BATCH`.
- **LWT (`IF`)** gives Paxos-based compare-and-set but is slow and single-partition — use only when necessary.
- `cqlsh` is the shell for DDL, DML, `COPY`, `SOURCE`, and per-session `CONSISTENCY`.
