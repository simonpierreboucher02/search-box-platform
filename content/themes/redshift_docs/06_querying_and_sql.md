# Amazon Redshift
## 6. Querying and SQL

### Redshift SQL Dialect

Redshift's SQL is derived from **PostgreSQL 8.0.2**, so standard `SELECT`,
joins, subqueries, CTEs, and most operators behave familiarly. However,
Redshift adds analytics-focused features and omits some PostgreSQL features
(e.g. no table-level triggers, limited stored-procedure language, no
`SERIAL`—use `IDENTITY`). Always validate function support against the current
Redshift docs.

```sql
-- IDENTITY column instead of SERIAL
CREATE TABLE t (id BIGINT IDENTITY(1,1), name VARCHAR(100));
```

### Core SELECT, Joins, and Aggregation

```sql
SELECT c.segment,
       date_trunc('month', o.order_ts) AS mo,
       COUNT(*)              AS orders,
       SUM(o.total_amount)   AS revenue,
       AVG(o.total_amount)   AS avg_order
FROM fact_orders o
JOIN dim_customer c ON c.customer_id = o.customer_id
WHERE o.order_ts >= DATEADD(month, -6, CURRENT_DATE)
GROUP BY 1, 2
HAVING SUM(o.total_amount) > 10000
ORDER BY mo, revenue DESC;
```

### Common Table Expressions (CTEs)

```sql
WITH monthly AS (
    SELECT customer_id,
           date_trunc('month', order_ts) AS mo,
           SUM(total_amount) AS rev
    FROM fact_orders
    GROUP BY 1, 2
)
SELECT customer_id, mo, rev,
       rev - LAG(rev) OVER (PARTITION BY customer_id ORDER BY mo) AS mom_change
FROM monthly
ORDER BY customer_id, mo;
```

### Window Functions

Window functions are central to analytics in Redshift.

```sql
SELECT
    product_id,
    order_ts,
    total_amount,
    ROW_NUMBER()  OVER (PARTITION BY product_id ORDER BY order_ts)        AS seq,
    RANK()        OVER (PARTITION BY product_id ORDER BY total_amount DESC) AS amt_rank,
    SUM(total_amount) OVER (PARTITION BY product_id
                            ORDER BY order_ts
                            ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
    AVG(total_amount) OVER (PARTITION BY product_id
                            ORDER BY order_ts
                            ROWS BETWEEN 6 PRECEDING AND CURRENT ROW) AS moving_avg_7
FROM fact_orders;
```

### Semi-Structured Data: SUPER and PartiQL

The **`SUPER`** data type stores schemaless JSON-like documents, queried with
**PartiQL** (path and array navigation). This lets you ingest nested data
without a fixed schema.

```sql
CREATE TABLE raw_events (id BIGINT, doc SUPER);

-- Insert JSON via parsing
INSERT INTO raw_events
SELECT 1, JSON_PARSE('{"user":{"id":42},"items":[{"sku":"A"},{"sku":"B"}]}');

-- Navigate with PartiQL
SELECT e.doc.user.id::INT AS user_id,
       item.sku::VARCHAR  AS sku
FROM raw_events e, e.doc.items AS item;
```

JSON helper functions remain available too:

```sql
SELECT JSON_EXTRACT_PATH_TEXT(payload, 'user', 'id') AS user_id
FROM logs;
```

### Date, String, and Math Functions

```sql
SELECT
    DATEADD(day, -7, CURRENT_DATE)            AS week_ago,
    DATEDIFF(day, '2026-01-01', CURRENT_DATE) AS days_into_year,
    DATE_TRUNC('hour', event_ts)              AS hour_bucket,
    EXTRACT(dow FROM event_ts)                AS day_of_week,
    LISTAGG(DISTINCT status, ',')             AS statuses,
    LOWER(TRIM(email))                        AS norm_email,
    NVL(discount, 0)                          AS discount
FROM events
GROUP BY DATE_TRUNC('hour', event_ts), event_ts, status, email, discount;
```

### Materialized Views

**Materialized views (MVs)** precompute and store query results for fast reuse,
with **automatic** or manual refresh and **automatic query rewrite** (queries
can transparently use a matching MV).

```sql
CREATE MATERIALIZED VIEW mv_daily_sales
AUTO REFRESH YES AS
SELECT date_key, product_id, SUM(amount) AS revenue, COUNT(*) AS n
FROM fact_orders
GROUP BY date_key, product_id;

-- Manual refresh when not auto
REFRESH MATERIALIZED VIEW mv_daily_sales;
```

### Temporary Tables and Staging

```sql
CREATE TEMP TABLE recent_orders AS
SELECT * FROM fact_orders WHERE order_ts >= DATEADD(day, -1, CURRENT_DATE);
```

Temp tables exist for the session and are great for breaking complex pipelines
into validated steps.

### Stored Procedures and User-Defined Functions

```sql
-- PL/pgSQL stored procedure
CREATE OR REPLACE PROCEDURE refresh_marts()
AS $$
BEGIN
    REFRESH MATERIALIZED VIEW mv_daily_sales;
    ANALYZE fact_orders;
END;
$$ LANGUAGE plpgsql;

CALL refresh_marts();

-- Scalar SQL UDF
CREATE OR REPLACE FUNCTION f_margin(rev DECIMAL, cost DECIMAL)
RETURNS DECIMAL IMMUTABLE AS $$
    SELECT (rev - cost) / NULLIF(rev, 0)
$$ LANGUAGE sql;

-- Python UDFs and Lambda UDFs are also supported for custom logic.
```

### Reading Query Plans with EXPLAIN

```sql
EXPLAIN
SELECT c.segment, SUM(o.total_amount)
FROM fact_orders o JOIN dim_customer c USING (customer_id)
GROUP BY c.segment;
```

Watch for cost signals in the plan:

- **`DS_DIST_NONE`** — best; data is colocated (no redistribution).
- **`DS_DIST_INNER` / `DS_DIST_BOTH`** — rows are redistributed across nodes.
- **`DS_BCAST_INNER`** — a table is broadcast to all nodes (fine if small,
  costly if large).
- **`DS_DIST_ALL_NONE`** — joining against an `ALL`-distributed table; ideal.

Redistribution and broadcast steps indicate that distribution keys could be
improved (see chapter 4).

### Result Caching

Identical queries against unchanged data can return from the **result cache**
on the leader node in milliseconds, with no compute cost. This is automatic;
caching is bypassed when underlying data changes.

### Cross-Database and Data Sharing Queries

```sql
-- Query another database in the same warehouse (three-part naming)
SELECT * FROM other_db.public.dim_product;

-- Data sharing: consume an object shared from a producer warehouse
CREATE DATABASE sales_share FROM DATASHARE sales_ds
  OF NAMESPACE '<producer-namespace-guid>';
```

### Key Takeaways

- Redshift SQL is **PostgreSQL-derived** with analytics extensions; use
  `IDENTITY`, not `SERIAL`.
- Master **CTEs and window functions** — they express most analytical logic
  (running totals, rankings, moving averages).
- Use **`SUPER` + PartiQL** for schemaless/nested JSON without rigid schemas.
- **Materialized views** (with auto refresh and automatic query rewrite) and
  the **result cache** accelerate repeated workloads.
- Read **`EXPLAIN`** plans and minimize `DS_DIST_*`/`DS_BCAST_*` steps; aim for
  `DS_DIST_NONE`/`DS_DIST_ALL_NONE` colocation.
