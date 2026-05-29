# TiDB
## 6. HTAP with TiFlash (Columnar Analytics)

**HTAP** — Hybrid Transactional and Analytical Processing — is TiDB's signature capability: run heavy analytics on **fresh** transactional data in the **same** database, with isolation so analytics never slow down transactions. The engine that makes this possible is **TiFlash**, the columnar store.

### Why a Separate Columnar Engine?

Row-oriented storage (TiKV) is ideal for OLTP: point reads, small updates, transactions. Column-oriented storage (TiFlash) is ideal for OLAP: scanning a few columns over millions of rows with aggregation, because columns compress well and the engine reads only the columns a query needs. TiDB keeps **both shapes of the same data** and lets the optimizer pick the best one per query.

### How TiFlash Stays Consistent

TiFlash replicas are **Raft Learners**. They subscribe to the Raft logs of TiKV Region leaders and apply changes asynchronously. Crucially, when a query reads TiFlash, TiDB enforces a **raft-index check (learner read)**: the read waits until the TiFlash replica has applied the log entries needed to be **consistent as of the query's read timestamp**. This gives **strong consistency** — TiFlash never returns stale results relative to your snapshot — while keeping replication off the transactional critical path.

### Enabling TiFlash Replicas

Add TiFlash nodes to your cluster (see deployment chapter), then enable a replica per table:

```sql
-- Create 2 TiFlash columnar replicas of the table
ALTER TABLE orders SET TIFLASH REPLICA 2;

-- Check replication / availability progress
SELECT TABLE_SCHEMA, TABLE_NAME, REPLICA_COUNT, AVAILABLE, PROGRESS
FROM information_schema.tiflash_replica;
```

`AVAILABLE = 1` means the replica is fully synced and queryable. You only enable TiFlash on tables that benefit from analytics — OLTP-only tables can stay on TiKV alone.

### How the Optimizer Chooses TiFlash

TiDB's **cost-based optimizer (CBO)** automatically decides, per query and per table, whether to read from TiKV or TiFlash based on estimated cost. You can inspect and influence this:

```sql
-- See which engine the plan uses (look for 'cop[tiflash]' or 'mpp[tiflash]')
EXPLAIN
SELECT region, SUM(amount) AS total
FROM orders
GROUP BY region;
```

You can restrict the engines the optimizer may consider:

```sql
SET SESSION tidb_isolation_read_engines = 'tikv,tiflash';   -- default
SET SESSION tidb_isolation_read_engines = 'tiflash';        -- force columnar
```

You can also hint at the statement level:

```sql
SELECT /*+ READ_FROM_STORAGE(TIFLASH[orders]) */ region, SUM(amount)
FROM orders GROUP BY region;
```

### MPP Mode: Massively Parallel Processing

For large joins and aggregations, TiFlash runs an **MPP** engine that distributes work across all TiFlash nodes, exchanging data between them. This is what makes analytics scale horizontally.

```sql
-- Force MPP regardless of cost estimate (useful for benchmarking)
SET tidb_enforce_mpp = ON;

EXPLAIN
SELECT c.region, SUM(o.amount)
FROM orders o JOIN customers c ON o.customer_id = c.id
GROUP BY c.region;
```

When MPP is in use, the `EXPLAIN` plan shows **`ExchangeSender`** and **`ExchangeReceiver`** operators — the data-shuffle steps between TiFlash nodes. If you see these, MPP is active.

### Join Strategies in MPP

- **Broadcast Hash Join** — the smaller table is broadcast to every node; great when one side is small. Controlled by `tidb_broadcast_join_threshold_size`: if a table is smaller than this threshold, broadcast is used.
- **Shuffled (Partitioned) Hash Join** — both tables are repartitioned by the join key across nodes; used for large-vs-large joins.

```sql
SET tidb_broadcast_join_threshold_size = 104857600;   -- 100 MiB threshold
```

### A Complete HTAP Example

```sql
-- 1. OLTP table on TiKV (fast point writes/reads)
CREATE TABLE orders (
  id BIGINT PRIMARY KEY AUTO_RANDOM,
  customer_id BIGINT,
  region VARCHAR(32),
  amount DECIMAL(12,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Enable columnar replica for analytics
ALTER TABLE orders SET TIFLASH REPLICA 1;

-- 3. OLTP point query -> served by TiKV
SELECT * FROM orders WHERE id = 12345;

-- 4. OLAP aggregation -> served by TiFlash MPP
SELECT region, COUNT(*) AS n, SUM(amount) AS revenue
FROM orders
WHERE created_at >= NOW() - INTERVAL 1 DAY
GROUP BY region
ORDER BY revenue DESC;
```

Both queries hit the **same live data**. No ETL, no separate warehouse, no replication lag to a downstream system.

### Tuning TiFlash Performance

- Give TiFlash dedicated CPU and memory; it is compute-heavy for analytics.
- Use `tidb_max_tiflash_threads` to control per-query parallelism on TiFlash.
- Set realistic TiFlash replica counts: 1 replica is fine for read scaling on a small cluster; 2 improves availability/parallelism.
- Keep statistics fresh (`ANALYZE TABLE`) so the CBO estimates costs correctly and picks TiFlash when appropriate.
- For star-schema analytics, ensure dimension tables are small enough to trigger Broadcast Hash Join.

### Late Materialization and Pushdown

TiFlash supports **late materialization** (reading filter columns first, then fetching other columns only for surviving rows) and pushes down filters/aggregations, reducing I/O and CPU. These are automatic but benefit from selective `WHERE` clauses.

### Key Takeaways

- **TiFlash** is the **columnar** engine that makes TiDB a true **HTAP** database: analytics on fresh OLTP data with workload isolation.
- TiFlash replicas are **Raft Learners** but reads are **strongly consistent** via a raft-index (learner read) check.
- Enable per table with **`ALTER TABLE ... SET TIFLASH REPLICA n`**; the **CBO** auto-selects TiKV vs. TiFlash.
- **MPP mode** parallelizes joins/aggregations across TiFlash nodes — look for `ExchangeSender`/`ExchangeReceiver` in `EXPLAIN`.
- Tune with `tidb_isolation_read_engines`, `tidb_enforce_mpp`, `tidb_broadcast_join_threshold_size`, and fresh `ANALYZE` statistics.
