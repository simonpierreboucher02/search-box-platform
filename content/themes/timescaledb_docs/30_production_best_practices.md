# TimescaleDB
## 30. Production Best Practices

This capstone consolidates the operational, performance, and reliability practices that separate a prototype from a robust production TimescaleDB deployment.

### 1. Get the Data Model Right First

- Keep hypertables **narrow and compressible**; put metadata in relational join tables.
- Use **`TIMESTAMPTZ`** and compact numeric types.
- Include the time column in every unique/primary key.
- Decide wide vs narrow vs JSONB deliberately based on metric stability.

### 2. Size Chunks Correctly

Target recent uncompressed chunks (plus indexes) at **~25% of RAM**; aim for chunk sizes in the hundreds-of-MB-to-few-GB range. Revisit as ingest grows.

```sql
SELECT set_chunk_time_interval('metrics', INTERVAL '1 day');
```

Avoid over-partitioning: add a space dimension only for real concurrency or multi-disk I/O.

### 3. Define the Full Data Lifecycle

Every hypertable should have an intentional lifecycle: compress cold data, roll up via continuous aggregates, retain by tier.

```sql
ALTER TABLE metrics SET (
  timescaledb.compress,
  timescaledb.compress_segmentby = 'device_id',
  timescaledb.compress_orderby   = 'time DESC');
SELECT add_columnstore_policy('metrics', after => INTERVAL '7 days');
SELECT add_retention_policy('metrics', drop_after => INTERVAL '90 days');
```

Keep **source retention longer than CAGG refresh windows**.

### 4. Tune the Server

Run `timescaledb-tune`, then verify `shared_buffers` (~25% RAM), `effective_cache_size` (50–75%), `work_mem`, `maintenance_work_mem`, parallelism, and `timescaledb.max_background_workers` (sized to your number of policies).

### 5. Query Discipline

- Always filter on time with **sargable** predicates so chunk exclusion fires.
- Avoid `SELECT *` on wide/compressed tables.
- Precompute repeated rollups with continuous aggregates; enable real-time mode only where freshness demands it.
- Verify plans with `EXPLAIN (ANALYZE, BUFFERS)`.

### 6. Index Minimally and Deliberately

Prefer one composite `(entity, time DESC)` index over many; drop unused indexes; build large ones `CONCURRENTLY`. For compressed chunks, rely on `segmentby`/`orderby`, not B-trees.

### 7. High Availability and Backups

- Streaming replication with **Patroni + HAProxy** (or Tiger Cloud managed HA).
- **pgBackRest with WAL archiving** for incremental backups and PITR; wrap logical restores with `timescaledb_pre_restore`/`post_restore`.
- **Test restores and failover regularly.** Replication is not a backup.

### 8. Security Hardening

- Least-privilege roles (separate ingest/read/admin).
- `scram-sha-256` auth, `hostssl`, clients with `sslmode=verify-full`.
- RLS for multi-tenant isolation; encrypted volumes at rest; pgAudit for auditing.
- Never expose the database publicly; use firewall/VPC/allowlists.

### 9. Monitor Everything, Alert on Jobs

Track chunks, compression ratio, CAGG lag, **background job failures**, replication lag, cache hit ratio, disk usage, and slow queries (pg_stat_statements). A failing compression or retention job is the most common silent production incident.

```sql
SELECT job_id, proc_name, last_run_status, total_failures
FROM timescaledb_information.job_stats
JOIN timescaledb_information.jobs USING (job_id)
WHERE total_failures > 0 OR last_run_status <> 'Success';
```

### 10. Scale the Right Way

Multi-node is **deprecated/removed** (last in 2.13). Scale a single node with RAM/NVMe/cores, compression, CAGGs, and retention; add **read replicas** for read scaling and **Tiger Cloud tiered storage** for bottomless history. Use app-level sharding only for genuine extreme scale.

### 11. Stay Current on Versions

In 2026, target **PostgreSQL 16/17**; PG15 support ends mid-2026. Upgrade the extension deliberately:

```sql
ALTER EXTENSION timescaledb UPDATE;
```

Read the CHANGELOG and back up before upgrading.

### 12. Manage Ingestion for Throughput

Batch 1k–10k rows, use `COPY`/`timescaledb-parallel-copy` for bulk loads, pool connections with PgBouncer, and keep backfills into compressed chunks within maintenance windows.

### Production Readiness Checklist

| Area | Done when |
|------|-----------|
| Schema | Narrow, TZ-aware, correct keys |
| Chunks | Sized to ~25% RAM |
| Lifecycle | Compression + CAGG + retention configured |
| Config | `timescaledb-tune` applied and verified |
| Indexes | Minimal, composite, justified |
| HA/Backup | Replication + PITR, tested |
| Security | RBAC, TLS, RLS, encryption |
| Monitoring | Job/lag/disk alerts in place |
| Scaling plan | Vertical + replicas + tiering documented |
| Versions | PG16/17, upgrade process defined |

### Key Takeaways

- Production success rests on a clean data model, correct chunk sizing, and an intentional lifecycle.
- Automate compression, rollups, and retention, and monitor those jobs above all else.
- Run tested HA and PITR; harden with RBAC, TLS, RLS, and encryption.
- Scale vertically with compression, CAGGs, replicas, and Tiger Cloud tiering, multi-node is gone.
- Keep on PG16/17 and upgrade the extension deliberately with backups.
