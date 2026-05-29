# Greenplum
## 8. Performance Tuning and Query Optimization

Greenplum performance is the product of three layers: **schema design** (distribution, partitioning, storage), the **optimizer and statistics**, and **resource management** (memory and concurrency). This chapter covers diagnosing slow queries, keeping statistics fresh, tuning memory, and governing workloads with resource groups.

### The Tuning Hierarchy

```text
1. Schema      -> distribution key, partitioning, storage model  (chapters 4-5)
2. Statistics  -> ANALYZE so the optimizer estimates correctly
3. Optimizer   -> GPORCA vs Postgres planner, plan inspection
4. Resources   -> memory per query, concurrency via resource groups
5. Maintenance -> VACUUM/ANALYZE, bloat control
```

Most real-world slowness traces back to **bad distribution (skew)**, **stale statistics**, or **memory pressure** — diagnose in that order.

### Keep Statistics Fresh

The optimizer relies on table statistics for cardinality estimates. After loads or large changes, run **`ANALYZE`** (or `ANALYZE table(col)` for specific columns).

```sql
ANALYZE sales;                         -- whole table
ANALYZE sales (customer_id, amount);   -- targeted columns

-- Control sampling depth for large tables
SET default_statistics_target = 100;   -- higher = better estimates, slower analyze

-- Find tables that need analyzing
SELECT * FROM gp_toolkit.gp_stats_missing;
```

> Greenplum can auto-collect statistics on first access for tables with none; explicit `ANALYZE` after big loads is still best practice.

### Diagnose With EXPLAIN ANALYZE

`EXPLAIN ANALYZE` runs the query and reports actual rows, time, and **per-segment skew**.

```sql
EXPLAIN (ANALYZE, VERBOSE, BUFFERS)
SELECT c.region, sum(s.amount)
FROM sales s JOIN customers c ON s.customer_id = c.customer_id
GROUP BY c.region;
```

Red flags and fixes:

| Symptom in plan | Likely cause | Fix |
|-----------------|--------------|-----|
| Large **Broadcast Motion** of a big table | wrong/mismatched distribution | redistribute on join key |
| Big gap between **max and avg segment time** | data/processing skew | better distribution key |
| **Workfile**/spill to disk | insufficient query memory | raise statement memory / resource group |
| Many partition children scanned | pruning failed | filter on partition key, fix predicates |
| Wildly wrong row estimates | stale stats | `ANALYZE`, raise statistics target |

### Attack Skew First

Skew is the most common MPP performance killer because the whole query waits on the busiest segment.

```sql
-- Storage skew: rows per segment
SELECT gp_segment_id, count(*) FROM sales GROUP BY 1 ORDER BY 1;

-- Toolkit skew metrics
SELECT * FROM gp_toolkit.gp_skew_coefficients;     -- distribution skew
SELECT * FROM gp_toolkit.gp_skew_idle_fractions;   -- computational skew

-- Remedy
ALTER TABLE sales SET DISTRIBUTED BY (sale_id);    -- pick a more even key
```

### GPORCA vs Postgres Planner

**GPORCA** is the cost-based MPP optimizer; it excels at complex multi-table joins, subqueries, partition elimination, and (in GP7) materialized-view `REFRESH`, CUBE, and SIRV subquery optimizations. The **Postgres planner** can be faster for simple, short queries.

```sql
SHOW optimizer;             -- on = GPORCA
SET optimizer = on;         -- or off, per session
-- The EXPLAIN footer reports which optimizer produced the plan,
-- and notes any GPORCA "fallback" to the Postgres planner.
```

If GPORCA falls back frequently for a workload, investigate why (unsupported feature) or pin the planner for those queries.

### Memory Management and Spill

When an operator (sort, hash join, aggregate) exceeds its memory budget it **spills to workfiles** on disk, slowing the query. Tune statement memory and watch spill files.

