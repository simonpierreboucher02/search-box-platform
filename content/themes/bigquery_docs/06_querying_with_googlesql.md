# Google BigQuery
## 6. Querying with GoogleSQL

### GoogleSQL: The Modern Dialect

**GoogleSQL** (formerly "Standard SQL") is BigQuery's ANSI-compliant SQL dialect. It is the default and recommended choice — always avoid the deprecated **Legacy SQL**. In the `bq` CLI, ensure `--use_legacy_sql=false`; in the Console, GoogleSQL is the default.

Table references use **backticks** with the form `` `project.dataset.table` ``.

### The Core SELECT

```sql
SELECT
  customer,
  COUNT(*)        AS order_count,
  SUM(amount)     AS revenue,
  AVG(amount)     AS avg_order
FROM `my-analytics-prod.sales.orders`
WHERE order_date >= '2026-01-01'
GROUP BY customer
HAVING revenue > 1000
ORDER BY revenue DESC
LIMIT 100;
```

> **Cost note:** Because on-demand billing is by **bytes scanned**, never use `SELECT *` on wide tables — name only the columns you need. `LIMIT` does **not** reduce bytes scanned (the scan happens before the limit), but selecting fewer columns does.

### Joins

GoogleSQL supports `INNER`, `LEFT`, `RIGHT`, `FULL OUTER`, and `CROSS` joins:

```sql
SELECT
  o.order_id,
  c.name,
  o.amount
FROM `my-analytics-prod.sales.orders` AS o
JOIN `my-analytics-prod.sales.customers` AS c
  ON o.customer_id = c.id;
```

Note: a `CROSS JOIN` with `UNNEST` is the idiom for flattening arrays (see below).

### Working with Arrays and Structs

BigQuery's nested/repeated data is queried with `UNNEST`, dot notation, and array functions.

```sql
-- Flatten an array of line items, one row per item
SELECT
  o.order_id,
  item.sku,
  item.quantity
FROM `my-analytics-prod.sales.orders_nested` AS o,
     UNNEST(o.line_items) AS item
WHERE item.quantity > 1;
```

Build arrays with `ARRAY_AGG`, query within them with `ARRAY` subqueries:

```sql
SELECT
  customer_id,
  ARRAY_AGG(order_id ORDER BY order_date DESC LIMIT 5) AS recent_orders
FROM `my-analytics-prod.sales.orders`
GROUP BY customer_id;
```

Useful array functions: `ARRAY_LENGTH`, `ARRAY_AGG`, `ARRAY_CONCAT`, `ARRAY_TO_STRING`, `GENERATE_ARRAY`, and `OFFSET`/`ORDINAL` for indexing.

### Window (Analytic) Functions

Window functions compute across a set of rows related to the current row, without collapsing them:

```sql
SELECT
  customer,
  order_date,
  amount,
  SUM(amount) OVER (
    PARTITION BY customer
    ORDER BY order_date
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS running_total,
  RANK() OVER (PARTITION BY customer ORDER BY amount DESC) AS amount_rank,
  LAG(amount) OVER (PARTITION BY customer ORDER BY order_date) AS prev_amount
FROM `my-analytics-prod.sales.orders`;
```

Common analytic functions: `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `LAG`, `LEAD`, `FIRST_VALUE`, `LAST_VALUE`, `NTILE`, and aggregate functions used with `OVER()`.

### Common Table Expressions (CTEs) and Subqueries

CTEs (`WITH`) make complex queries readable:

```sql
WITH monthly AS (
  SELECT
    DATE_TRUNC(order_date, MONTH) AS month,
    SUM(amount) AS revenue
  FROM `my-analytics-prod.sales.orders`
  GROUP BY month
),
growth AS (
  SELECT
    month,
    revenue,
    LAG(revenue) OVER (ORDER BY month) AS prev_revenue
  FROM monthly
)
SELECT
  month,
  revenue,
  ROUND(SAFE_DIVIDE(revenue - prev_revenue, prev_revenue) * 100, 1) AS mom_growth_pct
