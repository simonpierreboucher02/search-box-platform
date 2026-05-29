# Snowflake
## 7. Performance, Clustering & Cost/Warehouse Optimization

In Snowflake, **performance and cost are two sides of the same coin**: faster queries finish sooner and burn fewer credits. This chapter covers warehouse sizing/scaling, partition pruning and clustering, materialization choices, and the monitoring you need to control spend.

### Warehouse sizing: scale up vs. scale out

- **Scale UP** (bigger T-shirt size) — more CPU/memory per query. Use when a single query is slow or **spills to local/remote disk**. Each size up doubles compute *and* credits/hour, but if it finishes more than twice as fast, the larger size can be cheaper overall.
- **Scale OUT** (multi-cluster, Enterprise+) — more identical clusters to absorb **concurrency**. Use when queries queue under many simultaneous users.

```sql
ALTER WAREHOUSE bi_wh SET WAREHOUSE_SIZE = 'LARGE';

ALTER WAREHOUSE bi_wh SET
  MIN_CLUSTER_COUNT = 1
  MAX_CLUSTER_COUNT = 4
  SCALING_POLICY = 'ECONOMY';   -- 'ECONOMY' favors cost; 'STANDARD' favors latency
```

### Auto-suspend and auto-resume

The biggest, easiest savings come from never paying for idle compute.

```sql
ALTER WAREHOUSE bi_wh SET
  AUTO_SUSPEND = 60     -- suspend after 60s idle
  AUTO_RESUME  = TRUE;
```

A short `AUTO_SUSPEND` saves credits but **clears the local cache** on suspend; balance cache reuse (e.g., 60–300s for interactive BI) against idle waste. Dedicated ETL warehouses can suspend immediately after their job.

### Partition pruning (the #1 lever)

Performance is dominated by **how few micro-partitions Snowflake must scan**. Filters on columns that correlate with the table's natural load order prune effectively. In the **Query Profile**, watch **partitions scanned vs. total**—low ratios mean good pruning.

```sql
-- Good: filters and joins on selective, well-ordered columns
SELECT * FROM events
WHERE event_date = '2026-05-01' AND region = 'EU';
```

To help pruning: filter on columns that match load order, avoid wrapping filtered columns in functions (`WHERE DATE(ts) = ...` defeats pruning—use a range instead), and select only the columns you need (columnar storage rewards narrow `SELECT`s).

### Clustering keys and automatic clustering

For **very large tables** (typically multi-terabyte) where queries filter on a column **other** than the natural load order, you can define a **clustering key**. Snowflake co-locates rows with similar key values into the same micro-partitions, improving pruning and compression.

```sql
-- Define a clustering key
ALTER TABLE events CLUSTER BY (event_date, region);

-- Or expression-based clustering
ALTER TABLE logs CLUSTER BY (TO_DATE(log_ts), service);

-- Check how well-clustered a table is
SELECT SYSTEM$CLUSTERING_INFORMATION('events', '(event_date, region)');
```

**Automatic Clustering** is a fully serverless background service: once a clustering key is set, Snowflake **continuously and automatically reclusters** the table as data changes—no manual maintenance. Reclustering rewrites micro-partitions (DML behind the scenes) and **consumes serverless credits**, so only cluster large tables whose query patterns truly benefit. Don't cluster small tables or tables that are already well-ordered by load.

### Materialization choices

| Technique | Best for | Cost note |
|-----------|----------|-----------|
| **Result cache** | Repeated identical queries | Free, 24h |
| **Materialized view** | Expensive aggregations on large, slow-changing tables | Serverless maintenance credits |
| **Dynamic table** | Declarative incremental pipelines | Warehouse + scheduling |
| **Search Optimization Service** | Selective point lookups on large tables | Serverless storage + maintenance |

```sql
-- Search Optimization: speeds up highly selective equality/IN lookups
ALTER TABLE customers ADD SEARCH OPTIMIZATION;
ALTER TABLE customers ADD SEARCH OPTIMIZATION ON EQUALITY(email);
```

### Avoiding common performance pitfalls

- **Spilling to disk** (visible in Query Profile) → warehouse too small; scale up.
- **Exploding joins** from missing/incorrect join keys → validate cardinality.
- **Many tiny files** on load → consolidate to 100–250 MB.
- **`SELECT *`** on wide tables → list needed columns.
- **Queuing** → scale out with multi-cluster, or separate workloads onto their own warehouses.

### Cost monitoring

Snowflake exposes usage through the **`SNOWFLAKE.ACCOUNT_USAGE`** schema and **`SNOWFLAKE.ORGANIZATION_USAGE`** (latency of up to a few hours).

```sql
-- Credits by warehouse, last 30 days
SELECT warehouse_name,
       ROUND(SUM(credits_used), 1) AS credits
FROM SNOWFLAKE.ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY
WHERE start_time >= DATEADD(day, -30, CURRENT_TIMESTAMP())
GROUP BY 1 ORDER BY credits DESC;

-- Most expensive queries by total elapsed time
SELECT query_id, user_name, warehouse_name,
       total_elapsed_time/1000 AS secs, bytes_scanned,
       partitions_scanned, partitions_total
FROM SNOWFLAKE.ACCOUNT_USAGE.QUERY_HISTORY
WHERE start_time >= DATEADD(day, -7, CURRENT_TIMESTAMP())
ORDER BY total_elapsed_time DESC LIMIT 25;

-- Serverless costs (Snowpipe, automatic clustering, MV maintenance, Cortex)
SELECT * FROM SNOWFLAKE.ACCOUNT_USAGE.AUTOMATIC_CLUSTERING_HISTORY
WHERE start_time >= DATEADD(day, -7, CURRENT_TIMESTAMP());
```

### Resource monitors and budgets

```sql
CREATE RESOURCE MONITOR rm_bi WITH
  CREDIT_QUOTA = 500 FREQUENCY = MONTHLY START_TIMESTAMP = IMMEDIATELY
  TRIGGERS ON 80 PERCENT DO NOTIFY
           ON 100 PERCENT DO SUSPEND;
ALTER WAREHOUSE bi_wh SET RESOURCE_MONITOR = rm_bi;
```

Snowflake also offers **Budgets** (account/object-level spend tracking with notifications) for finer-grained FinOps.

### A practical optimization checklist

1. Enable **auto-suspend** (short) and **auto-resume** on every warehouse.
2. **Right-size**: start small, scale up only when you see spilling or slow single queries.
3. **Separate workloads** (loading, transform, BI) onto dedicated warehouses.
4. Use **multi-cluster** for concurrency, not bigger size.
5. Add **clustering** only to large tables with mismatched filter/load order; verify with `SYSTEM$CLUSTERING_INFORMATION`.
6. Consider **Search Optimization** or **materialized/dynamic tables** for specific access patterns.
7. **Monitor** `ACCOUNT_USAGE` weekly; set **resource monitors/budgets**.

### Key Takeaways

- **Scale up** for slow single queries/spilling; **scale out** (multi-cluster) for concurrency.
- **Auto-suspend + auto-resume** eliminate idle spend—the easiest big win.
- **Partition pruning** is the dominant performance factor; write filters that prune and avoid functions on filtered columns.
- Add **clustering keys** (with serverless **Automatic Clustering**) only to large tables whose query filters don't match load order; verify benefit and watch reclustering credits.
- Use **Search Optimization**, **materialized views**, and **dynamic tables** selectively; monitor spend via **`ACCOUNT_USAGE`** and enforce **resource monitors/budgets**.
