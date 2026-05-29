# Snowflake
## 6. Querying & SQL (Time Travel, Cloning)

Snowflake speaks rich **ANSI SQL** with powerful extensions. This chapter covers the SQL surface you'll use daily—joins, CTEs, window functions, semi-structured access—then the two features that make Snowflake distinctive: **Time Travel** and **zero-copy cloning**.

### Core SQL

```sql
-- Common Table Expressions (CTEs) and window functions
WITH ranked AS (
    SELECT
        customer_id,
        order_id,
        amount,
        ROW_NUMBER() OVER (
            PARTITION BY customer_id ORDER BY amount DESC
        ) AS rn,
        SUM(amount) OVER (PARTITION BY customer_id) AS customer_total
    FROM orders
)
SELECT * FROM ranked WHERE rn <= 3;          -- top 3 orders per customer
```

```sql
-- QUALIFY filters on window function results (a Snowflake convenience)
SELECT customer_id, order_id, amount
FROM orders
QUALIFY ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_ts DESC) = 1;
```

Snowflake supports all standard join types plus `LATERAL`, `ASOF JOIN` (for time-series alignment), set operators (`UNION`, `INTERSECT`, `MINUS`), `PIVOT`/`UNPIVOT`, `GROUP BY ALL`, `GROUP BY CUBE/ROLLUP/GROUPING SETS`, and `MATCH_RECOGNIZE` for pattern matching over rows.

```sql
-- PIVOT
SELECT * FROM monthly_sales
PIVOT(SUM(revenue) FOR month IN ('Jan','Feb','Mar')) AS p;

-- ASOF JOIN: match each trade to the most recent quote at/before its time
SELECT t.symbol, t.trade_ts, q.price
FROM trades t
ASOF JOIN quotes q
  MATCH_CONDITION (t.trade_ts >= q.quote_ts)
  ON t.symbol = q.symbol;
```

### Semi-structured querying

```sql
SELECT
    payload:user.id::INT AS user_id,
    f.value::STRING       AS tag
FROM events,
     LATERAL FLATTEN(input => payload:user.tags) f
WHERE payload:event::STRING = 'click';
```

### MERGE (upserts) and multi-table operations

```sql
MERGE INTO dim_customer t
USING staging_customers s
   ON t.customer_id = s.customer_id
WHEN MATCHED AND s.is_deleted THEN DELETE
WHEN MATCHED THEN UPDATE SET t.name = s.name, t.email = s.email
WHEN NOT MATCHED THEN INSERT (customer_id, name, email)
                     VALUES (s.customer_id, s.name, s.email);
```

### DML, transactions, and result reuse

Snowflake is fully **ACID**. Multi-statement transactions use `BEGIN`/`COMMIT`/`ROLLBACK`.

```sql
BEGIN;
  UPDATE accounts SET balance = balance - 100 WHERE id = 1;
  UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;
```

Identical queries return instantly from the **result cache** (24h) if underlying data is unchanged—no warehouse needed.

### Time Travel

**Time Travel** lets you query, restore, or clone data **as it existed at a point in the past**, within the table's `DATA_RETENTION_TIME_IN_DAYS` window (1 day default on Standard; up to **90 days** on Enterprise+). It works because micro-partitions are immutable—old versions are retained for the retention period.

```sql
-- Query data as of a timestamp, an offset, or before a specific statement
SELECT * FROM orders AT(TIMESTAMP => '2026-05-20 09:00:00'::TIMESTAMP);
SELECT * FROM orders AT(OFFSET => -60*15);          -- 15 minutes ago
SELECT * FROM orders BEFORE(STATEMENT => '01a2b3c4-...');  -- before that query ID

-- Recover from a bad DELETE/UPDATE by reinserting prior rows
INSERT INTO orders
SELECT * FROM orders BEFORE(STATEMENT => '01a2b3c4-...')
WHERE order_id NOT IN (SELECT order_id FROM orders);

-- UNDROP recovers a dropped object within the retention window
UNDROP TABLE orders;
UNDROP SCHEMA staging;
UNDROP DATABASE analytics;
```

After the Time Travel window expires, permanent objects enter a **7-day Fail-safe** period (Snowflake-managed, recoverable only via Snowflake support). Transient/temporary objects have **no Fail-safe**.

### Zero-copy cloning

**Cloning** creates an independent copy of a database, schema, or table **instantly and with no additional storage at clone time**. The clone shares the source's existing micro-partitions; storage cost grows only as the clone or source **diverges** (copy-on-write).

```sql
-- Clone a whole database for a dev/test sandbox in seconds
CREATE DATABASE analytics_dev CLONE analytics;

-- Clone a single table
CREATE TABLE orders_backup CLONE orders;

-- Clone AS OF a past point (Time Travel + cloning combined)
CREATE TABLE orders_yesterday
  CLONE orders AT(TIMESTAMP => DATEADD(day, -1, CURRENT_TIMESTAMP()));
```

Clones are first-class objects: you can modify them freely without touching the source. This makes **instant, cheap dev/test environments** and **point-in-time snapshots** trivial.

### Query analysis and profiling

```sql
-- The query history view (last 7 days, account-wide)
SELECT query_id, query_text, total_elapsed_time/1000 AS secs,
       bytes_scanned, partitions_scanned, partitions_total
FROM SNOWFLAKE.ACCOUNT_USAGE.QUERY_HISTORY
WHERE start_time >= DATEADD(hour, -1, CURRENT_TIMESTAMP())
ORDER BY total_elapsed_time DESC
LIMIT 20;

-- Estimate row count cheaply from metadata
SELECT COUNT(*) FROM orders;   -- often answered from metadata, no scan
```

In **Snowsight**, the **Query Profile** visualizes operators, time spent, and—critically—**partitions scanned vs. total** (your pruning effectiveness) and any **spilling to disk** (a sign the warehouse is too small).

### Useful built-in functions

```sql
SELECT
    DATE_TRUNC('month', order_ts)            AS order_month,
    DATEDIFF('day', order_ts, CURRENT_DATE)  AS days_ago,
    IFF(amount > 1000, 'high', 'normal')     AS tier,
    COALESCE(channel, 'unknown')             AS channel,
    LISTAGG(DISTINCT product, ', ')          AS products
FROM orders
GROUP BY 1, 2, 3, 4;
```

### Key Takeaways

- Snowflake SQL is **ANSI plus extensions**: `QUALIFY`, `MATCH_RECOGNIZE`, `ASOF JOIN`, `PIVOT`, `FLATTEN`, `GROUP BY ALL`, and `MERGE` for upserts.
- The **result cache** returns identical queries for 24h with no compute.
- **Time Travel** queries/restores past data within the retention window (up to 90 days, Enterprise+); `UNDROP` recovers dropped objects; **Fail-safe** adds a 7-day Snowflake-managed safety net for permanent objects.
- **Zero-copy cloning** instantly creates independent copies via copy-on-write—ideal for dev/test sandboxes and snapshots; combine with Time Travel via `AT/BEFORE`.
- Use **Query History** and the **Query Profile** (partitions scanned vs. total, spilling) to diagnose performance.
