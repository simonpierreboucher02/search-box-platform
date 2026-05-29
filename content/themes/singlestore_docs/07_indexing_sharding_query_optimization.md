# SingleStore
## 7. Indexing, Sharding, and Query Optimization

Performance in SingleStore comes from getting four design choices right: the **shard key** (distribution), the **sort key** (segment ordering), **secondary indexes** (lookups), and minimizing **data movement** in distributed plans. This chapter ties them together.

### Shard Key: Controlling Distribution

The **shard key** hashes to a partition, deciding where each row lives. Choosing it well is the highest-leverage decision:

```sql
CREATE TABLE orders (
    order_id    BIGINT,
    customer_id BIGINT,
    order_ts    DATETIME(6),
    amount      DECIMAL(12,2),
    SHARD KEY (customer_id),   -- co-locate all of a customer's orders
    SORT KEY (order_ts)
);
```

Guidelines:

- **Pick a high-cardinality, evenly distributed column** to avoid skew (hot partitions). `customer_id`, `user_id`, or a hash-friendly ID are good; `status` or `country` are bad (few values → skew).
- **Match join keys**: if two large tables are frequently joined on a column, shard both on it to get **local (collocated) joins** with no reshuffle.
- **Match group-by keys**: shard on the column you group by most to enable local aggregation.
- A **keyless shard** (no shard key) distributes randomly — fine for append-only staging that isn't joined.

```sql
-- Collocated join: both sharded on customer_id → no network reshuffle
CREATE TABLE customers (customer_id BIGINT, ..., SHARD KEY (customer_id));
SELECT * FROM orders o JOIN customers c USING (customer_id);
```

### Sort Key: Controlling Scan Speed (Columnstore)

The **sort key** orders rows within a partition into **segments** (default ~1M rows). Each segment stores per-column **min/max** metadata enabling **segment elimination** — segments that can't satisfy a filter are skipped:

```sql
SORT KEY (order_ts)   -- range filters on order_ts skip irrelevant segments
```

Sort-key guidance:

- Put the column you **filter by range** most often first (frequently a timestamp).
- The sort key and shard key are **unrelated** — choose each independently for its purpose.
- For sort keys with many equal values, consider the order of columns to maximize elimination.
- Background **merger** processes keep segments sorted as data arrives; `OPTIMIZE TABLE` forces it.

```sql
OPTIMIZE TABLE events;                 -- merge/sort segments, reclaim space
OPTIMIZE TABLE events FULL;            -- full rewrite
```

### Secondary Indexes

```sql
-- Hash index for point lookups (rowstore & columnstore/Universal Storage)
ALTER TABLE products ADD UNIQUE KEY (sku) USING HASH;

-- Rowstore range index (skiplist)
CREATE ROWSTORE TABLE t (id BIGINT, k INT, KEY (k));  -- skiplist by default

-- Multi-value hash index over JSON array values (100x faster JSON analytics)
ALTER TABLE catalog ADD INDEX ((attrs::tags)) USING HASH;

-- Full-text index (covered in chapter 8)
ALTER TABLE docs ADD FULLTEXT USING VERSION 2 ft_idx (body);
```

On columnstore tables, **hash indexes** (a Universal Storage feature) make point seeks fast and support `UNIQUE` enforcement. Rowstore tables use skiplist (range) and hash indexes.

### Reference Tables vs Sharded Tables

For star schemas, make small dimensions **reference tables** (replicated to every partition) so fact-table joins stay local:

```sql
CREATE REFERENCE TABLE dim_product (
    product_id BIGINT PRIMARY KEY,
    name VARCHAR(200), category VARCHAR(60)
);
-- Join fact (sharded) to dim (reference) without broadcasting
SELECT d.category, SUM(f.amount)
FROM fact_sales f JOIN dim_product d USING (product_id)
GROUP BY d.category;
```

### Reading and Tuning Plans

```sql
EXPLAIN SELECT ...;        -- estimated distributed plan
PROFILE SELECT ...;        -- run and capture actual stats
SHOW PROFILE;              -- per-operator rows, time, memory
```

Watch for these operators in the plan:

| Operator | Meaning | Action |
|----------|---------|--------|
| **Gather** | leaves → aggregator merge | expected; large gathers may need more aggregators |
| **Repartition** | reshuffle rows by a key | align shard keys to avoid |
| **Broadcast** | send a whole table everywhere | make the small side a reference table |
| **TableScan / ColumnStoreScan** | full or eliminated scan | improve with sort-key segment elimination |

### Statistics and Auto-Reoptimization

```sql
ANALYZE TABLE orders;                  -- refresh cardinality/histogram stats
ANALYZE TABLE orders COLUMNS amount ENABLE;
```

The optimizer is cost-based and relies on statistics. SingleStore 9.x adds **Automatic Query Reoptimization with Feedback** (uses actual runtime stats to refine later plans) and the **Bottomless Plancache** (compiled plans shared across nodes, so a query JIT-compiled on one node need not recompile elsewhere).

### Common Anti-Patterns

- **Skewed shard key** (low cardinality) → one hot leaf/partition bottlenecks everything.
- **Mismatched join keys** → constant repartition over the network.
- **Broadcasting a large table** → make it a reference table only if it's genuinely small.
- **No sort key alignment** with filters → full segment scans (no elimination).
- **Over-indexing rowstore** → memory pressure.

### Worked Example

```sql
-- Good design: shard both on customer_id (local join),
-- sort fact by time (segment elimination on date filters)
CREATE TABLE customers (customer_id BIGINT, region VARCHAR(40),
    SHARD KEY (customer_id), SORT KEY (customer_id));

CREATE TABLE orders (order_id BIGINT, customer_id BIGINT,
    order_ts DATETIME(6), amount DECIMAL(12,2),
    SHARD KEY (customer_id), SORT KEY (order_ts));

PROFILE
SELECT c.region, SUM(o.amount)
FROM orders o JOIN customers c USING (customer_id)
WHERE o.order_ts >= '2026-01-01'
GROUP BY c.region;
-- Expect: local join (no Repartition), segments eliminated by order_ts.
```

### Key Takeaways

- **Shard key** controls distribution: choose high-cardinality, match join/group-by keys to get **local joins** and avoid reshuffles.
- **Sort key** controls scan speed via **segment elimination**: put your common range-filter column (often a timestamp) first.
- Use **hash indexes** for point lookups (works on Universal Storage columnstore), and **multi-value hash indexes** for JSON arrays.
- Make small dimensions **reference tables** to keep star-schema joins local.
- Tune with **`PROFILE`**, hunting for **Repartition/Broadcast**; keep **`ANALYZE`** stats fresh and let 9.x **auto-reoptimization** + **plancache** help.
