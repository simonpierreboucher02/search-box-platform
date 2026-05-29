# OpenTSDB
## 21. Data Retention And TTL

OpenTSDB stores raw data forever by default — which is wonderful for fidelity but unbounded
for cost. **Retention** in OpenTSDB is delegated to **HBase's per-column-family TTL** plus
operational practices for trimming the UID and metadata tables. This topic covers how to
expire old data cleanly.

### OpenTSDB Has No Built-In Retention Policy

Unlike some TSDBs, OpenTSDB itself does not implement retention rules or automatic
downsampling-on-expiry. Instead, you set a **TTL (time-to-live)** on the HBase `tsdb` table's
column family, and HBase deletes cells older than the TTL during compaction.

### Setting A TTL On The Data Table

TTL is specified in **seconds** on the `t` column family:

```
# Keep data for 1 year (31,536,000 seconds)
hbase> alter 'tsdb', {NAME => 't', TTL => 31536000}
```

Common values:

| Retention | TTL (seconds) |
|-----------|---------------|
| 30 days | 2592000 |
| 90 days | 7776000 |
| 1 year | 31536000 |
| 2 years | 63072000 |
| Forever | `FOREVER` (default) |

After the TTL elapses, cells become eligible for deletion and are physically removed on the
next **major compaction** of the region.

### TTL Applies By Cell Timestamp

HBase evaluates TTL against each cell's timestamp. Because OpenTSDB embeds the data point's
logical time in the row key **and** sets meaningful HBase cell timestamps, old time buckets
age out naturally. Verify behavior on a test table before relying on it in production.

### Tiered Retention With Rollups

A powerful pattern combines short raw retention with long rollup retention:

```
tsdb            (raw)      TTL = 30 days
tsdb-rollup-1h  (hourly)   TTL = 2 years
```

- Raw, high-resolution data is kept for a month for detailed debugging.
- Hourly rollups are kept for years for trends and capacity planning.
- Queries over old ranges use `rollupUsage: ROLLUP_FALLBACK` against the long-lived rollup
  table.

This gives long history at a fraction of full-resolution storage cost. (See the rollup
topic for generating the rollup data.)

### Reclaiming Space: Major Compaction

Setting a TTL does not instantly free disk; HBase removes expired cells during **major
compaction**. To reclaim space promptly after lowering a TTL:

```
hbase> major_compact 'tsdb'
```

Major compactions are I/O-intensive — run them off-peak or rely on the scheduled cadence.

### Pruning UIDs And Metadata

The `tsdb-uid`, `tsdb-meta`, and `tsdb-tree` tables are **not** governed by the data TTL.
Over time, UIDs for metrics/tags no longer in use linger:

- A UID mapping is small, but high churn (e.g., ephemeral tag values) can bloat `tsdb-uid`
  and risk approaching the 16M-per-type limit.
- Remove unused mappings deliberately with the `uid` CLI (2.2+):

```bash
tsdb uid delete tagv ephemeral_value_123
```

- The best defense is **never creating** unbounded tag values in the first place (bounded
  cardinality).

### Per-Metric / Per-Series Retention

OpenTSDB's TTL is **table-wide**, not per-metric. To apply different retention to different
data, route those metrics to **separate tables** (configure additional data tables) or
separate OpenTSDB instances, each with its own TTL. This adds operational complexity, so use
it only when retention requirements genuinely differ.

### Capacity Implications

Retention directly drives storage:

```
storage ≈ points/sec × retention_seconds × bytes_per_point_compressed
```

Lowering the TTL is the most direct lever on storage cost. Pair a modest raw TTL with
long-lived rollups to keep both cost and history under control.

### Verifying Retention

```bash
# Inspect the current TTL on the data family
echo "describe 'tsdb'" | hbase shell | grep -i ttl

# Confirm old data is gone after a major compaction
curl 'http://tsd:4242/api/query?start=2y-ago&end=1y-ago&m=avg:sys.cpu.user'
```

### Key Takeaways

- Retention = **HBase column-family TTL** on the `tsdb` table; OpenTSDB has no native policy.
- Expired cells are removed during **major compaction**, not instantly.
- Use **tiered retention** (short raw TTL + long rollup TTL) for cheap long history.
- TTL is **table-wide**; manage `tsdb-uid` separately and keep tag cardinality bounded.

### References

- HBase schema/TTL: https://opentsdb.net/docs/build/html/user_guide/backends/hbase.html
- Rollups: https://opentsdb.net/docs/build/html/user_guide/rollups.html
