# YugabyteDB
## 4. YSQL: The PostgreSQL-Compatible API

**YSQL** is YugabyteDB's fully relational, distributed SQL API. It is **wire-compatible with PostgreSQL**, reusing the upstream PostgreSQL query layer (rebased onto **PostgreSQL 15** in the 2025 series) on top of the distributed DocDB storage engine. This means existing PostgreSQL drivers, ORMs, the `psql` shell, and most SQL features work with little or no change.

### Connecting

YSQL listens on port **5433** (not Postgres's 5432). Use the bundled `ysqlsh` (a `psql` fork) or any PostgreSQL driver.

```bash
ysqlsh -h 10.0.0.1 -p 5433 -U yugabyte -d yugabyte
# or with a standard PostgreSQL client:
psql "host=10.0.0.1 port=5433 user=yugabyte dbname=yugabyte sslmode=require"
```

Connection strings for common drivers:

```
postgresql://yugabyte:password@10.0.0.1:5433/mydb?sslmode=require
jdbc:postgresql://10.0.0.1:5433/mydb
```

YugabyteDB also ships **smart drivers** (JDBC, Go, Python, Node) that are cluster-aware: they discover all nodes and load-balance connections automatically.

### Databases, Schemas, Roles

```sql
CREATE DATABASE shop;
\c shop                              -- connect to it
CREATE SCHEMA inventory;
CREATE ROLE app_user LOGIN PASSWORD 'secret';
GRANT CONNECT ON DATABASE shop TO app_user;
GRANT USAGE ON SCHEMA inventory TO app_user;
```

### Tables, Keys & Sharding Hints

YSQL DDL is standard PostgreSQL DDL, extended with sharding directives. The **primary key** determines how rows are sharded and ordered.

```sql
CREATE TABLE inventory.orders (
    order_id    BIGINT GENERATED ALWAYS AS IDENTITY,
    customer_id BIGINT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'pending',
    total       NUMERIC(12,2) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (order_id HASH)        -- hash-shard by order_id
) SPLIT INTO 16 TABLETS;

CREATE TABLE inventory.order_items (
    order_id BIGINT NOT NULL,
    sku      TEXT NOT NULL,
    qty      INT NOT NULL,
    PRIMARY KEY (order_id HASH, sku ASC),   -- co-locate items with their order's tablet by hash; range-order by sku
    FOREIGN KEY (order_id) REFERENCES inventory.orders(order_id)
);
```

- `HASH` (default) distributes rows evenly — best for point lookups.
- `ASC`/`DESC` makes the key range-sharded — best for range scans and `ORDER BY`.

### CRUD & Relational Queries

Full SQL is available: JOINs, subqueries, CTEs, window functions, aggregates.

```sql
INSERT INTO inventory.orders (customer_id, total)
VALUES (42, 199.50) RETURNING order_id;

UPDATE inventory.orders SET status = 'shipped' WHERE order_id = 1;

-- JOIN across distributed tables
SELECT o.order_id, o.total, count(i.sku) AS line_items
FROM inventory.orders o
JOIN inventory.order_items i USING (order_id)
WHERE o.created_at > now() - INTERVAL '7 days'
GROUP BY o.order_id, o.total
ORDER BY o.total DESC
LIMIT 20;
```

### Data Types

YSQL supports the rich PostgreSQL type system: numeric/`NUMERIC`, `TEXT`, `BOOLEAN`, `TIMESTAMPTZ`, `UUID`, arrays, `JSONB`, `ENUM`, ranges, and more.

```sql
CREATE TABLE events (
    id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tags    TEXT[],
    payload JSONB,
    ts      TIMESTAMPTZ DEFAULT now()
);

INSERT INTO events (tags, payload)
VALUES (ARRAY['login','web'], '{"ip":"1.2.3.4","ok":true}');

SELECT id FROM events WHERE payload->>'ok' = 'true' AND 'login' = ANY(tags);
```

### Indexes

Secondary indexes in YSQL are **global** (distributed) and strongly consistent. Use `INCLUDE` for covering indexes.

```sql
CREATE INDEX idx_orders_customer
  ON inventory.orders (customer_id HASH) INCLUDE (status, total);

-- Partial and expression indexes work too
CREATE INDEX idx_pending ON inventory.orders (created_at)
  WHERE status = 'pending';
```

### Extensions

YSQL supports many PostgreSQL extensions, including **`pgcrypto`**, **`uuid-ossp`**, **`pg_stat_statements`**, **`pgaudit`**, **`postgres_fdw`**, and notably **`pgvector`** for AI/embedding workloads.

```sql
CREATE EXTENSION IF NOT EXISTS pgvector;

CREATE TABLE docs (
    id        BIGSERIAL PRIMARY KEY,
    content   TEXT,
    embedding vector(1536)
);

-- Nearest-neighbor search (cosine distance)
SELECT id, content
FROM docs
ORDER BY embedding <=> '[0.12, 0.04, ...]'::vector
LIMIT 5;
```

### Transactions

YSQL provides full distributed ACID transactions (covered in depth in chapter 7).

```sql
BEGIN ISOLATION LEVEL SERIALIZABLE;
  UPDATE accounts SET balance = balance - 100 WHERE id = 1;
  UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;
```

### Stored Procedures, Triggers, Views

PL/pgSQL functions, procedures, triggers, and views are supported.

```sql
CREATE OR REPLACE FUNCTION order_total(p_order BIGINT)
RETURNS NUMERIC LANGUAGE plpgsql AS $$
DECLARE t NUMERIC;
BEGIN
  SELECT sum(qty) INTO t FROM inventory.order_items WHERE order_id = p_order;
  RETURN coalesce(t, 0);
END;
$$;

CREATE VIEW recent_orders AS
  SELECT * FROM inventory.orders WHERE created_at > now() - INTERVAL '1 day';
```

### Compatibility Notes & Differences

While highly compatible, a few PostgreSQL behaviors differ because the storage engine is distributed:

- **Default isolation** in YSQL is effectively snapshot-based; `SERIALIZABLE` and `READ COMMITTED` are supported.
- Sequences (`SERIAL`/identity) can be slower than Postgres due to distributed coordination; prefer `GENERATED ... AS IDENTITY` with caching or UUIDs for high-insert tables.
- Some Postgres internals (certain system catalogs, `VACUUM` semantics) behave differently; YugabyteDB uses LSM compaction instead of MVCC bloat + vacuum.
- Use **colocated tables** (chapter 7) for many small tables to avoid per-tablet overhead.

### EnhancedPostgreSQL Compatibility Mode

Recent releases introduced an enhanced PostgreSQL compatibility profile that tightens behavioral parity (planner, catalog, and feature coverage) to ease lift-and-shift migrations from PostgreSQL. Enable it at cluster creation when migrating existing Postgres apps.

### Key Takeaways

- **YSQL** is wire-compatible with **PostgreSQL 15**, so existing drivers, `psql`/`ysqlsh`, ORMs, and most SQL work directly on port **5433**.
- The **primary key** controls sharding (`HASH` for even distribution, `ASC`/`DESC` for range scans); use `SPLIT INTO` to pre-split.
- Secondary indexes are **global and strongly consistent**; `INCLUDE` enables covering indexes and partial/expression indexes are supported.
- Rich type system (`JSONB`, arrays, `UUID`) plus extensions like **`pgvector`**, `pgcrypto`, and `pg_stat_statements`.
- Be mindful of distributed-specific differences: sequence cost, LSM compaction (no `VACUUM` bloat model), and the value of **colocation** for many small tables.
