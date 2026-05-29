# Apache Doris
## 6. Querying and SQL (MySQL Protocol)

Apache Doris speaks the **MySQL wire protocol** and supports a broad subset of
**ANSI SQL**, including complex joins, window functions, CTEs, set operations, and
rich analytical functions. Any MySQL client, JDBC/ODBC driver, or BI tool can
connect without a special driver.

### Connecting

```bash
# Standard MySQL CLI
mysql -h fe_host -P 9030 -u root -p

# Useful session settings
SET GLOBAL time_zone = '+00:00';
```

JDBC URL example (Java/BI tools):

```text
jdbc:mysql://fe_host:9030/demo?useUnicode=true&characterEncoding=utf-8
```

Because the query port is MySQL-compatible, tools like **Tableau, Superset,
Power BI, Metabase, DBeaver, and Grafana** connect using their built-in MySQL
connectors.

### Databases, Catalogs, and Tables

Doris organizes objects as **Catalog → Database → Table**. The built-in
`internal` catalog holds Doris-native tables; **external catalogs** federate over
Hive, Iceberg, Hudi, JDBC sources, and more.

```sql
SHOW CATALOGS;
SHOW DATABASES;
USE demo;
SHOW TABLES;
DESC orders;            -- or: SHOW CREATE TABLE orders;
```

### Core SELECT Features

```sql
-- Filtering, grouping, ordering, limiting
SELECT event_type, COUNT(*) AS cnt, AVG(bytes_sent) AS avg_bytes
FROM web_events
WHERE event_time >= '2026-05-01'
GROUP BY event_type
HAVING cnt > 100
ORDER BY cnt DESC
LIMIT 20;
```

#### Joins

Doris supports `INNER`, `LEFT/RIGHT/FULL OUTER`, `CROSS`, and `LEFT/RIGHT SEMI`
and `ANTI` joins. The optimizer picks **broadcast** vs. **shuffle (partitioned)**
join strategies and applies **runtime filters** to prune the probe side.

```sql
SELECT u.username, SUM(o.amount) AS spend
FROM orders o
JOIN users u ON o.user_id = u.user_id
WHERE o.order_date >= '2026-05-01'
GROUP BY u.username
ORDER BY spend DESC
LIMIT 10;
```

You can hint the join distribution when needed:

```sql
SELECT /*+ broadcast */ * FROM big_fact f JOIN small_dim d ON f.k = d.k;
```

#### Window Functions

```sql
SELECT
    user_id,
    order_date,
    amount,
    SUM(amount) OVER (PARTITION BY user_id ORDER BY order_date) AS running_total,
    ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY amount DESC) AS rn
FROM orders;
```

#### Common Table Expressions and Set Operations

```sql
WITH top_users AS (
    SELECT user_id, SUM(amount) AS spend
    FROM orders GROUP BY user_id
    ORDER BY spend DESC LIMIT 100
)
SELECT u.username, t.spend
FROM top_users t JOIN users u ON t.user_id = u.user_id;

-- Set operations
SELECT user_id FROM orders
UNION       -- also INTERSECT, EXCEPT
SELECT user_id FROM web_events;
```

### Analytical Functions and Data Types

Doris ships a large function library:

- **Aggregates**: `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `GROUP_CONCAT`,
  `PERCENTILE`, `STDDEV`, `VARIANCE`.
- **Approximate distinct**: `APPROX_COUNT_DISTINCT(...)`, plus exact-but-fast
  `BITMAP_UNION_COUNT` over `BITMAP` columns and `HLL` for cardinality.
- **Semi-structured**: native `ARRAY`, `MAP`, `STRUCT`, `JSON`, and the
  **`VARIANT`** type with functions like `array_*`, `json_extract`, and dot/`[]`
  access on variants.
- **Date/time, string, math, and conditional** functions mirror common SQL
  dialects.

```sql
-- Exact distinct user count using bitmap
SELECT sale_date, BITMAP_UNION_COUNT(uv) AS daily_uv
FROM daily_sales
GROUP BY sale_date;

-- JSON / VARIANT access
SELECT props['country'] AS country, COUNT(*)
FROM events_variant
GROUP BY props['country'];
```

### Querying External Data (Federation)

Create an external catalog and query lake tables with the same SQL:

```sql
CREATE CATALOG hive_catalog PROPERTIES (
    "type" = "hms",
    "hive.metastore.uris" = "thrift://hms-host:9083"
);

SELECT * FROM hive_catalog.sales_db.transactions LIMIT 100;

-- Join Doris-native and Hive data in one query
SELECT d.username, h.amount
FROM internal.demo.users d
JOIN hive_catalog.sales_db.transactions h ON d.user_id = h.user_id;
```

### Understanding and Profiling Queries

```sql
-- Logical/physical plan
EXPLAIN SELECT ... ;

-- Plan with estimated/observed stats
EXPLAIN VERBOSE SELECT ... ;

-- Capture a detailed runtime profile
SET enable_profile = true;
SELECT ... ;
SHOW QUERY PROFILE "/";        -- inspect operator timings
```

The plan reveals **scan ranges, join order, exchange types, and runtime
filters** — the primary signals when tuning (see chapter 8).

### Session and Resource Controls

```sql
-- Limit per-query memory (bytes)
SET exec_mem_limit = 8589934592;

-- Parallelism per fragment instance
SET parallel_pipeline_task_num = 8;

-- Cancel a running query
SHOW PROCESSLIST;
KILL QUERY <connection_id>;
```

### Prepared Statements and Point Queries

For high-QPS lookups on key columns, Doris supports **prepared statements** and a
short-circuit **point-query** path that bypasses the full MPP planner for simple
key-based reads, enabling thousands of QPS on Unique/Duplicate key tables.

### Key Takeaways

- Doris uses the **MySQL protocol** and **ANSI SQL**, so existing clients, JDBC
  drivers, and BI tools connect with no special driver.
- It supports **rich joins** (broadcast/shuffle with runtime filters), **window
  functions**, **CTEs**, **set operations**, and a broad function library
  including **bitmap/HLL** distinct counts and **VARIANT/JSON** access.
- Objects are **Catalog → Database → Table**; **external catalogs** federate
  Hive/Iceberg/Hudi/JDBC and can be **joined with native tables** in one query.
- Use **`EXPLAIN`** and **query profiles** to inspect plans, and session
  variables (`exec_mem_limit`, parallelism) to control execution.
- **Prepared statements** and the **point-query** path serve high-concurrency
  key lookups efficiently.
