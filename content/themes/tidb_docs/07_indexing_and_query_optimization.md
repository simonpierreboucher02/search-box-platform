# TiDB
## 7. Indexing and Query Optimization

Good indexing and a healthy optimizer are the foundation of TiDB performance. This chapter covers index types, how the optimizer works, reading execution plans, statistics, and tuning tools.

### Index Types

TiDB supports the index types you know from MySQL, encoded as ordered keys in TiKV:

- **Primary key** — can be **clustered** (rows stored by PK) or **non-clustered** (rows keyed by hidden `_tidb_rowid`).
- **Secondary indexes** — single or composite (multi-column).
- **Unique indexes** — enforce uniqueness.
- **Expression indexes** — index a computed expression.
- **Invisible indexes** — exist but are ignored by the optimizer (for safe testing).
- **Multi-valued indexes** — index array elements inside JSON columns.
- **Vector indexes** (HNSW, on TiFlash) — for approximate nearest-neighbor similarity search on `VECTOR` columns.

```sql
CREATE INDEX idx_customer ON orders (customer_id);
CREATE INDEX idx_region_time ON orders (region, created_at);   -- composite
CREATE UNIQUE INDEX uq_email ON users (email);
CREATE INDEX idx_lower_name ON users ((LOWER(name)));          -- expression
ALTER TABLE orders ALTER INDEX idx_customer INVISIBLE;         -- hide it
```

### Composite Index Column Order Matters

A composite index `(region, created_at)` can serve predicates on `region`, or `region AND created_at`, but **not** `created_at` alone — the leftmost-prefix rule applies, exactly like MySQL. Order columns by selectivity and query patterns.

### Covering Indexes

If an index contains all columns a query needs, TiDB answers from the index alone (no table lookup) — an **IndexReader** instead of an **IndexLookUp**:

```sql
-- This is fully covered by idx_region_time if it includes the needed columns
EXPLAIN SELECT region, created_at FROM orders WHERE region = 'eu';
```

### Reading Execution Plans

`EXPLAIN` shows the chosen plan; `EXPLAIN ANALYZE` actually runs it and reports real time/rows, which is invaluable for diagnosing bad estimates:

```sql
EXPLAIN ANALYZE
SELECT * FROM orders WHERE customer_id = 99 AND region = 'eu';
```

Operators to recognize:

| Operator | Meaning |
|----------|---------|
| `TableFullScan` | Full table scan (often a red flag for OLTP) |
| `TableRangeScan` | Range scan on the clustered/primary key |
| `IndexRangeScan` | Range scan on a secondary index |
| `IndexFullScan` | Full index scan |
| `IndexLookUp` | Index scan + table row fetch (double read) |
| `IndexReader` | Covering index — no table lookup |
| `cop[tikv]` / `cop[tiflash]` | Pushed down to TiKV / TiFlash coprocessor |
| `mpp[tiflash]` | Running in TiFlash MPP |
| `HashJoin` / `IndexJoin` / `MergeJoin` | Join algorithms |

The `task` column tells you where work runs: `root` (on the TiDB server) vs. `cop`/`mpp` (pushed to storage). Pushing more work down is generally faster.

### Statistics: The Optimizer's Fuel

The **cost-based optimizer** relies on table **statistics** (row counts, histograms, column NDV). Stale stats cause bad plans. Refresh them:

```sql
ANALYZE TABLE orders;                       -- full analyze
ANALYZE TABLE orders INDEX idx_region_time; -- specific index
SHOW STATS_META;                            -- when stats were last updated
SHOW STATS_HEALTHY;                         -- health % per table
```

TiDB also runs **auto-analyze** in the background (controlled by `tidb_auto_analyze_ratio` and a time window). For volatile tables, schedule manual `ANALYZE` during low-traffic periods.

### Optimizer Hints

When the optimizer picks a suboptimal plan, use hints to steer it:

```sql
SELECT /*+ USE_INDEX(orders idx_region_time) */ * FROM orders WHERE region = 'eu';
SELECT /*+ HASH_JOIN(o, c) */ * FROM orders o JOIN customers c ON o.customer_id = c.id;
SELECT /*+ READ_FROM_STORAGE(TIFLASH[orders]) */ SUM(amount) FROM orders;
SELECT /*+ MAX_EXECUTION_TIME(1000) */ * FROM big_table;   -- cap at 1s
```

### SQL Plan Management (SQL Bindings)

To **lock in** a good plan without changing application SQL, create a **binding**. This protects against plan regressions after upgrades or stats changes:

```sql
CREATE GLOBAL BINDING FOR
  SELECT * FROM orders WHERE region = ?
USING
  SELECT /*+ USE_INDEX(orders idx_region_time) */ * FROM orders WHERE region = ?;

SHOW GLOBAL BINDINGS;
```

### Avoiding Write Hotspots

A distributed store can develop **hotspots** when writes target a narrow key range (e.g., monotonic auto-increment PK, or time-ordered inserts). Mitigations:

- Use **`AUTO_RANDOM`** primary keys for high-write tables.
- Use **`SHARD_ROW_ID_BITS`** + **`PRE_SPLIT_REGIONS`** to pre-scatter Regions.
- Pre-split Regions for tables expecting bulk loads:

```sql
SPLIT TABLE orders BETWEEN (0) AND (9000000000) REGIONS 16;
```

Diagnose hotspots in the **TiDB Dashboard → Key Visualizer**, which shows read/write heatmaps across the key space.

### Finding Slow Queries

```sql
-- Built-in slow query log as a table
SELECT Query_time, Query
FROM information_schema.slow_query
ORDER BY Query_time DESC
LIMIT 10;

-- Statement summary: aggregated stats per normalized statement
SELECT digest_text, exec_count, avg_latency, sum_cop_task_num
FROM information_schema.statements_summary
ORDER BY avg_latency DESC
LIMIT 10;
```

The **TiDB Dashboard** also surfaces slow queries and a SQL statement analysis page graphically.

### Practical Tuning Workflow

1. Identify slow statements via `statements_summary` or the Dashboard.
2. Run `EXPLAIN ANALYZE` to see actual vs. estimated rows.
3. If estimates are far off, `ANALYZE TABLE` to refresh statistics.
4. If a needed index is missing, add it (prefer covering indexes).
5. If the plan is still wrong, apply a **hint** and lock it with a **binding**.
6. Watch the **Key Visualizer** for hotspots and apply pre-split/`AUTO_RANDOM`.

### Key Takeaways

- TiDB supports clustered/non-clustered PKs plus secondary, unique, expression, multi-valued, invisible, and **vector** indexes.
- Composite indexes follow the **leftmost-prefix** rule; **covering indexes** avoid table lookups.
- Read plans with **`EXPLAIN ANALYZE`**; watch the **`task`** column (`root` vs. `cop`/`mpp`) and avoid `TableFullScan` in OLTP.
- The CBO depends on **statistics** — keep them fresh with `ANALYZE` and auto-analyze.
- Steer plans with **optimizer hints** and stabilize them with **SQL bindings**.
- Prevent **write hotspots** using `AUTO_RANDOM`, `SHARD_ROW_ID_BITS`, pre-split, and the **Key Visualizer**.
