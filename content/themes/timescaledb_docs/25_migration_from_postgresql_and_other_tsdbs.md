# TimescaleDB
## 25. Migration From PostgreSQL and Other TSDBs

### Migration From Plain PostgreSQL

Because TimescaleDB *is* PostgreSQL, migrating an existing Postgres database is straightforward: install the extension, then convert large time-series tables into hypertables.

```sql
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- Convert an existing table in place, moving its rows into chunks
SELECT create_hypertable('events', by_range('time'),
       migrate_data => TRUE);
```

`migrate_data => TRUE` partitions existing rows into chunks. For very large tables this can be slow and lock-heavy; for those, create a fresh hypertable and copy data in time-ordered batches.

### Choosing a Migration Method

| Data size | Recommended method |
|-----------|--------------------|
| < 100 GB | `pg_dump` / `pg_restore` |
| > 100 GB or low-downtime | **Live migration** (logical replication) |
| Cannot stop writes | **Dual-write + backfill** |

### pg_dump / pg_restore Path

```bash
pg_dump -h source -U postgres -d app -Fc -f app.dump
```

On the target (extension preinstalled):

```sql
CREATE EXTENSION IF NOT EXISTS timescaledb;
SELECT timescaledb_pre_restore();
```
```bash
pg_restore -d app --no-owner app.dump
```
```sql
SELECT timescaledb_post_restore();
-- Then convert the relevant tables to hypertables
SELECT create_hypertable('events', by_range('time'), migrate_data => TRUE);
```

`pg_dump` takes only ACCESS SHARE locks, so it does not block reads/writes during the dump.

### Live Migration (Large / Low-Downtime)

Live migration uses `pg_dump`/`pg_restore` for the schema and **PostgreSQL logical decoding** (via tooling such as **pgcopydb**) to stream ongoing changes, then you cut over with minimal downtime. Practical guidance:

- Heavily written tables should have **primary keys** and minimal UPDATE/DELETE.
- Disable the **retention policy** on the source during migration so chunks are not dropped mid-copy.
- Provision enough connections (~6 source, ~12 target by default) and adequate RAM (e.g., 8 CPU / 32 GB) to avoid OOM.
- Convert tables to hypertables on the target, then let replication catch up before cutover.

### Dual-Write and Backfill

For zero-downtime where logical replication is impractical: have the application write to both the old DB and TimescaleDB, then backfill history in batches, finally switch reads to TimescaleDB.

### Migrating From InfluxDB

- Map measurements → tables, tags → indexed columns (or JSONB), fields → numeric columns, timestamps → `TIMESTAMPTZ`.
- Export via the Influx line-protocol/CSV and load with `COPY` / `timescaledb-parallel-copy`.
- Replace Flux/InfluxQL with SQL + `time_bucket`; downsampling tasks become continuous aggregates.

### Migrating From Prometheus

- Use Prometheus remote-write into TimescaleDB for ongoing data.
- Recording rules → continuous aggregates; PromQL `rate()` → `counter_agg(...).rate`.

### Migrating From Cassandra / MongoDB Time-Series

- Flatten documents/wide rows into a relational hypertable schema.
- Export to CSV and bulk-load with `COPY`.
- Recreate TTL behavior with retention policies and rollups with continuous aggregates.

### Post-Migration Checklist

1. Convert big tables to hypertables; choose chunk intervals.
2. Add `(entity, time DESC)` indexes.
3. Configure compression (`segmentby`/`orderby`) and a columnstore policy.
4. Recreate downsampling as continuous aggregates.
5. Set retention policies.
6. Validate row counts and spot-check aggregates against the source.
7. Re-point applications and monitor.

### Key Takeaways

- From PostgreSQL: install the extension and `create_hypertable(..., migrate_data => TRUE)`.
- Use `pg_dump`/restore under 100 GB; live migration (pgcopydb/logical decoding) for large/low-downtime moves.
- Always wrap logical restores with `timescaledb_pre_restore`/`post_restore` and disable source retention during migration.
- From InfluxDB/Prometheus/others: map the model to a relational schema, bulk-load with `COPY`, and rebuild rollups as continuous aggregates.
- Validate counts and aggregates before cutover.
