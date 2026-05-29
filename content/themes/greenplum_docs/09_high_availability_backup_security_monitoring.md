# Greenplum
## 9. High Availability, Backups, Security, and Monitoring

A production warehouse must survive hardware failure, recover from disasters, control access, and surface problems before users do. This chapter covers Greenplum's **fault tolerance** (mirrors and standby coordinator), **backup/restore** (gpbackup/gprestore), **security** (auth, roles, encryption), and **monitoring**.

### Fault Tolerance Overview

Greenplum protects against two failure domains:

| Component | Protection | Mechanism |
|-----------|------------|-----------|
| **Segment** | Mirror segment on another host | WAL-based file replication |
| **Coordinator** | Standby coordinator host | WAL streaming replication |

### Segment Mirroring

Each **primary segment** can have a **mirror** on a *different host*. The mirror stays current via WAL replication. If a primary fails, Greenplum automatically **fails over** to its mirror, which becomes the acting primary; the cluster keeps running (in a degraded, unbalanced state).

```sql
-- Check whether segments are in their preferred role; mirrors may be 'acting primary'
SELECT content, role, preferred_role, mode, status
FROM gp_segment_configuration ORDER BY content, role;
```

```bash
gpstate -e        # show segments not in preferred role + failed mirrors
gpstate -m        # mirror status detail
```

After repairing the host, recover and rebalance:

```bash
gprecoverseg          # resync down mirrors from their primaries (incremental)
gprecoverseg -F       # full recovery (rebuild mirror from scratch)
gprecoverseg -r       # rebalance: return segments to preferred primary/mirror roles
```

### Standby Coordinator

The **standby coordinator** mirrors the coordinator's catalog via WAL streaming. If the primary coordinator fails, promote the standby.

```bash
# Add a standby coordinator (if not done at init)
gpinitstandby -s smdw

# Promote the standby when the primary coordinator is lost
gpactivatestandby -d $COORDINATOR_DATA_DIRECTORY

# Check standby sync state
gpstate -f
```

The standby reconstructs the coordinator state from replicated WAL up to the last committed transaction.

### Backup and Restore: gpbackup / gprestore

**`gpbackup`** and **`gprestore`** are parallel **Go** utilities. `gpbackup` directs each segment to dump its data via `COPY ... ON SEGMENT` into compressed files in parallel; `gprestore` reloads them in parallel. By default a backup includes the database objects plus global system objects.

```bash
# Full parallel backup of a database with compression
gpbackup --dbname analytics --backup-dir /backups --compression-type zstd

# Metadata-only (schema) backup
gpbackup --dbname analytics --metadata-only --backup-dir /backups

# Back up specific schemas / tables
gpbackup --dbname analytics --include-schema sales_mart --backup-dir /backups

# Incremental backup (only changed AO/CO data since last backup)
gpbackup --dbname analytics --incremental --leaf-partition-data --backup-dir /backups
```

```bash
# Restore using the timestamp printed by gpbackup
gprestore --timestamp 20260529103000 --backup-dir /backups --create-db

# Restore into a different database, including global objects
gprestore --timestamp 20260529103000 --backup-dir /backups \
          --redirect-db analytics_restore --with-globals
```

**Storage plugins** stream backups directly to object storage (S3, etc.) instead of local disk:

```bash
gpbackup --dbname analytics --plugin-config /home/gpadmin/s3_plugin.yaml
```

> Schedule regular **full + incremental** backups, store them off-cluster, and periodically **test restores** — an untested backup is not a backup.

### Security: Authentication

Greenplum uses PostgreSQL's **`pg_hba.conf`** (in the coordinator data directory) to control who connects, from where, and how.

```text
# COORDINATOR_DATA_DIRECTORY/pg_hba.conf
hostssl  analytics   bi_user   10.0.5.0/24   scram-sha-256
host     all         all       10.0.0.0/24   md5
local    all         gpadmin                 ident
```

```bash
gpstop -u    # reload pg_hba.conf and config without downtime
```

Prefer **`scram-sha-256`** over `md5`; integrate with **LDAP/Kerberos (GSSAPI)** for enterprise SSO.

### Security: Roles and Privileges

```sql
-- Least-privilege roles
CREATE ROLE bi_read NOLOGIN;
GRANT USAGE ON SCHEMA sales_mart TO bi_read;
GRANT SELECT ON ALL TABLES IN SCHEMA sales_mart TO bi_read;
ALTER DEFAULT PRIVILEGES IN SCHEMA sales_mart
  GRANT SELECT ON TABLES TO bi_read;

CREATE ROLE alice LOGIN PASSWORD 'xxx' IN ROLE bi_read;

-- Row-level security (PostgreSQL feature, available in GP7)
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
CREATE POLICY region_policy ON sales
  USING (region = current_setting('app.region'));
```

### Security: Encryption

- **In transit:** enable SSL/TLS on the coordinator (`ssl = on`, `hostssl` rules) and use **`gpfdists`** for encrypted parallel loads.
- **At rest:** use OS/filesystem or block-device encryption (e.g., LUKS) on data volumes; column-level encryption via `pgcrypto`.

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
SELECT pgp_sym_encrypt('PII value', 'key');     -- column-level encryption
```

### Monitoring

The **`gp_toolkit`** schema is the built-in monitoring toolbox; combine it with system views and OS metrics.

```sql
-- Active queries and waits
SELECT pid, usename, state, query_start, wait_event_type, query
FROM pg_stat_activity WHERE state <> 'idle' ORDER BY query_start;

-- Cluster + segment health
SELECT * FROM gp_segment_configuration;
SELECT * FROM gp_toolkit.gp_resgroup_status;

-- Disk usage per segment / skew / bloat
SELECT * FROM gp_toolkit.gp_disk_free;
SELECT * FROM gp_toolkit.gp_bloat_diag;
SELECT * FROM gp_toolkit.gp_skew_coefficients;

-- Long-running locks / blocking
SELECT * FROM pg_locks WHERE NOT granted;
```

```bash
gpstate          # quick cluster summary
gpstate -s       # detailed per-segment state
gpcheckcat -O    # check catalog consistency (read-only)
```

For dashboards, scrape these views with Prometheus/Grafana exporters or use the commercial **VMware Greenplum Command Center**.

### Cancelling and Controlling Sessions

```sql
SELECT pg_cancel_backend(pid);      -- cancel a running query
SELECT pg_terminate_backend(pid);   -- terminate a session
```

### Key Takeaways

- **Segment mirrors** (on other hosts) and a **standby coordinator** provide automatic failover; recover/rebalance with **`gprecoverseg`** and promote with **`gpactivatestandby`**.
- **`gpbackup`/`gprestore`** perform **parallel, compressible, incremental** backups (with S3 plugins); always store off-cluster and **test restores**.
- Secure access via **`pg_hba.conf`** (prefer `scram-sha-256`, LDAP/Kerberos), least-privilege **roles**, **row-level security**, **TLS** in transit, and encryption at rest.
- **`gp_toolkit`** plus `pg_stat_activity`, `gpstate`, and `gpcheckcat` are the core monitoring tools; watch **health, disk, skew, bloat, and locks**.
- Build a routine: monitor continuously, back up regularly, and rehearse failover and restore before you need them.
