# TimescaleDB
## 29. Troubleshooting and Common Pitfalls

### A Diagnostic Mindset

Most TimescaleDB issues fall into four buckets: **queries scanning too much**, **failed background jobs**, **runaway disk usage**, and **slow ingestion**. The `timescaledb_information` views plus `EXPLAIN` and standard PostgreSQL stats resolve nearly all of them.

### Pitfall 1: Queries Scan Every Chunk

**Symptom:** slow queries; `EXPLAIN` shows all chunks scanned.

**Causes & fixes:**

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT avg(value) FROM metrics WHERE time > now() - INTERVAL '1 day';
```

- Missing time predicate → add a sargable `WHERE time > ...`.
- Function-wrapped time column (`date_trunc(time) = ...`) defeats exclusion → compare the raw column.
- Non-immutable boundary the planner cannot fold → use constants/`now()`/intervals.

Look for a **ChunkAppend** node and only the expected chunks.

### Pitfall 2: Background Jobs Failing Silently

**Symptom:** disk fills (compression not running) or rollups stale (refresh failing).

```sql
SELECT job_id, proc_name, last_run_status,
       last_successful_finish, total_failures
FROM timescaledb_information.job_stats
JOIN timescaledb_information.jobs USING (job_id)
WHERE last_run_status <> 'Success' OR total_failures > 0;
```

**Fixes:** increase `timescaledb.max_background_workers`; check the PostgreSQL log for the job's error; run `CALL run_job(id)` to reproduce; verify permissions on the job's procedure.

### Pitfall 3: Disk Usage Growing

**Symptom:** volume filling despite policies.

- Compression policy not configured or failing → confirm with `hypertable_compression_stats`.
- No retention policy → add `add_retention_policy`.
- WAL accumulating (inactive replication slot) → check `pg_replication_slots`.
- Bloat from heavy updates/deletes → tune autovacuum; prefer `drop_chunks`.

```sql
SELECT slot_name, active, pg_size_pretty(
  pg_wal_lsn_diff(pg_current_wal_lsn(), restart_lsn)) AS retained_wal
FROM pg_replication_slots;
```

### Pitfall 4: Slow Inserts

- Single-row inserts → batch (1k–10k) and use `COPY`.
- Too many indexes → drop unused ones (`pg_stat_user_indexes.idx_scan = 0`).
- Chunks too large for RAM → reduce `set_chunk_time_interval`.
- Connection storm → add PgBouncer.

### Pitfall 5: Unique Constraint Errors

**Symptom:** "cannot create a unique index without the column ... (used in partitioning)".

**Fix:** include the time column in every unique/primary key on a hypertable.

```sql
ALTER TABLE metrics ADD PRIMARY KEY (device_id, time);
```

### Pitfall 6: Continuous Aggregate Shows Stale Data

- Real-time mode off → `SET (timescaledb.materialized_only = false)`.
- Refresh policy `end_offset` too large → reduce it.
- Refresh job failing → inspect job_stats.
- Source retention shorter than refresh window → raw data dropped before materialization; lengthen retention.

### Pitfall 7: Backfill Into Compressed Chunks Is Slow

Writes to compressed chunks decompress/recompress affected batches. For heavy backfill, do it in maintenance windows; consider decompressing the target chunks first, loading, then recompressing.

### Pitfall 8: Too Many Chunks

Tens of thousands of chunks slow planning. Increase the chunk interval for future data and drop/compress old chunks. Monitor:

```sql
SELECT hypertable_name, count(*) AS chunks
FROM timescaledb_information.chunks GROUP BY 1 ORDER BY 2 DESC;
```

### General Diagnostic Toolkit

```sql
SELECT * FROM timescaledb_information.hypertables;
SELECT * FROM hypertable_detailed_size('metrics');
SELECT * FROM pg_stat_activity WHERE state <> 'idle';
SELECT * FROM pg_stat_statements ORDER BY mean_exec_time DESC LIMIT 10;
```

### Key Takeaways

- Use `EXPLAIN` to confirm chunk exclusion; keep time predicates sargable.
- Monitor `job_stats` for failed policies, the top cause of silent disk/staleness issues.
- Watch inactive replication slots and bloat for unexplained disk growth.
- Batch/COPY inserts, trim indexes, and right-size chunks for ingest speed.
- Include the time column in unique keys; manage CAGG freshness and chunk count proactively.
