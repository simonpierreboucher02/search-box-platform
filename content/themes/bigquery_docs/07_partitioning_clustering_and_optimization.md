# Google BigQuery
## 7. Partitioning, Clustering & Query/Cost Optimization

### Why Optimization Is About Bytes and Slots

BigQuery cost and performance come down to two levers:

1. **Bytes scanned** — directly billed in the **on-demand** model; reduced by partitioning, clustering, and selecting fewer columns.
2. **Slots** — the unit of compute; in the **capacity** model you pay for slot-time, so faster, more efficient queries free up slots for other work.

**Partitioning** and **clustering** are the two most powerful structural techniques for cutting both.

### Partitioning

**Partitioning** divides a table into segments so that queries can **prune** (skip) irrelevant segments entirely. There are three partition types:

| Type | Partition key | Example |
|------|---------------|---------|
| **Time-unit column** | A `DATE`/`TIMESTAMP`/`DATETIME` column | partition by `order_date` (daily) |
| **Ingestion time** | The pseudo-column `_PARTITIONTIME` | auto-partition by load time |
| **Integer range** | An `INT64` column with start/end/interval | partition by `customer_id` buckets |

```sql
-- Partition by day on the order_date column
CREATE TABLE `my-analytics-prod.sales.orders_part`
PARTITION BY DATE(order_date)
AS SELECT * FROM `my-analytics-prod.sales.orders`;

-- Integer-range partitioning
CREATE TABLE `my-analytics-prod.sales.by_region`
PARTITION BY RANGE_BUCKET(region_id, GENERATE_ARRAY(0, 100, 10))
AS SELECT * FROM source;
```

When you query with a filter on the partition column, BigQuery scans **only the matching partitions**:

```sql
-- Scans ONLY the partitions for May 2026 — huge byte savings
SELECT customer, SUM(amount)
FROM `my-analytics-prod.sales.orders_part`
WHERE order_date BETWEEN '2026-05-01' AND '2026-05-31'
GROUP BY customer;
```

**Guidance:** Consider partitioning tables **larger than ~100 GB**. A key advantage: BigQuery can give you an **accurate cost estimate before the query runs** on a partitioned table. You can also **require a partition filter** to prevent costly full scans:

```sql
ALTER TABLE `my-analytics-prod.sales.orders_part`
SET OPTIONS (require_partition_filter = TRUE);
```

> Limit: a table can have up to **10,000 partitions**. Daily partitioning over ~27 years fits; for finer granularity over long ranges, use monthly partitioning + clustering.

### Clustering

**Clustering** physically **sorts** the data within each partition (or across the whole table) by up to **four columns**. Queries that filter or aggregate on the leading clustered columns read far less data because BigQuery skips blocks that cannot match.

```sql
CREATE TABLE `my-analytics-prod.sales.orders_opt`
PARTITION BY DATE(order_date)
CLUSTER BY region, customer
AS SELECT * FROM `my-analytics-prod.sales.orders`;
```

**Column order matters.** Clustering is most effective when filters use the **first clustered column**, then the second, and so on (a prefix). A query filtering only on a *later* clustered column gets little benefit.

```sql
-- Optimized: filters on the FIRST clustered column (region)
SELECT * FROM `my-analytics-prod.sales.orders_opt`
WHERE order_date = '2026-05-29' AND region = 'EU';

-- Poorly optimized for clustering: skips the first clustered column
SELECT * FROM `my-analytics-prod.sales.orders_opt`
WHERE customer = 'Acme';  -- region not filtered
```

**Guidance:** Consider clustering tables **larger than ~10 GB**. Use it when you filter/aggregate on **high-cardinality** columns or need finer granularity than partitioning. BigQuery performs **automatic reclustering** in the background at no extra charge to maintain sort order as data changes.

### Combining Partitioning and Clustering

The single most effective cost strategy for large tables is to **combine** them:

> **Partition by your primary time/range dimension; cluster by the columns you filter on most within each partition.**

A typical events table: `PARTITION BY DATE(event_ts) CLUSTER BY user_id, event_type`. Time pruning eliminates whole days; clustering then narrows within the chosen days.

### The Partitioning & Clustering Recommender

BigQuery includes an AI-driven **partition/cluster recommender** that analyzes your historical query workloads and suggests partitioning or clustering changes to cut cost. Review recommendations in the Console or via the Recommender API and apply the high-impact ones.

### Pricing Models: On-Demand vs. Capacity

BigQuery offers **two compute pricing models**:

#### On-demand
- Billed per **TiB scanned** (~**$6.25/TiB** in US regions; first **1 TiB/month free**).
- Uses a shared, BigQuery-managed slot pool; no capacity to manage.
- Best for spiky, unpredictable, or low/moderate workloads.

#### Capacity (Editions)
You purchase **slots** and pay per **slot-hour**. Three editions:

| Edition | Notes |
|---------|-------|
| **Standard** | Entry-level; basic features, autoscaling |
| **Enterprise** | Adds CMEK, column/row security, BI Engine, multi-statement; supports commitments |
| **Enterprise Plus** | Highest tier: cross-region DR, advanced compliance, longest commitments |

- All editions offer **pay-as-you-go** (per slot-hour) plus optional **1- or 3-year commitments** that lower the rate (a 3-year Enterprise commitment saves ~37% vs. pay-as-you-go).
- **Reservations + autoscaling**: set a **baseline** (slots always available) and a **max**; BigQuery autoscales between them. Set baseline to **0** to run fully on-demand within an edition, scaling up only when needed.

**Rule of thumb:** if your average slot consumption is **consistently above ~100 slots** (not just at peaks), capacity pricing with commitments usually beats on-demand.

### Query Optimization Checklist

- **Select only needed columns** — never `SELECT *` on wide tables.
- **Filter on partition and leading clustered columns** in `WHERE`.
- **Filter early**; push predicates down before joins.
- **Join order:** put the **largest table first**, smallest last, to optimize the shuffle.
- Use **`APPROX_COUNT_DISTINCT`** and other `APPROX_*` functions for huge cardinalities.
- Avoid **self-joins** and repeated subqueries; use **window functions** or CTEs instead.
- Use **`--dry_run`** to estimate bytes before running.
- Inspect the **query execution plan** (Console "Execution Details") for slow stages, skew, and excessive shuffle.
- Consider **materialized views** for repeated aggregations and **BI Engine** for dashboards.

### Materialized Views

```sql
CREATE MATERIALIZED VIEW `my-analytics-prod.sales.daily_revenue`
PARTITION BY day
AS
SELECT
  DATE(order_date) AS day,
  region,
  SUM(amount) AS revenue
FROM `my-analytics-prod.sales.orders_opt`
GROUP BY day, region;
```

Materialized views are **incrementally refreshed** automatically and the optimizer can transparently rewrite queries to use them, cutting both bytes and latency.

### Key Takeaways

- **Partitioning** prunes whole segments (best for tables >100 GB); **clustering** sorts within partitions for cheaper filters/aggregations (best >10 GB).
- **Clustered column order matters** — filter on the leading columns to benefit.
- **Combine partitioning + clustering** for the biggest cost wins; use the **recommender** for guidance.
- **On-demand** bills per **TiB scanned**; **capacity (Editions: Standard/Enterprise/Enterprise Plus)** bills per **slot-hour** with optional commitments and autoscaling.
- Use capacity when sustained usage exceeds ~100 slots; otherwise on-demand is simpler.
- Optimize queries by selecting fewer columns, filtering on partition/cluster keys, ordering joins large-to-small, and using `--dry_run`, materialized views, and BI Engine.
