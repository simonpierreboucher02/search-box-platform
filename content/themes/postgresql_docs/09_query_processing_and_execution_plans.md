# PostgreSQL
## Query Processing and Execution Plans

When a client sends an SQL query to PostgreSQL, the backend process coordinates a multi-stage execution pipeline to parse, analyze, optimize, and physically execute the statement [1]. Understanding this pipeline and learning how to interpret execution plans is essential for database optimization [1] [2].

### The Query Processing Pipeline

The execution of an SQL statement within a backend process passes through five distinct stages [1]:

```
+----------+     +--------+     +------------+     +-----------+     +----------+
| SQL Text | --> | Parser | --> | Analyzer & | --> | Planner / | --> | Executor |
| (Client) |     | (yacc) |     | Rewriter   |     | Optimizer |     | (Engine) |
+----------+     +--------+     +------------+     +-----------+     +----------+
```

#### 1. Parsing
The backend receives the raw SQL string and runs it through a lexical and syntactic analyzer (built using lex and yacc) [1]. This stage performs **syntactic analysis** only, verifying that the SQL conforms to grammar rules [1]. It does not check if tables or columns exist. Output: a raw Parse Tree [1].

#### 2. Analyzing and Rewriting
The analyzer performs semantic validation, checking the system catalogs (`pg_catalog`) to verify that the tables, columns, and functions referenced in the query exist, and that the user has appropriate permissions [1]. It resolves data types and outputs a Query Tree [1].
The rewriter then applies any active rewrite rules stored in `pg_rewrite` (e.g., expanding VIEW definitions, substituting view references with their underlying queries) [1].

#### 3. Planning and Optimizing
The **Query Planner** (or optimizer) is the brain of the execution pipeline [1]. It takes the rewritten Query Tree and generates multiple candidate physical execution plans [1]. Using statistical data collected from the database, it estimates the computational cost of each candidate plan and selects the one with the lowest total cost [1]. Output: a Plan Tree [1].

#### 4. Execution
The **Executor** takes the chosen Plan Tree and recursively traverses its nodes [1]. It fetches the required pages from `shared_buffers` (or disk), performs MVCC visibility checks, filters rows, aggregates data, and streams the resulting tuples back to the client [1].

### Understanding `EXPLAIN` and `EXPLAIN ANALYZE`

The `EXPLAIN` command displays the execution plan chosen by the query planner [2]. Adding the `ANALYZE` option forces the database to actually execute the query, showing real execution times and row counts alongside the planner's estimates [2].

```sql
EXPLAIN (ANALYZE, BUFFERS, TIMING)
SELECT customer_id, sum(total_amount)
FROM orders
WHERE status = 'COMPLETED'
GROUP BY customer_id;
```

#### Key Parameters:
* **`ANALYZE`:** Executes the query and displays real-world runtimes [2].
* **`BUFFERS`:** Shows the number of shared memory blocks hit, read, dirtied, and written during execution (crucial for detecting high I/O queries).
* **`TIMING`:** Displays the startup and total execution times for each node in milliseconds.

### Anatomy of an Execution Plan

An execution plan is represented as a tree of nodes [2]. Each node represents a physical database operation (e.g., Sequential Scan, Index Scan, Hash Join) [2]. Data flows upward from the leaf nodes to the root [2].

```text
GroupAggregate  (cost=120.45..150.20 rows=100 width=16) (actual time=1.20..1.85 rows=95 loops=1)
  Group Key: customer_id
  Buffers: shared hit=45 read=5
  ->  Sort  (cost=120.45..122.30 rows=500 width=12) (actual time=1.15..1.30 rows=500 loops=1)
        Sort Key: customer_id
        Sort Method: quicksort  Memory: 45kB
        Buffers: shared hit=45 read=5
        ->  Index Scan using idx_orders_status on orders  (cost=0.25..95.00 rows=500 width=12) (actual time=0.02..0.85 rows=500 loops=1)
              Index Cond: (status = 'COMPLETED'::text)
              Buffers: shared hit=45 read=5
```

#### How to Read the Output:
* **`cost=120.45..150.20`:** Cost estimates. The first number (`120.45`) is the **startup cost** (cost to fetch the first row, e.g., sorting overhead) [2]. The second number (`150.20`) is the **total cost** to execute this node and all its children [2]. Costs are arbitrary units, where `1.0` represents the cost of reading a single sequential page.
* **`rows=100`:** The estimated number of rows returned by this node [2].
* **`actual time=1.20..1.85`:** The actual time in milliseconds to return the first row (startup) and all rows (total) [2].
* **`loops=1`:** The number of times this node was executed (common in nested loops).
* **`Buffers: shared hit=45 read=5`:** Out of 50 blocks accessed, 45 were found in `shared_buffers` (hits) and 5 had to be read from the OS file cache or physical disk (reads). High `read` counts indicate that sizing up `shared_buffers` or adding appropriate indexes would improve performance.

---

### References

* [1] [PostgreSQL Architecture - Bright DBA](https://www.br8dba.com/postgresql-architecture/)
* [2] [Mastering PostgreSQL Query Planner: Inside the EXPLAIN and ANALYZE Commands - Medium](https://ashimabha-bose328.medium.com/mastering-postgresql-query-planner-inside-the-explain-and-analyze-commands-54b2bde27375)
