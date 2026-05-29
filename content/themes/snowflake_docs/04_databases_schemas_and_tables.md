# Snowflake
## 4. Databases, Schemas & Tables

This chapter covers the data objects you create most: databases, schemas, the several table types, views, data types (including semi-structured), and the constraints/sequences that round out modeling in Snowflake.

### Databases and schemas

A **database** is a logical container for schemas; a **schema** is a container for tables, views, and other objects. Together they form the namespace `DATABASE.SCHEMA.OBJECT`.

```sql
CREATE DATABASE analytics
  DATA_RETENTION_TIME_IN_DAYS = 7   -- Time Travel window
  COMMENT = 'Curated analytics layer';

CREATE SCHEMA analytics.marts
  WITH MANAGED ACCESS;              -- centralizes grant management

-- Transient schema: no Fail-safe, cheaper, for reproducible/staging data
CREATE TRANSIENT SCHEMA analytics.staging;
```

Two special schemas exist in every database: **INFORMATION_SCHEMA** (ANSI metadata views) and **PUBLIC** (the default schema).

### Table types

Snowflake offers several table types, each with different persistence and cost characteristics.

| Type | Time Travel | Fail-safe | Use case |
|------|-------------|-----------|----------|
| **Permanent** | up to 90 days (Enterprise) | 7 days | Production data |
| **Transient** | 0–1 day | none | Staging, easily reproducible data |
| **Temporary** | 0–1 day | none | Session-scoped scratch data |
| **External** | n/a | n/a | Query files in cloud storage in place |
| **Dynamic** | n/a | n/a | Declarative, auto-refreshing transforms |

```sql
-- Permanent (default)
CREATE TABLE orders (
    order_id    INT,
    customer_id INT,
    amount      NUMBER(12,2),
    order_ts    TIMESTAMP_NTZ DEFAULT CURRENT_TIMESTAMP()
);

-- Transient: skip Fail-safe to save storage cost
CREATE TRANSIENT TABLE stg_orders LIKE orders;

-- Temporary: dropped at end of session
CREATE TEMPORARY TABLE tmp_calc (id INT, val FLOAT);
```

#### External tables

External tables let you query data files (Parquet, CSV, JSON) that remain in your cloud storage—useful for data lakes.

```sql
CREATE EXTERNAL TABLE ext_events (
    event_date DATE AS (value:c1::DATE)
)
  LOCATION = @my_ext_stage/events/
  FILE_FORMAT = (TYPE = PARQUET)
  AUTO_REFRESH = TRUE;
```

#### Dynamic tables

**Dynamic tables** are a declarative way to build transformation pipelines: you define the target with a SELECT and a freshness target (`TARGET_LAG`), and Snowflake automatically and incrementally keeps it up to date. They replace many manual `STREAM` + `TASK` patterns.

```sql
CREATE OR REPLACE DYNAMIC TABLE daily_sales
  TARGET_LAG = '1 hour'
  WAREHOUSE  = transform_wh
AS
  SELECT order_date, product_id, SUM(amount) AS revenue
  FROM orders
  GROUP BY order_date, product_id;
```

### Data types

| Category | Types |
|----------|-------|
| **Numeric** | `NUMBER(p,s)`, `INT`, `FLOAT`, `DECFLOAT` |
| **String** | `VARCHAR(n)`, `STRING`, `TEXT`, `CHAR` |
| **Boolean** | `BOOLEAN` |
| **Date/Time** | `DATE`, `TIME`, `TIMESTAMP_NTZ`, `TIMESTAMP_LTZ`, `TIMESTAMP_TZ` |
| **Semi-structured** | `VARIANT`, `OBJECT`, `ARRAY` |
| **Geospatial** | `GEOGRAPHY`, `GEOMETRY` |
| **Vector (AI)** | `VECTOR(FLOAT, n)` |

