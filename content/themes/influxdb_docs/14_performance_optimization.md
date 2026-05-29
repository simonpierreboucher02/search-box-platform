# InfluxDB
## 14. Performance Optimization

### Three Levers: Write, Storage, Query

Performance in InfluxDB comes down to optimizing three areas: how you **write**, how data is **stored/compacted**, and how you **query**. This chapter focuses on InfluxDB 3 with notes for earlier versions.

### Write-Path Optimization

**1. Batch aggressively.** One point per request is the most common performance mistake. Send thousands of lines per write.

```
# Good: many lines in one request (5k–10k typical)
cpu,host=a usage=0.40 1700000000000000000
cpu,host=a usage=0.42 1700000001000000000
...
```

**2. Compress request bodies.** Use gzip (`Content-Encoding: gzip`) for large payloads to cut network cost.

**3. Sort lines by series and time.** Pre-sorted input compresses better and reduces compaction work.

**4. Use appropriate precision.** Don't claim nanosecond precision for second-resolution data; coarser precision compresses better.

**5. Tune durability.** `no_sync=true` raises throughput at the cost of WAL fsync acknowledgment — acceptable for tolerant metric streams.

### Schema Optimization

**6. Keep schemas narrow.** In v3, the binding constraint is **column count**, not cardinality. Avoid unbounded **keys**; put variety in tag **values**.

**7. Choose tags vs. fields deliberately.** Filter/group dimensions → tags; aggregated measurements → fields.

**8. In legacy TSM, bound cardinality.** Never tag with unbounded identifiers.

### Storage and Compaction Optimization

**9. Let compaction work.** The Compactor merges small Parquet files into larger ones, improving compression and query speed. In Enterprise, isolate compaction on a **dedicated compactor node** to avoid contention.

**10. Use fast storage for the WAL.** Provision NVMe/SSD for the WAL directory; latency here gates write acknowledgment.

**11. Choose the right object store.** Co-locate compute and object storage (same region/zone) to minimize read latency for queries that hit Parquet.

### Query Optimization

**12. Always bound time.** A time predicate lets the engine prune partitions and Parquet files — the single highest-impact query optimization.

```sql
-- Good: bounded
SELECT mean(temp) FROM home
WHERE time >= now() - INTERVAL '1 hour' GROUP BY room;
```

**13. Project only needed columns.** Avoid `SELECT *`; columnar storage rewards reading fewer columns.

**14. Push tag predicates.** Filtering on tags helps skip partitions/row groups.

**15. Use `date_bin` for windowing** rather than pulling raw data and bucketing client-side.

**16. Query downsampled tables for long ranges.** Don't scan months of raw data for a dashboard; query pre-aggregated tables.

### Memory and Concurrency

- The ingester buffers in Arrow — size **RAM** for your write rate and buffer-flush interval.
- Queries are **vectorized and parallel**; more **CPU cores** improve query throughput.
- In Enterprise, separate **ingest**, **query**, and **compact** workloads onto different nodes to prevent resource contention.

### Benchmarking and Measuring

```sql
-- Inspect a query plan (DataFusion EXPLAIN)
EXPLAIN SELECT mean(temp) FROM home
WHERE time >= now() - INTERVAL '1 hour' GROUP BY room;

-- EXPLAIN ANALYZE shows actual execution metrics
EXPLAIN ANALYZE SELECT mean(temp) FROM home
WHERE time >= now() - INTERVAL '1 hour' GROUP BY room;
```

`EXPLAIN` reveals whether file pruning and predicate pushdown are happening. Look for the number of Parquet files scanned dropping as your time bound tightens.

### Common Performance Pitfalls

| Pitfall | Fix |
|---------|-----|
| Unbounded time queries | Always add `WHERE time >= ...` |
| `SELECT *` on wide tables | Project specific columns |
| One-point writes | Batch thousands per request |
| Scanning raw data for dashboards | Query downsampled tables |
| Compaction contention | Dedicated compactor node (Enterprise) |
| Slow object store | Co-locate region; use fast storage class |
| Wide schemas (too many columns) | Redesign to push variety into tag values |

### Caching (Enterprise)

InfluxDB 3 Enterprise offers in-memory caches (such as a **Last Value Cache** and **Distinct Value Cache**) that accelerate common real-time queries (most-recent value per series, distinct tag values) without scanning Parquet.

```bash
# Example: create a last-value cache for a table
influxdb3 create last_cache --database sensors --table home --count 1 home_last
```

### Key Takeaways

- Optimize across **write** (batch, compress, sort), **storage** (compaction, fast WAL, co-located object store), and **query** (bound time, project columns) paths.
- **Bounding time** and **projecting columns** are the two highest-impact query optimizations.
- Use **`EXPLAIN`/`EXPLAIN ANALYZE`** to confirm pruning and pushdown.
- In Enterprise, isolate ingest/query/compact workloads and leverage value caches for real-time reads.
