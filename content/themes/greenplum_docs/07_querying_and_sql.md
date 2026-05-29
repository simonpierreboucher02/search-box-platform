# Greenplum
## 7. Querying and SQL: PostgreSQL Compatibility

Greenplum's SQL surface is **PostgreSQL's** — Greenplum 7 is built on the **PostgreSQL 12** kernel, so most SQL, data types, functions, and procedural languages behave exactly as in Postgres. This chapter covers what carries over from PostgreSQL, the analytical features you will use daily, and the few MPP-specific behaviors and limitations to keep in mind.

### PostgreSQL Compatibility

Because Greenplum embeds the Postgres kernel, you get:

- Full **ANSI SQL** with rich data types: `numeric`, `text`, `jsonb`, `uuid`, arrays, `tsvector`, ranges, `timestamptz`.
- **Window functions**, **CTEs** (including recursive), **grouping sets / ROLLUP / CUBE**, **LATERAL** joins.
- Procedural languages: **PL/pgSQL**, **PL/Python**, **PL/R**, **PL/Perl**.
- Extensions such as **PostGIS** (geospatial) and **MADlib** (in-database ML).
- The standard client protocol — `psql`, JDBC, ODBC, psycopg2, ORMs.

```sql
SELECT version();   -- shows the Greenplum version and the PostgreSQL base
```

### Everyday Analytical SQL

```sql
-- Aggregation with HAVING
SELECT customer_id, count(*) AS orders, sum(amount) AS revenue
FROM sales
GROUP BY customer_id
HAVING sum(amount) > 10000
ORDER BY revenue DESC;

-- Window functions: running total and rank per region
SELECT region, sale_date, amount,
       sum(amount) OVER (PARTITION BY region ORDER BY sale_date) AS running_total,
       rank()      OVER (PARTITION BY region ORDER BY amount DESC) AS amount_rank
FROM sales s JOIN customers c USING (customer_id);

-- Grouping sets / ROLLUP / CUBE for multi-level subtotals
SELECT region, extract(month FROM sale_date) AS mon, sum(amount)
FROM sales s JOIN customers c USING (customer_id)
GROUP BY ROLLUP (region, mon);
```

### Common Table Expressions and Recursion

```sql
WITH monthly AS (
    SELECT date_trunc('month', sale_date) AS m, sum(amount) AS total
    FROM sales GROUP BY 1
)
SELECT m, total,
       total - lag(total) OVER (ORDER BY m) AS mom_change
FROM monthly ORDER BY m;

-- Recursive CTE (org hierarchy)
WITH RECURSIVE chain AS (
    SELECT id, manager_id, 1 AS lvl FROM emp WHERE manager_id IS NULL
    UNION ALL
    SELECT e.id, e.manager_id, c.lvl + 1
    FROM emp e JOIN chain c ON e.manager_id = c.id
)
SELECT * FROM chain;
```

### Joins and Distribution Awareness

Functionally joins behave as in PostgreSQL, but **performance** depends on distribution. A join on the distribution key of both tables is **co-located** (no data motion); otherwise the planner inserts a **Redistribute** or **Broadcast** motion.

```sql
-- Co-located if both distributed on customer_id (fast)
SELECT c.region, sum(s.amount)
FROM sales s JOIN customers c ON s.customer_id = c.customer_id
GROUP BY c.region;
```

### Reading EXPLAIN Plans

`EXPLAIN` shows the distributed plan; `EXPLAIN ANALYZE` runs it and reports per-segment timing, including any **skew** between segments.

```sql
EXPLAIN (ANALYZE, VERBOSE)
SELECT c.region, sum(s.amount)
FROM sales s JOIN customers c ON s.customer_id = c.customer_id
GROUP BY c.region;
```

Things to look for:

| Plan element | Meaning |
|--------------|---------|
| **Gather Motion** | Results collected to the coordinator (always near the top) |
| **Redistribute Motion** | Rows re-hashed across segments for a join/aggregate |
| **Broadcast Motion** | A (small) table sent to every segment |
| **Seq Scan on partition** | Partition pruning worked if only relevant partitions appear |
| **Memory/Workfile spill** | Operator exceeded memory and spilled to disk |

### Functions, Languages, and UDFs

```sql
-- PL/pgSQL function
CREATE OR REPLACE FUNCTION revenue_band(amt numeric) RETURNS text AS $$
BEGIN
  RETURN CASE WHEN amt > 10000 THEN 'high'
              WHEN amt > 1000  THEN 'mid' ELSE 'low' END;
END; $$ LANGUAGE plpgsql IMMUTABLE;

-- PL/Python runs in parallel ON EACH SEGMENT for distributed tables
CREATE OR REPLACE FUNCTION zscore(x numeric, mu numeric, sigma numeric)
RETURNS numeric AS $$
  return (x - mu) / sigma if sigma else None
$$ LANGUAGE plpython3u;
```

### Views and Materialized Views

```sql
CREATE VIEW v_revenue AS
SELECT customer_id, sum(amount) AS revenue FROM sales GROUP BY customer_id;

-- Materialized views are supported; GPORCA supports REFRESH in Greenplum 7
CREATE MATERIALIZED VIEW mv_daily AS
SELECT sale_date, sum(amount) AS total FROM sales GROUP BY sale_date
DISTRIBUTED BY (sale_date);

REFRESH MATERIALIZED VIEW mv_daily;
```

### MPP-Specific Behaviors and Limitations

- **Sequences / SERIAL:** generated centrally by the coordinator; high-rate inserts can serialize. Use `bigint` keys and consider client-side ID generation for very heavy loads.
- **Unique/primary key constraints:** the constrained columns must **include the distribution key** (uniqueness is enforced per segment).
- **Cursors and triggers:** supported but with MPP restrictions; row-level triggers on distributed tables have limitations.
- **Cross-segment correlated subqueries:** GPORCA handles many efficiently; some may fall back to the Postgres planner.
- **`gp_segment_id`** is a hidden system column exposing which segment a row lives on — useful for skew analysis.

```sql
-- A unique key must contain the distribution key
CREATE TABLE orders (
    order_id bigint, customer_id int, ts timestamptz,
    PRIMARY KEY (order_id, customer_id)        -- includes distribution key
) DISTRIBUTED BY (customer_id);
```

### Transactions and Concurrency

Greenplum supports standard SQL transactions with **MVCC** snapshot isolation across the distributed cluster, coordinated by the coordinator's distributed transaction manager.

```sql
BEGIN;
UPDATE dim_product SET price = price * 1.05 WHERE category = 'A';
INSERT INTO audit_log VALUES (now(), 'price bump A');
COMMIT;
```

OLAP concurrency is typically modest (tens of heavy queries) rather than thousands of tiny OLTP transactions; use **resource groups** (see chapter 8) to manage concurrent workloads.

### Choosing the Optimizer Per Query

```sql
SET optimizer = on;     -- GPORCA (default for complex analytics)
SET optimizer = off;    -- Postgres planner (sometimes better for simple/OLTP-ish)
-- Optimizer choice is visible in the EXPLAIN footer.
```

### Key Takeaways

- Greenplum SQL is **PostgreSQL 12 SQL**: window functions, CTEs, ROLLUP/CUBE, JSONB, PL/pgSQL, PL/Python, PostGIS, and standard clients all work.
- Join **performance** is distribution-dependent: co-located joins avoid **Motion**; mismatched keys trigger Redistribute/Broadcast.
- Use **`EXPLAIN ANALYZE`** to spot motions, partition pruning, per-segment skew, and memory spills.
- Key MPP rules: **unique/primary keys must include the distribution key**, sequences are centralized, and `gp_segment_id` exposes row placement.
- **Materialized views** are supported (GPORCA supports `REFRESH` in GP7); switch optimizers per query with `SET optimizer`.
