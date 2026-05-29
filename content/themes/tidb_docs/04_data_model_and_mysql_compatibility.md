# TiDB
## 4. Data Model and Schema: MySQL Compatibility

TiDB implements the **MySQL 8.0 protocol and syntax**, so most applications, drivers, and tools (JDBC, Go's `database/sql`, ORMs, `mysqldump`, BI tools) work unchanged. This chapter covers the data model, what is and is not compatible, and TiDB-specific schema features.

### MySQL Compatibility at a Glance

TiDB supports the common surface of MySQL: most **data types**, **DML**, **DDL**, **prepared statements**, **views**, **window functions**, **common table expressions (CTEs)**, **JSON functions**, **character sets** (`utf8mb4` default), **user/privilege management**, and the `information_schema` / `performance_schema` databases.

```sql
SELECT VERSION();          -- e.g. '8.0.11-TiDB-v8.5.4'
SELECT tidb_version()\G    -- full TiDB build details
```

The reported `VERSION()` mimics MySQL 8.0 so client drivers behave correctly.

### Data Types

Supported types match MySQL closely:

| Category | Types |
|----------|-------|
| Integer | `TINYINT`, `SMALLINT`, `MEDIUMINT`, `INT`, `BIGINT` |
| Decimal/Float | `DECIMAL`, `FLOAT`, `DOUBLE` |
| String | `CHAR`, `VARCHAR`, `TEXT`, `BLOB`, `ENUM`, `SET`, `BINARY` |
| Date/Time | `DATE`, `DATETIME`, `TIMESTAMP`, `TIME`, `YEAR` |
| JSON | `JSON` |
| Vector (8.4+) | `VECTOR(n)` for AI/embedding similarity search |

```sql
CREATE TABLE documents (
  id       BIGINT PRIMARY KEY AUTO_RANDOM,
  title    VARCHAR(255) NOT NULL,
  metadata JSON,
  embedding VECTOR(768),                      -- vector search support
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Key TiDB-Specific Features

**AUTO_RANDOM** — distributes primary key values pseudo-randomly to avoid the write **hotspot** that monotonic `AUTO_INCREMENT` keys cause on a distributed store. Use it for high-write tables:

```sql
CREATE TABLE events (
  id   BIGINT PRIMARY KEY AUTO_RANDOM,
  payload JSON
);
```

**AUTO_INCREMENT caching** — TiDB allocates IDs in caches per node, so values are unique and increasing but **not strictly gap-free or globally monotonic**. Do not depend on sequential, gapless IDs.

**SHARD_ROW_ID_BITS** — for tables with a non-clustered integer/implicit primary key, scatters the internal `_tidb_rowid` to avoid hotspots:

```sql
CREATE TABLE logs (msg TEXT) SHARD_ROW_ID_BITS = 4 PRE_SPLIT_REGIONS = 4;
```

**Clustered vs. Non-Clustered Indexes** — TiDB lets the primary key be a **clustered index** (rows stored by PK, like InnoDB) or **non-clustered** (rows keyed by a hidden `_tidb_rowid`). Integer single-column PKs are clustered by default:

```sql
CREATE TABLE t1 (id INT PRIMARY KEY CLUSTERED, v INT);
CREATE TABLE t2 (id INT PRIMARY KEY NONCLUSTERED, v INT);
```

### Partitioning

TiDB supports **Range**, **Hash**, **List**, and **Key** partitioning. Partitioning helps manage time-series data and prune scans:

```sql
CREATE TABLE measurements (
  id BIGINT, ts DATE, value DOUBLE,
  PRIMARY KEY (id, ts)
) PARTITION BY RANGE (YEAR(ts)) (
  PARTITION p2024 VALUES LESS THAN (2025),
  PARTITION p2025 VALUES LESS THAN (2026),
  PARTITION pmax  VALUES LESS THAN MAXVALUE
);
```

### Foreign Keys

Since **TiDB 6.6** (and GA / production-ready by the 8.x line), **foreign keys** are supported with referential actions:

```sql
CREATE TABLE customers (id BIGINT PRIMARY KEY, name VARCHAR(100));
CREATE TABLE orders (
  id BIGINT PRIMARY KEY,
  customer_id BIGINT,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);
```

### Online, Asynchronous DDL

TiDB performs **online schema changes**: `ADD COLUMN`, `ADD INDEX`, `MODIFY COLUMN`, etc. run without locking the table for the full duration, using a multi-stage asynchronous protocol coordinated by the DDL owner. Adding an index backfills data in the background.

```sql
ALTER TABLE orders ADD COLUMN status VARCHAR(20) DEFAULT 'new';
ADMIN SHOW DDL JOBS;        -- watch progress of running/finished DDL
```

TiDB 8.5 added `tidb_enable_fast_create_table` to dramatically speed up creating many tables (useful for migrations).

### Notable Incompatibilities

These MySQL features are **not** supported (or differ) — plan around them:

- **Stored procedures** and **stored functions** — not supported.
- **Triggers** — not supported.
- **Events** (scheduler) — not supported (use TiDB's TTL feature or external schedulers).
- **`FULLTEXT` and `SPATIAL`/GIS indexes** — limited/experimental support.
- **`SAVEPOINT`** — supported (added in 6.2), but verify your version.
- **Storage engine clause** (`ENGINE=InnoDB`) — accepted but ignored; storage is always TiKV/TiFlash.
- **`SELECT ... FOR UPDATE`** — supported in pessimistic mode but locking semantics differ slightly.
- **Auto-increment** — values are unique and monotonic per node but may have gaps and are not globally ordered.
- **Default isolation** — `REPEATABLE READ` is implemented as **snapshot isolation** (no phantom protection identical to MySQL's gap locks).

### Time-To-Live (TTL) for Expiring Rows

Instead of triggers/events, TiDB offers row **TTL** to auto-expire data:

```sql
CREATE TABLE sessions (
  id BIGINT PRIMARY KEY,
  created_at TIMESTAMP
) TTL = created_at + INTERVAL 30 DAY;
```

### Migrating from MySQL

PingCAP provides tooling: **DM (Data Migration)** for continuous binlog replication from MySQL, **Dumpling** for logical export, and **TiDB Lightning** for fast bulk import. Schemas usually transfer with minimal changes — the main edits are removing triggers/procedures and adding `AUTO_RANDOM`/`SHARD_ROW_ID_BITS` to hot tables.

### Key Takeaways

- TiDB implements the **MySQL 8.0** protocol and most syntax; existing drivers, ORMs, and tools work.
- Use **`AUTO_RANDOM`** and **`SHARD_ROW_ID_BITS`** + **`PRE_SPLIT_REGIONS`** to avoid write hotspots on distributed storage.
- Primary keys can be **clustered** (default for integer single-column PKs) or **non-clustered**.
- **Foreign keys**, **partitioning**, **JSON**, **vectors**, and **online DDL** are supported; **stored procedures, triggers, and events are not**.
- Use **TTL** to expire rows and the **DM/Dumpling/Lightning** toolchain to migrate from MySQL.
