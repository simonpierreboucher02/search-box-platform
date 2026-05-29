# PostgreSQL
## Views and Materialized Views

Views and Materialized Views are powerful abstraction layers that simplify application queries, enforce security boundaries, and cache complex calculations [1]. While they share similar query syntax, their underlying storage mechanics and performance characteristics are fundamentally different [1].

### Standard Views

A standard **View** is a virtual table defined by a query. It does not store any physical data on disk.

When a query references a standard view, the **Query Rewriter** intercepts the query, looks up the view's definition in the `pg_rewrite` system catalog, and expands the view reference into the underlying query [2]. This combined query is then passed to the planner and executed as a single, unified execution plan [2].

```sql
-- Create a standard view
CREATE VIEW active_customers AS
    SELECT id, name, email
    FROM customers
    WHERE status = 'ACTIVE';

-- Querying the view is rewritten under the hood
SELECT * FROM active_customers WHERE email LIKE '%@gmail.com';
-- Rewritten to: SELECT id, name, email FROM customers WHERE status = 'ACTIVE' AND email LIKE '%@gmail.com';
```

#### Updatable Views
PostgreSQL supports automatically updatable views. If a view is defined over a single table and does not contain aggregations, window functions, `DISTINCT`, `GROUP BY`, or set operations, the database allows `INSERT`, `UPDATE`, and `DELETE` operations directly on the view, routing the changes to the underlying table.

### Materialized Views

Unlike standard views, a **Materialized View** physically stores the result of its defining query on disk as a heap file, complete with its own `relfilenode` [1]. This acts as a static cache of the query results.

```sql
-- Create a materialized view
CREATE MATERIALIZED VIEW monthly_sales_summary AS
    SELECT date_trunc('month', order_date) AS month, sum(total_amount) AS revenue
    FROM orders
    GROUP BY 1;

-- Create an index on the materialized view to speed up lookups
CREATE UNIQUE INDEX idx_monthly_sales_month ON monthly_sales_summary (month);
```

#### Performance Characteristics
Materialized views are ideal for heavy, analytical queries that take a long time to compute (e.g., aggregations over millions of rows). Because the data is pre-computed and stored physically, querying a materialized view is as fast as querying a regular table, and it can be indexed like any other table [1].

### Refreshing Materialized Views

Because materialized views store physical data, they do not automatically reflect updates made to the underlying tables. The data must be refreshed manually or via scheduled tasks using the `REFRESH MATERIALIZED VIEW` command [3].

```sql
-- Standard refresh (blocks concurrent reads)
REFRESH MATERIALIZED VIEW monthly_sales_summary;
```
During a standard refresh, PostgreSQL takes an `ACCESS EXCLUSIVE` lock on the materialized view, completely blocking all concurrent `SELECT` queries until the refresh is complete [1] [3].

#### Concurrent Refresh
To prevent blocking read access during long-running refreshes, PostgreSQL supports the `CONCURRENTLY` option [1] [3]:
```sql
-- Concurrent refresh (does not block reads)
REFRESH MATERIALIZED VIEW CONCURRENTLY monthly_sales_summary;
```
* **Prerequisite:** To use `CONCURRENTLY`, the materialized view **must have at least one unique index** [3].
* **How it Works:** Under the hood, PostgreSQL executes the defining query, writes the results to a temporary table, performs a diff (outer join) between the existing materialized view and the temporary table, and applies the required `INSERT`, `UPDATE`, and `DELETE` statements atomically [1] [4]. This keeps the materialized view accessible for reads throughout the refresh process, at the cost of slightly higher temporary storage and CPU overhead [1] [4].

---

### References

* [1] [PostgreSQL Materialized Views - Neon](https://neon.com/postgresql/views/materialized-views)
* [2] [PostgreSQL Architecture - Bright DBA](https://www.br8dba.com/postgresql-architecture/)
* [3] [PostgreSQL: Documentation: REFRESH MATERIALIZED VIEW](https://www.postgresql.org/docs/current/sql-refreshmaterializedview.html)
* [4] [When to use materialized view refresh CONCURRENTLY? - Reddit](https://www.reddit.com/r/PostgreSQL/comments/ple3n6/when_to_use_materialized_view_refresh_concurrently/)