```sql
-- Per-statement memory (Greenplum 7 uses resource groups for this)
SHOW statement_mem;
SET statement_mem = '2GB';            -- raise for a heavy session

-- Limit/observe spill files to catch runaway queries
SHOW gp_workfile_limit_files_per_query;
SELECT * FROM gp_toolkit.gp_workfile_usage_per_query;  -- live spill usage
```

### JIT Compilation (Greenplum 7)

Greenplum 7 inherits PostgreSQL's **LLVM JIT**, compiling expression-heavy queries to native code at runtime.

```sql
SHOW jit;                  -- on/off
SET jit = on;
-- JIT helps long analytical queries with complex expressions;
-- it can add overhead to very short queries.
```

### Resource Groups: Governing Concurrency

**Resource groups** allocate CPU, memory, and concurrency to classes of users/workloads. Greenplum 7 substantially revised them, adding `CPU_MAX_PERCENT`, `CPU_WEIGHT`, `MIN_COST`, and related controls.

```sql
-- Enable resource group management (set GUC + restart as needed)
-- gp_resource_manager = group

-- Create a group capping CPU and limiting concurrency
CREATE RESOURCE GROUP rg_bi WITH (
    CPU_MAX_PERCENT = 40,      -- max share of CPU
    CPU_WEIGHT = 100,          -- scheduling priority
    CONCURRENCY = 20,          -- max concurrent transactions
    MEMORY_QUOTA = 30          -- % of group memory reserved (GP7 model)
);

-- Assign a role to the group
ALTER ROLE bi_user RESOURCE GROUP rg_bi;

-- Monitor live resource group activity
SELECT * FROM gp_toolkit.gp_resgroup_status;
SELECT * FROM gp_toolkit.gp_resgroup_status_per_segment;
```

Greenplum 7 also added `gp_resource_group_log_statement` to log whether a statement was assigned to or bypassed a resource group.

### Indexes in an MPP World

In analytics, **full parallel scans of compressed columnar tables often beat indexes**. Use indexes selectively for highly selective lookups; **drop indexes before bulk loads** and recreate after.

```sql
-- Selective lookup benefits from an index
CREATE INDEX idx_sales_cust ON sales (customer_id);

-- B-tree for equality/range, bitmap for low-cardinality columns
CREATE INDEX idx_sales_region ON sales USING bitmap (region);
```

### Maintenance for Sustained Performance

```sql
VACUUM sales;                 -- reclaim space, compact AO segment files
VACUUM ANALYZE sales;         -- reclaim + refresh stats
REINDEX TABLE sales;          -- rebuild bloated indexes

-- Detect heap bloat
SELECT * FROM gp_toolkit.gp_bloat_diag;
```

Avoid `VACUUM FULL` on huge tables (heavy, exclusive lock); for AO tables a regular `VACUUM` compacts logically-deleted rows.

### A Practical Tuning Checklist

1. **`ANALYZE`** after every significant load.
2. Check **skew** (`gp_segment_id`, `gp_skew_*`) and fix the distribution key.
3. Read **`EXPLAIN ANALYZE`**: kill big broadcasts, confirm partition pruning.
4. Raise **`statement_mem`** / resource-group memory if queries spill.
5. Use **resource groups** to protect critical workloads from ad-hoc queries.
6. **`VACUUM`/`ANALYZE`** regularly; watch `gp_bloat_diag`.

### Key Takeaways

- Tune in order: **schema → statistics → optimizer → resources → maintenance**; most slowness is **skew, stale stats, or memory spill**.
- Keep **statistics fresh** with `ANALYZE`; use **`EXPLAIN ANALYZE`** to find big motions, skew, spills, and failed pruning.
- **GPORCA** is the MPP-aware optimizer (great for complex queries); the **Postgres planner** can win on simple ones — switch with `SET optimizer`.
- Manage memory (`statement_mem`, workfiles) to avoid spill; **resource groups** in GP7 govern CPU/memory/concurrency per workload.
- In analytics, **scans of compressed columnar tables often beat indexes**; run **`VACUUM`/`ANALYZE`** and watch `gp_bloat_diag` for sustained speed.