Note that `INT`, `BIGINT`, etc. are all synonyms for `NUMBER(38,0)`; Snowflake has a single underlying integer type. The newer **`DECFLOAT`** type (added in 2026 clients) gives exact decimal representation with 38 digits and a dynamic exponent.

### Semi-structured data

```sql
CREATE TABLE events (id INT, payload VARIANT);

INSERT INTO events
SELECT 1, PARSE_JSON('{"user":{"id":42,"tags":["a","b"]},"score":9.5}');

-- Traverse with dot / bracket notation and cast with ::
SELECT
    payload:user.id::INT        AS user_id,
    payload:user.tags[0]::STRING AS first_tag,
    payload:score::FLOAT        AS score
FROM events;

-- FLATTEN explodes arrays into rows
SELECT e.id, f.value::STRING AS tag
FROM events e,
     LATERAL FLATTEN(input => e.payload:user.tags) f;
```

### Views and materialized views

```sql
-- Standard view: stored query, computed on read
CREATE VIEW v_high_value AS
  SELECT * FROM orders WHERE amount > 1000;

-- Secure view: hides definition, enforces row-level logic for sharing
CREATE SECURE VIEW sv_customer_orders AS
  SELECT * FROM orders WHERE customer_id = CURRENT_USER_ID();

-- Materialized view (Enterprise+): precomputed and auto-maintained
CREATE MATERIALIZED VIEW mv_product_totals AS
  SELECT product_id, SUM(amount) AS total
  FROM orders GROUP BY product_id;
```

Materialized views are best for expensive aggregations over large, slowly changing tables. They incur **serverless maintenance credits** and have restrictions (no joins, limited functions), so prefer **dynamic tables** for complex pipelines.

### Constraints and sequences

Snowflake **enforces only `NOT NULL`**. `PRIMARY KEY`, `UNIQUE`, and `FOREIGN KEY` are recorded as **metadata for documentation and the optimizer but are not enforced** (except in some preview features). Define them anyway for clarity and BI tooling.

```sql
CREATE TABLE customers (
    customer_id INT NOT NULL,
    email       STRING,
    CONSTRAINT pk_customer PRIMARY KEY (customer_id)  -- not enforced
);

-- Sequences generate unique numbers
CREATE SEQUENCE seq_order_id START = 1 INCREMENT = 1;
INSERT INTO orders (order_id, customer_id, amount)
  VALUES (seq_order_id.NEXTVAL, 100, 25.00);

-- Or use auto-increment / identity columns
CREATE TABLE invoices (
    invoice_id INT AUTOINCREMENT START 1 INCREMENT 1,
    total      NUMBER(12,2)
);
```

### Modifying tables

```sql
ALTER TABLE orders ADD COLUMN channel STRING;
ALTER TABLE orders RENAME COLUMN amount TO order_amount;
ALTER TABLE orders DROP COLUMN channel;
ALTER TABLE orders SET DATA_RETENTION_TIME_IN_DAYS = 30;

-- Inspect structure and metadata
DESCRIBE TABLE orders;
SHOW TABLES IN SCHEMA analytics.marts;
SELECT * FROM analytics.INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'ORDERS';
```

### Key Takeaways

- The hierarchy is **Database → Schema → Object**; `INFORMATION_SCHEMA` and `PUBLIC` exist in every database.
- Choose table types deliberately: **permanent** for production, **transient/temporary** to avoid Fail-safe cost, **external** for in-place lake data, **dynamic** for declarative auto-refreshing pipelines.
- Snowflake natively handles **semi-structured data** via `VARIANT`/`OBJECT`/`ARRAY` with dot notation and `FLATTEN`, plus **`VECTOR`** for AI.
- **Materialized views** precompute aggregations (Enterprise+, with limits); **dynamic tables** are the modern choice for complex transforms.
- Only **`NOT NULL`** is enforced—other constraints are metadata; use **sequences/autoincrement** for surrogate keys.
