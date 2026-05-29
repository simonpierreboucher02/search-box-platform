# SingleStore
## 6. SQL and Querying (MySQL Compatibility)

SingleStore speaks the **MySQL wire protocol** and supports a large subset of MySQL's SQL dialect, so existing drivers, ORMs, and BI tools work out of the box. It also extends the dialect with distributed-aware constructs, rich analytics, and a procedural language. This chapter covers what's compatible, what's extended, and what differs.

### MySQL Compatibility

Because SingleStore implements the MySQL protocol (default port **3306**), you connect with any MySQL client/driver:

```python
import mysql.connector
conn = mysql.connector.connect(
    host="svc-xxxx.svc.singlestore.com",
    port=3306, user="admin", password="...", database="retail")
```

Compatible surface includes: standard DML (`SELECT/INSERT/UPDATE/DELETE`), most DDL, MySQL functions and operators, `information_schema`, `SHOW` commands, prepared statements, transactions, and the JSON path operators.

### Core Query Examples

```sql
-- Joins, aggregation, window functions
SELECT
    c.country_code,
    COUNT(*)                         AS n_orders,
    SUM(o.amount)                    AS revenue,
    AVG(o.amount)                    AS avg_order,
    RANK() OVER (ORDER BY SUM(o.amount) DESC) AS rev_rank
FROM orders o
JOIN customers c ON o.customer_id = c.customer_id
WHERE o.order_ts >= '2026-01-01'
GROUP BY c.country_code
HAVING revenue > 10000
ORDER BY revenue DESC;
```

```sql
-- Common Table Expressions (CTEs)
WITH monthly AS (
    SELECT DATE_TRUNC('month', order_ts) AS mo, SUM(amount) AS rev
    FROM orders GROUP BY 1
)
SELECT mo, rev, rev - LAG(rev) OVER (ORDER BY mo) AS mom_change
FROM monthly ORDER BY mo;
```

Window functions (`ROW_NUMBER`, `RANK`, `LAG/LEAD`, `SUM() OVER`), CTEs, and rich date/string/math functions are fully supported and execute distributed across leaves.

### JSON Querying

```sql
SELECT
    attrs::$category        AS category,        -- ::$ extracts as string
    attrs::%price           AS price,           -- ::% extracts as double
    JSON_EXTRACT_STRING(attrs, 'brand') AS brand
FROM catalog
WHERE attrs::$category = 'electronics';

-- Index JSON array values for fast lookups (multi-value hash index)
ALTER TABLE catalog ADD INDEX ((attrs::tags)) USING HASH;
SELECT * FROM catalog WHERE JSON_ARRAY_CONTAINS_STRING(attrs::tags, 'sale');
```

### Transactions

```sql
START TRANSACTION;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;
```

Transactions are supported with **read-committed** isolation. For distributed correctness, multi-statement transactions are most efficient when they touch a single partition (e.g., all rows share the shard key). SingleStore does not aim to be a general-purpose multi-shard 2PC OLTP engine — design transactions to be partition-local where possible.

### Distributed-Aware Extensions

```sql
-- See the distributed plan: which ops are local vs reshuffle/broadcast
EXPLAIN SELECT ...;
PROFILE SELECT ...;          -- run + capture actual per-operator stats
SHOW PROFILE;
```

`EXPLAIN`/`PROFILE` reveal **Gather**, **Repartition**, and **Broadcast** operators — the network-heavy steps you want to minimize. `PROFILE` shows actual row counts and time per operator, which is the primary tuning tool.

### Stored Procedures, UDFs, and TVFs

SingleStore has its own procedural extension (MPSQL) supporting stored procedures, scalar **UDFs**, and **table-valued functions**, including the `QUERY(...)` type for passing result sets:

```sql
DELIMITER //
CREATE FUNCTION tax(amount DECIMAL(12,2), rate DECIMAL(5,4))
RETURNS DECIMAL(12,2) AS
BEGIN
    RETURN amount * (1 + rate);
END //
DELIMITER ;

SELECT order_id, tax(amount, 0.0825) AS total FROM orders;
```

### Notable Differences from MySQL

- **Storage engines**: there is no InnoDB/MyISAM; you choose **rowstore** vs **columnstore**.
- **Auto-increment**: distributed; use `AUTO_INCREMENT` (globally monotonic but with gaps) or the **`SEQUENCE`** modifier (9.x) for tighter, gap-reduced sequences.
- **Foreign keys**: not enforced as constraints (declared FKs are not validated); enforce referential integrity in the app or via procedures.
- **Some MySQL-isms** (certain triggers, specific collation/charset behaviors, `ENUM` edge cases) differ — validate when porting.
- Every table generally needs a **shard key** decision; you also choose a **sort key** for columnstore.

### Query Tuning Quick Reference

```sql
-- Force collection of optimizer statistics
ANALYZE TABLE orders;

-- Inspect what the optimizer thinks
EXPLAIN SELECT /*+ ... */ ...;

-- Bottomless / shared plancache reuse across nodes is automatic in 9.x
```

9.x also adds **Automatic Query Reoptimization with Feedback**, using runtime statistics from prior executions to improve subsequent plans.

### Key Takeaways

- SingleStore is **MySQL-protocol compatible** — existing clients, drivers, and BI tools connect on port 3306 with no changes.
- It supports **standard SQL** plus **CTEs, window functions, rich JSON, spatial, and vectors**, all executed distributed.
- Use **`PROFILE`/`EXPLAIN`** to find **Repartition/Broadcast** steps — the key to distributed query tuning.
- Differences from MySQL: no InnoDB (rowstore/columnstore instead), **FKs not enforced**, distributed auto-increment / `SEQUENCE`, and the need to choose shard/sort keys.
- A full **procedural language** (procedures, UDFs, table-valued functions with the `QUERY` type) supports in-database logic and pipeline routing.
