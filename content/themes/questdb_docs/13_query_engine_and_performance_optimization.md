# QuestDB
## 13. Query Engine And Performance Optimization

QuestDB's query engine is built for low-latency analytics: a **vectorized, JIT-compiled** executor that operates on columnar **page frames** with **SIMD**, fed by aggressive **partition and column pruning**. This section explains how to read query plans and write fast queries.

### How The Engine Executes

1. **Parse & plan**: SQL is parsed and a plan is built (the custom SQL parser).
2. **Pruning**: time filters prune partitions; projection prunes columns to only those read.
3. **Page frames**: columnar data is processed in chunks (page frames) that fit cache-friendly windows.
4. **Vectorized ops**: aggregations and arithmetic use **SIMD** instructions across many values per cycle.
5. **JIT filters**: `WHERE` predicates are compiled to native machine code at runtime (now including **ARM64**).

### Reading EXPLAIN

```sql
EXPLAIN SELECT symbol, avg(price)
FROM trades
WHERE ts IN '2026-05-29' AND symbol = 'BTC-USD'
SAMPLE BY 1h;
```

Look for:

- **Interval scan / partition pruning**: confirms only relevant partitions are read.
- **Index scan**: appears when an indexed symbol filter is used.
- **Async JIT filter**: shows the predicate was JIT-compiled.
- **Sample by / group by** operators and parallelization.

### Optimization Techniques

#### 1. Always Filter By Time

Time filters on the designated timestamp enable partition pruning—the single biggest win:

```sql
-- Good: prunes to one day
SELECT count() FROM trades WHERE ts IN '2026-05-29';

-- Bad: full scan
SELECT count() FROM trades WHERE extract(day FROM ts) = 29;
```

Use the native interval forms (`ts IN '2026-05'`, `BETWEEN`, `ts > dateadd(...)`) rather than wrapping `ts` in functions, which defeats pruning.

#### 2. Project Only Needed Columns

Because storage is columnar, `SELECT price, ts` reads far less than `SELECT *`. Avoid `SELECT *` in hot paths.

#### 3. Use Indexed Symbols For Selective Filters

```sql
SELECT * FROM trades WHERE symbol = 'BTC-USD' AND ts IN '2026-05-29';
```

An index on `symbol` turns this into an index scan within the pruned partition.

#### 4. Prefer LATEST ON Over GROUP BY For Current State

```sql
-- Efficient backward scan
SELECT * FROM sensors LATEST ON ts PARTITION BY sensor_id;
```

#### 5. Downsample Before Joining/Windowing

Reduce row counts early with `SAMPLE BY`, then run heavier operators on the smaller result.

#### 6. Use Approximate Aggregates At Scale

`approx_count_distinct()` and `approx_percentile()` use bounded memory and are far faster on high-cardinality data than exact versions.

#### 7. Materialized Views For Repeated Aggregations

Pre-compute common rollups (next topic on lifecycle covers them) so dashboards read pre-aggregated data instead of recomputing.

### Parallelism Configuration

```ini
# Shared worker pool drives query parallelism
shared.worker.count=8

# Page frame sizing affects parallel scan granularity
cairo.page.frame.shard.count=4
cairo.page.frame.reduce.queue.capacity=64
```

QuestDB parallelizes scans and aggregations across worker threads. Size `shared.worker.count` to available cores, leaving headroom for ingestion/apply.

### JIT Compilation Settings

```ini
# Enable JIT compilation of filters (default on; supports x86 + ARM64)
cairo.sql.jit.mode=on
```

JIT shines on numeric predicates over large scans; it is automatically bypassed for unsupported expressions.

### Common Anti-Patterns

| Anti-pattern | Fix |
|--------------|-----|
| `WHERE func(ts) = ...` | Use raw `ts` interval filters |
| `SELECT *` in hot queries | Project needed columns |
| `GROUP BY` for latest-per-key | Use `LATEST ON` |
| Exact `count(distinct)` on huge cardinality | `approx_count_distinct()` |
| Joining raw high-volume tables | Downsample first, or use `ASOF` with `TOLERANCE` |

### Measuring Performance

- Run `EXPLAIN` to confirm pruning/JIT.
- The Web Console reports execution time per query.
- Prometheus metrics (port 9003) expose query latency and engine stats.

### Key Takeaways

- The engine is **vectorized + JIT** over columnar **page frames**; pruning is the biggest lever.
- **Filter by time** with native interval syntax and **project only needed columns**.
- Use **indexed symbols** for selective filters and **LATEST ON** for current state.
- Downsample early, use **approximate aggregates** at scale, and pre-compute with materialized views.
- Verify with `EXPLAIN`; size `shared.worker.count` to cores.
