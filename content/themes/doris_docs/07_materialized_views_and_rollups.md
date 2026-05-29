# Apache Doris
## 7. Materialized Views and Rollups

Apache Doris accelerates queries by pre-computing results. It offers three
related mechanisms: **Rollups** (alternate pre-aggregated indexes of a base
table), **synchronous materialized views**, and **asynchronous materialized
views**. The optimizer can **transparently rewrite** eligible queries to use them
without changing application SQL.

### The Three Acceleration Tools

| Tool | Scope | Refresh | Transparent rewrite | Best for |
|------|-------|---------|---------------------|----------|
| **Rollup** | Single base table | Synchronous with base loads | Yes | Alternate sort orders / partial aggregates |
| **Sync materialized view** | Single base table | Synchronous (same txn) | Yes | Always-consistent single-table pre-agg |
| **Async materialized view** | Multi-table (joins, group by) | Scheduled / on-demand | Yes (Nereids, SPJG) | Complex joins + aggregation, lakehouse |

### Rollups

A **Rollup** is an additional materialized index on a base table with a different
**column order** (a new prefix index) and/or a **subset of aggregated columns**.
It is automatically maintained whenever the base table is loaded, and the
optimizer chooses it when a query matches.

```sql
-- Add a rollup that pre-aggregates by store and date
ALTER TABLE daily_sales
ADD ROLLUP rollup_store_date (store_id, sale_date, total_amount, order_count);

-- See base index + rollups
DESC daily_sales ALL;
```

A query grouping by `store_id, sale_date` can now be served from
`rollup_store_date` instead of scanning the full base table. Rollups are most
powerful on **Aggregate Key** tables, where they store a coarser aggregation.

### Synchronous Materialized Views

A **synchronous MV** is defined with `CREATE MATERIALIZED VIEW` on a **single base
table**. It is refreshed **within the same transaction** as base-table loads, so
it is always consistent. Like rollups, it is selected automatically by the
optimizer.

```sql
CREATE MATERIALIZED VIEW mv_daily_revenue AS
SELECT
    sale_date,
    store_id,
    SUM(total_amount) AS revenue,
    COUNT(*)          AS rows_cnt
FROM daily_sales
GROUP BY sale_date, store_id;
```

Now this user query is rewritten to read the MV automatically:

```sql
SELECT store_id, SUM(total_amount)
FROM daily_sales
WHERE sale_date = '2026-05-29'
GROUP BY store_id;   -- planner uses mv_daily_revenue
```

Synchronous MVs support single-table aggregations and expressions but **not joins**.

### Asynchronous Materialized Views

**Async materialized views** are the most powerful form (mature in **Doris 2.1+
and enhanced in 3.x**). They can span **multiple tables with joins and
group-by**, are refreshed on a **schedule or on demand**, and can even sit over
**external lakehouse tables**.

```sql
CREATE MATERIALIZED VIEW mv_user_spend
BUILD IMMEDIATE
REFRESH AUTO ON SCHEDULE EVERY 10 MINUTE
DISTRIBUTED BY HASH(user_id) BUCKETS 16
PROPERTIES ("replication_num" = "3")
AS
SELECT
    u.user_id,
    u.username,
    SUM(o.amount) AS total_spend,
    COUNT(o.order_id) AS order_count
FROM orders o
JOIN users u ON o.user_id = u.user_id
GROUP BY u.user_id, u.username;
```

#### Refresh Strategies

- **`REFRESH COMPLETE`** — Rebuilds the entire MV.
- **`REFRESH AUTO`** — Doris chooses incremental (partition-level) refresh when
  the base tables are partitioned and only some partitions changed; falls back to
  complete otherwise.
- **Triggers** — `ON SCHEDULE EVERY <n> <unit>`, `ON COMMIT` (refresh when base
  changes), or `ON MANUAL` (refresh explicitly).

```sql
-- Force a refresh
REFRESH MATERIALIZED VIEW mv_user_spend;

-- Refresh only specific partitions
REFRESH MATERIALIZED VIEW mv_user_spend PARTITIONS (p202605);
```

#### Transparent Rewrite (SPJG)

The **Nereids** optimizer rewrites queries to async MVs using an algorithm based
on the **SPJG (Select–Project–Join–Group-by)** pattern and a cost model. Crucially,
**Doris decouples MV construction from query routing**: you declare *what* to
accelerate, and the optimizer decides *when* to use the MV — even for queries that
don't textually match the MV definition, as long as they are derivable from it
(e.g., further aggregation over the MV's group-by columns).

You can confirm a rewrite occurred via the plan:

```sql
EXPLAIN
SELECT user_id, total_spend FROM (
    SELECT user_id, SUM(amount) AS total_spend FROM orders GROUP BY user_id
) t;   -- plan should reference mv_user_spend
```

Disable/enable rewrite per session for testing:

```sql
SET enable_materialized_view_rewrite = true;
```

### Managing and Inspecting Views

```sql
-- List async MVs and their refresh state
SHOW MATERIALIZED VIEWS;                       -- (for async MVs)
SELECT * FROM mv_infos("database"="demo");     -- table-valued metadata fn

-- Inspect refresh jobs
SHOW MTMV;            -- multi-table MV jobs

-- Drop
DROP MATERIALIZED VIEW mv_user_spend;
ALTER TABLE daily_sales DROP ROLLUP rollup_store_date;
```

### Materialized Views vs. Rollups — When to Use Which

```text
Single table, different sort/prefix or partial agg  --> Rollup
Single table, always-consistent pre-aggregation      --> Sync MV
Multi-table joins + aggregation, scheduled refresh    --> Async MV
Accelerate queries over Hive/Iceberg lake tables      --> Async MV
```

- Use **Rollups/Sync MVs** when you need **strong consistency** with every load
  and only single-table acceleration.
- Use **Async MVs** for **complex, multi-table** acceleration where slight
  staleness (bounded by the refresh interval) is acceptable — they replace the
  classic "wide table" pattern with optimizer-managed acceleration.

### Best Practices

- Keep the **number of rollups/MVs modest** — each one adds write amplification
  and storage.
- Build MVs around your **highest-cost, most-frequent** query shapes; verify with
  `EXPLAIN` that rewrites actually fire.
- For async MVs, **partition the MV to align with base-table partitions** so
  incremental (partition-level) refresh works.
- Schedule refresh to balance **freshness vs. resource cost**.

### Key Takeaways

- Doris offers **Rollups**, **synchronous MVs** (single-table, always consistent),
  and **asynchronous MVs** (multi-table joins/agg, scheduled refresh).
- All three are **transparently used by the Nereids optimizer**; async MV rewrite
  is **SPJG-based** and decouples *what to accelerate* from *when to use it*.
- **Async MVs** support **incremental partition-level refresh** and can accelerate
  **lakehouse** queries, replacing manual wide-table builds.
- Choose by scope/consistency: **Rollup/Sync MV for single-table strong
  consistency**, **Async MV for complex multi-table acceleration**.
- Keep MV count modest, align MV partitions with base tables, and confirm
  rewrites with **`EXPLAIN`**.
