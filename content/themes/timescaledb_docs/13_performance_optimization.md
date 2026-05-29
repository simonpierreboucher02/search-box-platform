# TimescaleDB
## 13. Performance Optimization

### A Layered Approach

Performance work spans four layers: **schema/chunking**, **queries/indexes**, **compression/aggregates**, and **server configuration**. Optimize in that order, schema mistakes are hardest to fix later.

### Right-Size Chunks

The chunk interval governs how much hot data sits in memory. Aim for the most recent uncompressed chunks (plus indexes) to fit in **~25% of RAM**. Too large → poor cache locality and slow inserts; too small → planning overhead.

```sql
SELECT set_chunk_time_interval('metrics', INTERVAL '1 day');
SELECT chunk_name,
       pg_size_pretty(total_bytes) AS size
FROM chunks_detailed_size('metrics')
ORDER BY total_bytes DESC LIMIT 10;
```

### Always Enable Chunk Exclusion

The biggest single win is filtering on time so the planner skips chunks. Keep predicates **sargable**: compare the raw time column to constants/intervals, never wrap it in a function.

```sql
-- Good: chunk exclusion works
WHERE time >= now() - INTERVAL '7 days'
-- Bad: defeats exclusion
WHERE date_trunc('day', time) = current_date
```

### Use Continuous Aggregates for Repeated Rollups

If a dashboard recomputes the same aggregation repeatedly, precompute it. Querying a CAGG turns a billion-row scan into a small indexed lookup. Stack hierarchical CAGGs for multiple granularities.

### Compress Cold Data

Compression both saves space and **speeds analytical scans** because columnar batches read only needed columns and skip via min/max metadata. Set `segmentby` to your filter column.

### Server Configuration

Start with `timescaledb-tune`, then verify the essentials:

```ini
shared_buffers           = 25% of RAM
effective_cache_size     = 50-75% of RAM
work_mem                 = (RAM * 0.25) / max_connections   # rough
maintenance_work_mem     = up to 2GB
max_worker_processes     = 2x cores or more
max_parallel_workers     = cores
timescaledb.max_background_workers = 8-16
```

### Parallelism

TimescaleDB benefits from PostgreSQL parallel query. Ensure enough workers and that large scans/aggregations parallelize:

```sql
SET max_parallel_workers_per_gather = 4;
EXPLAIN (ANALYZE) SELECT avg(value) FROM metrics WHERE time > now() - INTERVAL '30 days';
```

### Connection Pooling

Many short-lived connections waste memory and CPU. Put **PgBouncer** in front (transaction pooling) and keep `max_connections` modest.

### Autovacuum Tuning

High-ingest hypertables produce many dead tuples on updates; tune autovacuum to be more aggressive on hot tables. Append-only inserts mainly need vacuum for visibility map / freezing.

```sql
ALTER TABLE metrics SET (autovacuum_vacuum_scale_factor = 0.05);
```

### Diagnose With pg_stat_statements

```sql
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

SELECT query, calls, mean_exec_time, rows
FROM pg_stat_statements
ORDER BY mean_exec_time DESC
LIMIT 10;
```

### Common Bottlenecks and Fixes

| Symptom | Likely cause | Fix |
|---------|--------------|-----|
| Slow recent queries | No time filter | Add sargable time predicate |
| Slow inserts | Too many indexes / tiny batches | Trim indexes, batch writes |
| High memory use | Chunks too large | Reduce chunk interval |
| Dashboards slow | Repeated heavy rollups | Continuous aggregates |
| Disk filling | No compression/retention | Add columnstore + retention policies |
| Many idle conns | No pooling | PgBouncer |

### Key Takeaways

- Fix schema/chunking first; target ~25% of RAM for hot uncompressed chunks.
- Keep time predicates sargable so chunk exclusion fires.
- Precompute repeated rollups with continuous aggregates and compress cold data.
- Tune memory, parallelism, autovacuum, and add connection pooling.
- Use `pg_stat_statements` and `EXPLAIN ANALYZE` to find real bottlenecks.
