# CockroachDB
## 4. Data Model & Schema (SQL, PostgreSQL Compatibility)

CockroachDB uses a relational data model with a PostgreSQL-compatible SQL dialect. This chapter covers data types, schema design, the rules that make schemas perform well in a distributed system, and where PostgreSQL compatibility ends.

### Databases, Schemas, Tables

CockroachDB follows the PostgreSQL three-part naming model: `database.schema.table`. Newly created databases include a `public` schema by default.

```sql
CREATE DATABASE store;
USE store;                          -- set the current database
CREATE SCHEMA inventory;            -- optional named schema
```

### Data Types

CockroachDB supports the common PostgreSQL types:

| Category | Types |
|----------|-------|
| Numeric | `INT` (`INT8`/`INT4`/`INT2`), `DECIMAL`/`NUMERIC`, `FLOAT`, `SERIAL` |
| String | `STRING`/`TEXT`/`VARCHAR`/`CHAR` |
| Boolean | `BOOL` |
| Date/Time | `DATE`, `TIME`, `TIMESTAMP`, `TIMESTAMPTZ`, `INTERVAL` |
| Binary | `BYTES`/`BLOB` |
| UUID | `UUID` |
| JSON | `JSONB` (recommended over `JSON`) |
| Arrays | `INT[]`, `STRING[]`, etc. |
| Spatial | `GEOMETRY`, `GEOGRAPHY` (PostGIS-compatible) |
| Other | `INET`, `BIT`, `ENUM` (via `CREATE TYPE`) |

```sql
CREATE TABLE products (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku         STRING NOT NULL UNIQUE,
    name        STRING NOT NULL,
    price       DECIMAL(12,2) NOT NULL CHECK (price >= 0),
    tags        STRING[],
    attributes  JSONB,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enumerated types
CREATE TYPE order_status AS ENUM ('pending', 'paid', 'shipped', 'cancelled');
```

### Primary Keys Matter More Here

In a distributed system the **primary key is also the storage order** of the table (it is the primary index). Choosing it well is the single most important schema decision.

- **Every table has a primary key.** If you do not declare one, CockroachDB creates a hidden `rowid` column with `unique_rowid()`.
- **Avoid sequential keys for high write throughput.** A monotonically increasing key (like `SERIAL` or a timestamp) sends all new writes to the **last range** — a "hotspot." Prefer **UUIDs** or use hash-sharded indexes.

```sql
-- Hot: sequential primary key concentrates writes on one range
CREATE TABLE events_bad (id SERIAL PRIMARY KEY, ts TIMESTAMPTZ);

-- Better: random UUID spreads writes across ranges
CREATE TABLE events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ts TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Or hash-shard a naturally sequential key to distribute load
CREATE TABLE metrics (
    ts   TIMESTAMPTZ NOT NULL,
    name STRING NOT NULL,
    val  FLOAT,
    PRIMARY KEY (ts, name) USING HASH WITH (bucket_count = 8)
);
```

### Constraints and Foreign Keys

CockroachDB supports `PRIMARY KEY`, `UNIQUE`, `CHECK`, `NOT NULL`, `DEFAULT`, and `FOREIGN KEY` constraints with cascading actions.

```sql
CREATE TABLE orders (
    id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product   UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    qty       INT NOT NULL CHECK (qty > 0),
    status    order_status NOT NULL DEFAULT 'pending'
);
```

### Computed Columns

```sql
CREATE TABLE invoices (
    qty        INT NOT NULL,
    unit_price DECIMAL NOT NULL,
    total      DECIMAL AS (qty * unit_price) STORED
);
```

### Working With JSONB

```sql
INSERT INTO products (sku, name, price, attributes)
VALUES ('A1', 'Widget', 9.99, '{"color":"red","weight_g":120}');

-- Query into JSON
SELECT name FROM products WHERE attributes->>'color' = 'red';

-- Index a JSON path with an inverted index
CREATE INVERTED INDEX ON products (attributes);
```

### Online Schema Changes

CockroachDB performs schema changes (adding columns, indexes, etc.) **online**, without taking the table offline or holding long locks, using a multi-stage background process.

```sql
ALTER TABLE products ADD COLUMN discontinued BOOL NOT NULL DEFAULT false;
CREATE INDEX ON orders (status);
ALTER TABLE orders RENAME COLUMN qty TO quantity;
```

### PostgreSQL Compatibility: What Works

CockroachDB is **wire-compatible** with PostgreSQL and supports the bulk of the dialect: standard DML, joins, CTEs, window functions, subqueries, views, sequences, most built-in functions, prepared statements, and the `pg_catalog` / `information_schema` introspection tables. Most PostgreSQL drivers and many ORMs (GORM, Hibernate, SQLAlchemy, Prisma, ActiveRecord, Sequelize) work.

### PostgreSQL Compatibility: Known Differences

CockroachDB is **not 100% PostgreSQL**. Notable gaps and differences:

- **No `CREATE DOMAIN`** and **no range types**.
- **No XML functions/type.**
- **No foreign data wrappers**, **no column-level privileges** (table-level granularity), **no template databases**.
- **Advisory lock functions** are largely no-ops.
- **Stricter implicit type casting** — Postgres auto-casts literals based on context; CockroachDB is more explicit, which can surface during migration. Use explicit casts (`'5'::INT`).
- **`INT` defaults to 64-bit (`INT8`)**, unlike Postgres `INTEGER` (32-bit).
- Some PostgreSQL extensions are unavailable; check the **SQL Feature Support** and **Known Limitations** docs for your version.

Always consult the version-specific **Known Limitations** page before a migration.

### Schema Design Tips for Distributed SQL

1. **Pick non-sequential primary keys** (UUID or hash-sharded) for write-heavy tables.
2. **Keep rows reasonably sized**; very large `BYTES`/`JSONB` blobs bloat ranges.
3. **Index for your queries**, but don't over-index — every secondary index is its own replicated data.
4. **Use foreign keys deliberately** — they add cross-range checks; batch related writes in a transaction.
5. **Plan localities early** if you'll go multi-region (covered in chapter 7).

### Key Takeaways

- CockroachDB offers a **rich, PostgreSQL-compatible type system**, including `JSONB`, arrays, `UUID`, `ENUM`, and spatial types.
- The **primary key determines physical storage order** — avoid sequential keys to prevent write hotspots; use UUIDs or **hash-sharded** keys.
- It supports **online, non-blocking schema changes**.
- It is **wire-compatible** with PostgreSQL and works with most drivers/ORMs, but has **known gaps** (no `CREATE DOMAIN`, range types, XML, FDWs; stricter type casting; `INT` = 64-bit).
- Always verify against the version-specific **Known Limitations** documentation before migrating.
