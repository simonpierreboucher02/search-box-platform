# PostgreSQL
## PostgreSQL for Analytics

While PostgreSQL is primarily known as a transactional database (OLTP), it includes a comprehensive suite of analytical features (OLAP) that make it highly effective for complex data analysis, reporting, and business intelligence workloads [1] [2].

### Window Functions

**Window Functions** perform calculations across a set of table rows that are related to the current row, without collapsing those rows into a single output row (unlike a standard `GROUP BY` aggregation) [3].

```sql
-- Calculate a running total of sales and rank customers within each region
SELECT id, 
       region_id, 
       amount,
       sum(amount) OVER (PARTITION BY region_id ORDER BY sold_at) AS running_total,
       rank() OVER (PARTITION BY region_id ORDER BY amount DESC) AS sales_rank
FROM sales;
```

#### Key Window Functions:
* **`row_number()`:** Assigns a unique, sequential integer to each row within a partition.
* **`rank()` / `dense_rank()`:** Assigns rank values to rows, handling duplicate values gracefully.
* **`lead()` / `lag()`:** Accesses data from subsequent or preceding rows within the partition without performing a self-join, ideal for calculating period-over-period growth rates.

### Common Table Expressions (CTEs)

**Common Table Expressions (CTEs)**, defined using the `WITH` clause, act as temporary, query-scoped virtual tables that simplify complex nested queries [1] [2].

```sql
-- Find customers whose total spending exceeds the average customer spending
WITH customer_spending AS (
    SELECT customer_id, sum(amount) AS total_spent
    FROM orders
    GROUP BY customer_id
),
average_spending AS (
    SELECT avg(total_spent) AS avg_spent
    FROM customer_spending
)
SELECT customer_id, total_spent
FROM customer_spending, average_spending
WHERE total_spent > avg_spent;
```

#### Recursive CTEs
PostgreSQL supports recursive CTEs, allowing queries to traverse hierarchical structures like organizational charts, bill-of-materials, or network graphs:
```sql
WITH RECURSIVE org_chart AS (
    -- Anchor member
    SELECT id, name, manager_id, 1 AS level
    FROM employees
    WHERE manager_id IS NULL
    UNION ALL
    -- Recursive member
    SELECT e.id, e.name, e.manager_id, o.level + 1
    FROM employees e
    JOIN org_chart o ON e.manager_id = o.id
)
SELECT * FROM org_chart;
```

### Lateral Joins

A **LATERAL Join** (or subquery) acts like a SQL `foreach` loop [4]. It allows a subquery on the right-hand side of a join to reference columns from tables on the left-hand side, enabling highly complex calculations per row [4].

```sql
-- For each customer, find their 3 most recent high-value orders
SELECT c.name, o.id, o.amount, o.order_date
FROM customers c
CROSS JOIN LATERAL (
    SELECT id, amount, order_date
    FROM orders
    WHERE customer_id = c.id AND amount > 500
    ORDER BY order_date DESC
    LIMIT 3
) o;
```
Without the `LATERAL` keyword, the subquery on the right would be executed independently and could not reference the left-hand `c.id` column [4].

---

### References

* [1] [Postgres Subquery Powertools: CTEs, Window Functions, and Lateral Joins - Crunchy Data](https://www.crunchydata.com/blog/postgres-subquery-powertools-subqueries-ctes-materialized-views-window-functions-and-lateral)
* [2] [CTEs, Materialized Views, Window Functions, LATERAL Join - Hacker News](https://news.ycombinator.com/item?id=37213269)
* [3] [PostgreSQL: Documentation: Window Functions](https://www.postgresql.org/docs/current/tutorial-window.html)
* [4] [Lateral Joins Instead of Window Functions - German Velasco](https://www.germanvelasco.com/blog/lateral-joins-instead-of-window-functions)