FROM growth
ORDER BY month;
```

`SAFE_DIVIDE` returns `NULL` instead of erroring on division by zero — part of a family of `SAFE.` functions for resilient queries.

### Dates, Times & Timestamps

```sql
SELECT
  CURRENT_DATE() AS today,
  DATE_ADD(CURRENT_DATE(), INTERVAL 7 DAY) AS next_week,
  DATE_DIFF('2026-12-31', CURRENT_DATE(), DAY) AS days_left,
  DATE_TRUNC(order_date, MONTH) AS month_start,
  EXTRACT(YEAR FROM order_date) AS yr,
  FORMAT_DATE('%Y-%m', order_date) AS year_month
FROM `my-analytics-prod.sales.orders`;
```

For absolute time use `TIMESTAMP` functions: `TIMESTAMP_ADD`, `TIMESTAMP_DIFF`, `TIMESTAMP_TRUNC`, and `FORMAT_TIMESTAMP`.

### String and JSON Functions

```sql
SELECT
  UPPER(customer)                          AS name_upper,
  REGEXP_EXTRACT(email, r'@(.+)$')         AS domain,
  CONCAT(customer, ' <', email, '>')       AS display,
  -- Parse JSON values natively
  JSON_VALUE(payload, '$.user.id')         AS user_id,
  JSON_QUERY(payload, '$.items')           AS items_json
FROM `my-analytics-prod.sales.customers`;
```

### Conditional Logic

```sql
SELECT
  order_id,
  CASE
    WHEN amount >= 1000 THEN 'high'
    WHEN amount >= 100  THEN 'medium'
    ELSE 'low'
  END AS tier,
  IFNULL(region, 'unknown')        AS region,
  COALESCE(nickname, customer)     AS display_name
FROM `my-analytics-prod.sales.orders`;
```

### Aggregation Extras

GoogleSQL includes powerful aggregate functions:

```sql
SELECT
  COUNT(DISTINCT customer)              AS exact_unique,
  APPROX_COUNT_DISTINCT(customer)       AS fast_approx_unique,  -- cheaper at scale
  APPROX_QUANTILES(amount, 4)           AS quartiles,
  COUNTIF(amount > 500)                 AS big_orders,
  STRING_AGG(DISTINCT region, ', ')     AS regions
FROM `my-analytics-prod.sales.orders`;
```

`APPROX_*` functions trade tiny accuracy loss for major speed/cost savings on huge tables.

### User-Defined Functions (UDFs)

```sql
-- SQL UDF
CREATE TEMP FUNCTION margin(revenue NUMERIC, cost NUMERIC)
RETURNS NUMERIC AS (
  SAFE_DIVIDE(revenue - cost, revenue)
);

-- JavaScript UDF
CREATE TEMP FUNCTION titleCase(s STRING)
RETURNS STRING
LANGUAGE js AS r"""
  return s.replace(/\w\S*/g, t => t.charAt(0).toUpperCase() + t.substr(1).toLowerCase());
""";

SELECT titleCase(customer), margin(amount, amount * 0.6)
FROM `my-analytics-prod.sales.orders`;
```

### Estimating Cost Before Running (Dry Run)

```bash
bq query --use_legacy_sql=false --dry_run \
  'SELECT customer, SUM(amount) FROM `my-analytics-prod.sales.orders` GROUP BY customer'
# Output: "Query successfully validated. ... will process N bytes ..."
```

A **dry run** validates the query and reports bytes to be scanned **without executing it or incurring cost** — essential for cost-aware development.

### Key Takeaways

- Use **GoogleSQL** (never Legacy SQL); reference tables with **backticks** as `` `project.dataset.table` ``.
- **Select only needed columns** — `LIMIT` does not cut bytes scanned, but fewer columns do.
- Master **`UNNEST`**, **window functions**, and **CTEs** — they are central to BigQuery analytics.
- Use **`SAFE.` functions** and `COALESCE`/`IFNULL` for resilient queries, and **`APPROX_*`** for cheap aggregates at scale.
- Native **JSON** and **string/date** functions cover most semi-structured needs without external processing.
- Run a **`--dry_run`** to estimate bytes (and cost) before executing.
