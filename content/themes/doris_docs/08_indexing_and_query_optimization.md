# Apache Doris
## 8. Indexing and Query Optimization

Apache Doris provides multiple **index types** and a **cost-based optimizer
(Nereids)** with runtime techniques to keep analytical queries fast. This chapter
covers the index toolbox, statistics, partition/bucket pruning, runtime filters,
caching, and a practical tuning workflow.

### Index Types

| Index | Built on | Speeds up | Notes |
|-------|----------|-----------|-------|
| **Prefix (sort) index** | Key columns | Range/point on key prefix | Implicit; defined by key column order |
| **ZoneMap (min/max)** | Every column/segment | Range filters, pruning | Automatic, per-segment |
| **Bloom filter** | Chosen columns | High-cardinality equality | Opt-in via table property |
| **NGram Bloom filter** | String columns | `LIKE '%...%'` substrings | Opt-in |
| **Bitmap index** | Low-cardinality columns | Equality/`IN` on few distinct values | `CREATE INDEX` |
| **Inverted index** | Text/numeric/date columns | Full-text search, fast filtering | `USING INVERTED` |

#### Prefix and ZoneMap (Automatic)

The **prefix index** is formed by the leading key columns (up to the first
36 bytes), so ordering keys by filter frequency is itself an optimization (see
chapter 4). **ZoneMaps** store per-segment min/max for every column and let the
scanner skip segments that cannot match a predicate — no configuration needed.

#### Bloom Filter Indexes

For high-cardinality columns frequently filtered by equality:

```sql
ALTER TABLE web_events SET ("bloom_filter_columns" = "url, user_id");
```

#### Bitmap Indexes

For low-cardinality columns (e.g., status, category) with equality/`IN` filters:

```sql
CREATE INDEX idx_status ON users (status) USING BITMAP;
```

#### Inverted Indexes (Full-Text Search and Fast Filtering)

The **inverted index** powers full-text search on text and accelerates equality,
range, and `IN` filters on strings, numbers, and dates. It is a key feature for
log/observability analytics.

```sql
-- Define an inverted index with English tokenization
CREATE TABLE logs (
    ts       DATETIME,
    level    VARCHAR(16),
    message  STRING,
    INDEX idx_msg (message) USING INVERTED PROPERTIES("parser" = "english"),
    INDEX idx_level (level) USING INVERTED
)
DUPLICATE KEY(ts)
DISTRIBUTED BY HASH(ts) BUCKETS 16
PROPERTIES ("replication_num" = "3");
```

Query with full-text operators:

```sql
SELECT COUNT(*) FROM logs
WHERE message MATCH_ANY 'timeout connection'   -- token OR
  AND level = 'ERROR'
  AND ts >= '2026-05-29 00:00:00';

-- MATCH_ALL (token AND), MATCH_PHRASE (ordered phrase) also supported
SELECT * FROM logs WHERE message MATCH_PHRASE 'connection refused';
```

Add an inverted index to an existing table and build it for old data:

```sql
ALTER TABLE logs ADD INDEX idx_msg (message) USING INVERTED PROPERTIES("parser"="english");
BUILD INDEX idx_msg ON logs;
```

Recent Doris versions reduce inverted-index latency (e.g., minimizing
existence checks against object storage in decoupled mode).

### Statistics and the Cost-Based Optimizer

The **Nereids** optimizer uses table/column **statistics** for join reordering and
plan selection. Collect them so the optimizer makes good choices:

```sql
-- Manual collection
ANALYZE TABLE orders;
ANALYZE TABLE orders (amount, order_date);

-- Inspect collected stats
SHOW TABLE STATS orders;
SHOW COLUMN STATS orders;
```

Doris supports **automatic statistics collection** (enabled via session/FE
config) so stats stay fresh as data changes.

### Partition Pruning and Bucket Selection

- **Partition pruning** — Predicates on the partition column eliminate whole
  partitions before scanning. Always filter on the partition (often date) column.
- **Bucket pruning** — Equality predicates on the hash bucket column can target
  specific tablets, cutting the scan set.

```sql
-- This scans only the May 2026 partition(s) and matching buckets
SELECT SUM(amount) FROM orders
WHERE order_date = '2026-05-29' AND order_id = 100345;
```

### Runtime Filters

For joins, Doris generates **runtime filters** from the build (smaller) side and
pushes them to the probe (larger) side's scan, dramatically reducing rows read.
Types include **IN**, **Bloom**, and **MIN/MAX** filters, chosen automatically.

```sql
-- Tune runtime filter behavior at session level
SET runtime_filter_type = "IN_OR_BLOOM,MIN_MAX";
SET runtime_filter_wait_time_ms = 1000;
```

### Query and Result Caching

- **SQL/result cache** — Caches final results for identical queries on unchanged
  data.
- **Partition cache** — Caches per-partition partial results, reusable across
  queries that overlap partitions.

```sql
SET enable_sql_cache = true;
```

### Compaction (Storage-Side Optimization)

Each load creates **rowsets**; background **compaction** merges them into fewer,
larger, query-efficient files and (for MoW Unique) applies delete bitmaps. Too
many small rowsets (the "-235 / too many versions" error) slow queries — avoid by
loading in **larger batches** and ensuring compaction keeps up.

```sql
-- Inspect compaction/version pressure on tablets
SHOW TABLET FROM orders;
```

### A Practical Tuning Workflow

1. **Read the plan** — `EXPLAIN` / `EXPLAIN VERBOSE`; check scan ranges, join
   order, exchange types, and whether MVs/runtime filters apply.
2. **Confirm pruning** — Ensure partition and bucket predicates are present.
3. **Collect stats** — `ANALYZE` so join reordering is accurate.
4. **Add the right index** — Bloom for high-cardinality equality, bitmap for
   low-cardinality, inverted for text/range-heavy filters.
5. **Pre-aggregate** — Add a rollup or materialized view for recurring heavy
   aggregations (chapter 7).
6. **Profile** — `SET enable_profile=true` and inspect operator timings to find
   the real bottleneck.
7. **Reduce versions** — Batch loads; verify compaction health.

### Anti-Patterns to Avoid

- Filtering on **non-key, non-indexed** columns for selective queries.
- **Tiny, frequent** loads creating excessive rowsets/versions.
- **Low-cardinality bucket keys** causing data skew.
- Skipping **statistics**, leading to bad join orders.
- Over-indexing — each index adds write and storage overhead.

### Key Takeaways

- Doris combines **automatic indexes** (prefix, ZoneMap) with **opt-in indexes**:
  **Bloom**, **NGram Bloom**, **bitmap**, and **inverted** (full-text + fast
  filtering with `MATCH_*`).
- The **Nereids cost-based optimizer** relies on **statistics** — run `ANALYZE`
  (or enable auto-collection) for good join orders.
- Performance comes from **partition/bucket pruning**, **runtime filters** on
  joins, and **result/partition caching**; verify them with `EXPLAIN` and profiles.
- **Compaction** health matters — batch loads to avoid the "too many versions"
  problem.
- Tune iteratively: read the plan, confirm pruning, collect stats, add the right
  index, pre-aggregate, then profile.
