# Greenplum
## 4. Data Distribution and Table Partitioning

Distribution and partitioning are the two most consequential schema decisions in Greenplum. **Distribution** decides *which segment* stores each row and is the foundation of parallelism and join performance. **Partitioning** decides how rows are organized *within* each segment and enables the optimizer to skip irrelevant data. Get these wrong and even a large cluster will crawl; get them right and queries scale near-linearly.

### Distribution Policies

Every Greenplum table has a **distribution policy** declared with the `DISTRIBUTED` clause. There are three options.

| Policy | Syntax | When to use |
|--------|--------|-------------|
| **Hash** | `DISTRIBUTED BY (cols)` | Default and preferred; even spread, co-located joins |
| **Random** | `DISTRIBUTED RANDOMLY` | No good key; round-robin spread; joins need motion |
| **Replicated** | `DISTRIBUTED REPLICATED` | Small dimension/lookup tables copied to every segment |

```sql
-- Hash distribution: rows routed by hash(customer_id)
CREATE TABLE sales (
    sale_id bigint, sale_date date, customer_id int, amount numeric(12,2)
) DISTRIBUTED BY (customer_id);

-- Random distribution: round-robin, no co-location guarantees
CREATE TABLE staging_raw (line text) DISTRIBUTED RANDOMLY;

-- Replicated: full copy on every segment, ideal for small dimensions
CREATE TABLE dim_currency (code char(3), name text, rate numeric)
DISTRIBUTED REPLICATED;
```

### Choosing a Good Distribution Key

The **distribution key** determines both **data skew** and **join co-location**. A good key is:

1. **High-cardinality and evenly valued** — so each segment gets roughly equal rows.
2. **Used in joins** — so the most frequent join becomes co-located (no motion).
3. **Not the same constant filter** — avoid keys that funnel queries to one segment.

```sql
-- Prefer a key that is BOTH a common join column AND evenly distributed.
-- If sales and customers both distribute on customer_id, this join is
-- CO-LOCATED -> no Redistribute/Broadcast Motion.
CREATE TABLE customers (customer_id int, region text, name text)
DISTRIBUTED BY (customer_id);
```

Avoid distributing on a **boolean**, a **low-cardinality status**, or a column that is always equality-filtered to a single value — these cause **skew** (one segment overloaded) or **single-segment processing**.

### Detecting Data Skew

Skew silently destroys MPP performance because the whole query waits on the busiest segment.

```sql
-- Rows per segment for a table; large variance = skew
SELECT gp_segment_id, count(*)
FROM sales
GROUP BY gp_segment_id
ORDER BY gp_segment_id;

-- Built-in helper functions for skew assessment
SELECT * FROM gp_toolkit.gp_skew_coefficients;     -- distribution skew
SELECT * FROM gp_toolkit.gp_skew_idle_fractions;   -- processing skew
```

If a table is badly skewed, redistribute it on a better key:

```sql
ALTER TABLE sales SET DISTRIBUTED BY (sale_id);   -- physically redistributes
ALTER TABLE staging_raw SET DISTRIBUTED RANDOMLY; -- even spread when no key fits
```

### Table Partitioning

**Partitioning** logically divides a large table (typically a fact table) into smaller child tables based on column values — most often a **date**. The optimizer then performs **partition elimination (pruning)**, scanning only the partitions a query needs. Greenplum 7 supports both the legacy partition syntax and PostgreSQL-style declarative partitioning.

> Note: Greenplum does **not** allow partitioning a `DISTRIBUTED REPLICATED` table. Distribution and partitioning are orthogonal: every partition is itself distributed across all segments.

```sql
-- RANGE partitioning by month (Greenplum classic syntax)
CREATE TABLE sales (
    sale_id bigint, sale_date date, customer_id int, amount numeric(12,2)
)
DISTRIBUTED BY (customer_id)
PARTITION BY RANGE (sale_date)
( START (date '2026-01-01') INCLUSIVE
  END   (date '2027-01-01') EXCLUSIVE
  EVERY (interval '1 month'),
  DEFAULT PARTITION extra );
```

```sql
-- LIST partitioning by discrete values
CREATE TABLE events (id bigint, region text, payload jsonb)
DISTRIBUTED BY (id)
PARTITION BY LIST (region)
( PARTITION amer VALUES ('US','CA','MX'),
  PARTITION emea VALUES ('UK','DE','FR'),
  DEFAULT PARTITION other );
```

### Multi-Level (Subpartitioning)

You can nest partitions, e.g. range by month then list by region.

```sql
CREATE TABLE sales2 (id bigint, sale_date date, region text, amount numeric)
DISTRIBUTED BY (id)
PARTITION BY RANGE (sale_date)
  SUBPARTITION BY LIST (region)
    SUBPARTITION TEMPLATE (
      SUBPARTITION amer VALUES ('US','CA'),
      SUBPARTITION emea VALUES ('UK','DE'))
( START (date '2026-01-01') END (date '2026-04-01') EVERY (interval '1 month') );
```

### Managing Partitions

```sql
-- Add a new monthly partition
ALTER TABLE sales ADD PARTITION
  START (date '2027-01-01') INCLUSIVE END (date '2027-02-01') EXCLUSIVE;

-- Drop old data instantly (no DELETE scan)
ALTER TABLE sales DROP PARTITION FOR (RANK(1));

-- Roll partitions in/out by exchanging with a standalone table (fast loads)
ALTER TABLE sales EXCHANGE PARTITION FOR (date '2026-06-01')
  WITH TABLE sales_jun_staging;

-- Inspect the partition hierarchy
SELECT * FROM pg_partitions WHERE tablename = 'sales';
```

### Verifying Partition Pruning

```sql
EXPLAIN SELECT sum(amount) FROM sales
WHERE sale_date >= '2026-06-01' AND sale_date < '2026-07-01';
-- A good plan scans ONE partition; look for far fewer "Append" children
-- or "Partition Selector" / "Partitions selected: 1 (out of N)".
```

### Distribution vs Partitioning — How They Combine

```text
Table "sales" partitioned by month, distributed by customer_id
            +-------------------------------------------+
Partition:  | 2026-01 | 2026-02 | 2026-03 | ... (pruned) |
            +----+----+----+----+----+----+--------------+
each partition is itself spread across ALL segments:
  seg0  seg1  seg2  seg3   <- hash(customer_id) for the chosen partition
```

A typical query filters on the partition key (prune to one partition) and joins on the distribution key (co-located join) — the best of both worlds.

### Key Takeaways

- **Distribution** (`DISTRIBUTED BY` / `RANDOMLY` / `REPLICATED`) controls *which segment* holds each row; **hash** is the default and preferred policy.
- A good distribution key is **high-cardinality, evenly valued, and a common join column** to enable **co-located joins** (no motion).
- Monitor **skew** with `gp_segment_id` counts and `gp_toolkit.gp_skew_*`; `DISTRIBUTED REPLICATED` is for small dimensions only.
- **Partitioning** (RANGE/LIST, optionally multi-level) lets the optimizer **prune** to relevant partitions and supports instant `DROP`/`EXCHANGE` for data lifecycle management.
- Distribution and partitioning are **orthogonal and complementary** — every partition is distributed across all segments; you cannot partition a replicated table.
