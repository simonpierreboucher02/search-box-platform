# TimescaleDB
## 17. Backup and Restore

### Backup Options

Because TimescaleDB is PostgreSQL, you use standard PostgreSQL backup tools, with a few TimescaleDB-specific considerations around chunks and the extension.

| Tool | Type | Best for |
|------|------|----------|
| `pg_dump` / `pg_restore` | Logical | Small/medium DBs, migrations |
| `pg_basebackup` | Physical | Full cluster snapshot |
| **pgBackRest** | Physical + PITR | Production, large DBs |
| WAL archiving | Continuous | Point-in-time recovery |
| Tiger Cloud backups | Managed | No-ops, automated PITR |

### Logical Backup With pg_dump

`pg_dump` works on a TimescaleDB database; it dumps the hypertable definitions and all chunk data. Restore on a target that has the TimescaleDB extension available.

```bash
pg_dump -h localhost -U postgres -d tsdb -Fc -f tsdb.dump
```

Restore:

```bash
# Create the DB and extension first
psql -c "CREATE DATABASE tsdb;"
psql -d tsdb -c "CREATE EXTENSION IF NOT EXISTS timescaledb;"

# Restore; timescaledb_pre_restore/post_restore guard the process
psql -d tsdb -c "SELECT timescaledb_pre_restore();"
pg_restore -d tsdb --no-owner tsdb.dump
psql -d tsdb -c "SELECT timescaledb_post_restore();"
```

The **`timescaledb_pre_restore()`** and **`timescaledb_post_restore()`** functions temporarily disable background jobs and internal triggers so the restore loads cleanly, then re-enable them. Use them whenever restoring a logical dump.

### Physical Backup With pg_basebackup

```bash
pg_basebackup -h localhost -U replicator \
  -D /backup/base -Ft -z -P -X stream
```

Physical backups capture the entire cluster byte-for-byte; the extension and all chunks come along automatically. Restore by copying the base backup into a fresh data directory and replaying WAL.

### Point-in-Time Recovery (PITR)

Combine a base backup with continuous **WAL archiving** to recover to any moment, the gold standard for production.

```ini
# postgresql.conf
archive_mode = on
archive_command = 'pgbackrest --stanza=tsdb archive-push %p'
```

Restore to a target time:

```ini
# recovery settings
restore_command = 'pgbackrest --stanza=tsdb archive-get %f "%p"'
recovery_target_time = '2026-05-29 14:30:00+00'
```

### pgBackRest (Recommended for Production)

pgBackRest provides parallel, compressed, incremental physical backups with built-in PITR and retention.

```ini
# pgbackrest.conf
[tsdb]
pg1-path=/var/lib/postgresql/data
[global]
repo1-path=/var/lib/pgbackrest
repo1-retention-full=2
start-fast=y
```

```bash
pgbackrest --stanza=tsdb --type=full backup
pgbackrest --stanza=tsdb --type=incr backup
pgbackrest --stanza=tsdb restore
```

### Backing Up Continuous Aggregates and Policies

Logical dumps include CAGG definitions and policy/job configuration. After a logical restore, verify jobs are present and re-enabled:

```sql
SELECT * FROM timescaledb_information.jobs;
SELECT * FROM timescaledb_information.continuous_aggregates;
```

### Best Practices

- Prefer **physical backups + WAL archiving (PITR)** for production; logical dumps for migrations and small DBs.
- Always wrap logical restores with `timescaledb_pre_restore()`/`timescaledb_post_restore()`.
- Match TimescaleDB and PostgreSQL versions (or newer) on the restore target.
- Store backups off-host; test restores regularly, an untested backup is not a backup.
- On Tiger Cloud, backups and PITR are automated.

### Key Takeaways

- Use standard PostgreSQL tooling; production favors pgBackRest with WAL archiving for PITR.
- Wrap logical restores in `timescaledb_pre_restore()` / `timescaledb_post_restore()`.
- The extension must exist on the restore target before loading data.
- Verify jobs, CAGGs, and policies after restore.
- Test restores on a schedule.
