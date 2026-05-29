# YugabyteDB
## 9. Backups, Security & Monitoring

Operating YugabyteDB in production means protecting data (backups & DR), securing access (authentication, authorization, encryption, auditing), and observing the cluster (metrics, logs, alerts). This chapter covers all three.

### Backup & Restore

YugabyteDB offers two complementary approaches with different trade-offs.

#### 1. Logical Backups (ysql_dump / ysql_dumpall)

Export schema + data as SQL. Portable across versions, allows selective restore, compresses well, but slower for very large databases and consumes DB resources during the dump.

```bash
# Dump a single YSQL database
./bin/ysql_dump -h 10.0.0.1 -p 5433 -d shop -f shop_backup.sql

# Dump all databases + globals (roles, tablespaces)
./bin/ysql_dumpall -h 10.0.0.1 -p 5433 -f full_backup.sql

# Restore
./bin/ysqlsh -h 10.0.0.1 -p 5433 -d shop -f shop_backup.sql
```

For YCQL, use `ycqlsh ... COPY` or the snapshot approach below.

#### 2. Distributed Snapshots (yb-admin)

Physical snapshots are fast and low-impact (hard-link based) and ideal for large datasets. They must be restored to the **same or newer** YugabyteDB version. Snapshots can be exported to object storage (S3/GCS/Azure) for off-cluster durability.

```bash
# Create a snapshot of a YSQL database
yb-admin --master_addresses <masters> create_database_snapshot ysql.shop

# Create a snapshot of a YCQL keyspace
yb-admin --master_addresses <masters> create_keyspace_snapshot social

# List snapshots and their state
yb-admin --master_addresses <masters> list_snapshots

# Restore a snapshot by id
yb-admin --master_addresses <masters> restore_snapshot <snapshot_id>

# Export snapshot metadata for off-cluster storage
yb-admin --master_addresses <masters> export_snapshot <snapshot_id> shop.snapshot
```

> Note: full backup/restore orchestration (especially in YugabyteDB Anywhere) uses the **YB Controller** service to manage snapshot creation, upload, and restore. Schedule backups so they do **not** overlap with maintenance windows or cluster operations.

#### Point-in-Time Recovery (PITR)

PITR lets you restore a database/keyspace to a moment in the past (e.g., before an accidental `DROP`).

```bash
# Create a snapshot schedule with a retention window
yb-admin --master_addresses <masters> \
  create_snapshot_schedule 1440 4320 ysql.shop   # interval_min, retention_min, target

# Restore to a timestamp
yb-admin --master_addresses <masters> \
  restore_snapshot_schedule <schedule_id> <timestamp_or_relative>
```

### Security

#### Authentication

Enable password authentication and TLS. YSQL uses PostgreSQL-style `host-based authentication`; YCQL uses CQL roles.

```bash
# Start tservers with auth + TLS enabled
yb-tserver \
  --use_cassandra_authentication=true \
  --ysql_enable_auth=true \
  --use_node_to_node_encryption=true \
  --use_client_to_server_encryption=true \
  --certs_dir=/opt/yugabyte/certs \
  ...
```

```sql
-- YSQL: create a least-privilege login role
CREATE ROLE app LOGIN PASSWORD 'strong-secret';
GRANT CONNECT ON DATABASE shop TO app;
GRANT USAGE ON SCHEMA public TO app;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA public TO app;
```

#### Authorization (RBAC)

YugabyteDB provides **role-based access control**: privileges on resources are granted to roles, which represent users or groups. Grant the **minimum** privileges needed.

```sql
-- YSQL role hierarchy
CREATE ROLE readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO readonly;
GRANT readonly TO analyst;
```

```sql
-- YCQL roles and permissions
CREATE ROLE app WITH PASSWORD = 'secret' AND LOGIN = true;
GRANT SELECT ON KEYSPACE social TO app;
```

#### Encryption

- **Encryption in transit:** TLS for node-to-node and client-to-server (`use_node_to_node_encryption`, `use_client_to_server_encryption`).
- **Encryption at rest:** transparent disk encryption managed via `yb-admin`.
- **Column-level encryption:** use `pgcrypto` to encrypt sensitive columns.

```bash
# Enable encryption at rest (rotate keys with rotate_universe_key)
yb-admin --master_addresses <masters> add_universe_key_to_all_masters <key_id> <key_path>
yb-admin --master_addresses <masters> enable_encryption_in_memory
yb-admin --master_addresses <masters> rotate_universe_key <key_id>
```

```sql
-- Column-level encryption with pgcrypto
CREATE EXTENSION IF NOT EXISTS pgcrypto;
INSERT INTO secrets (id, val)
VALUES (1, pgp_sym_encrypt('card-number', 'encryption-key'));
SELECT pgp_sym_decrypt(val, 'encryption-key') FROM secrets WHERE id = 1;
```

#### Audit Logging

YSQL uses the PostgreSQL audit extension **pgaudit** for detailed session/object audit logs needed for compliance (financial, ISO, government).

```sql
CREATE EXTENSION IF NOT EXISTS pgaudit;
SET pgaudit.log = 'write, ddl';   -- log writes and DDL
```

YCQL supports audit logging via tserver flags (`ycql_enable_audit_log`, with category/keyspace filters).

### Monitoring & Observability

#### Built-in Metrics

Each process exposes metrics endpoints (Prometheus format) and web UIs:

- **YB-Master UI:** `http://<master>:7000` — tablet/leader distribution, table list, load.
- **YB-TServer UI:** `http://<tserver>:9000` — tablets, ops/sec, memory.
- **Prometheus metrics:** `http://<node>:7000/prometheus-metrics` and `:9000/prometheus-metrics`.

```yaml
# prometheus.yml scrape config
scrape_configs:
  - job_name: 'yugabytedb'
    metrics_path: /prometheus-metrics
    static_configs:
      - targets: ['10.0.0.1:7000','10.0.0.1:9000','10.0.0.2:9000','10.0.0.3:9000']
```

Visualize with **Grafana** (Yugabyte publishes dashboards). Watch key metrics: tablet leader balance, read/write latency (p99), Raft log lag, compaction backlog, memory/cache hit rate, and disk usage.

#### Query Performance

```sql
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
SELECT query, calls, mean_exec_time, rows
FROM pg_stat_statements
ORDER BY mean_exec_time DESC LIMIT 10;

-- Live activity
SELECT pid, state, query FROM pg_stat_activity WHERE state = 'active';
```

YugabyteDB also exposes a **system_platform** / `yb_*` set of catalog views and an **Active Session History (ASH)** for diagnosing latency.

#### Logs

Server logs live under each node's `--fs_data_dirs`/logs (or base_dir/logs for yugabyted). Ship them to your centralized logging stack (ELK, Loki) and alert on FATAL/leader-election storms.

### Operational Hygiene

- Test **restores** regularly — an untested backup is not a backup.
- Run **NTP/chrony**; clock skew alarms (`hybrid_clock` skew) should page.
- Alert on **under-replicated tablets**, leaderless tablets, and disk > 75%.
- Stagger backups and maintenance windows to avoid overlap.

### Key Takeaways

- Back up with **logical dumps** (`ysql_dump`, portable/selective) or fast **distributed snapshots** (`yb-admin create_*_snapshot`, exportable to object storage); enable **PITR** via snapshot schedules.
- Secure clusters with **TLS** (in transit), **encryption at rest** + `pgcrypto` (column-level), **RBAC** least-privilege roles, and **pgaudit/YCQL audit** logging.
- Monitor via the **master (7000)** and **tserver (9000)** UIs and **Prometheus metrics** endpoints, visualized in **Grafana**; track latency, leader balance, Raft lag, and disk.
- Use **pg_stat_statements**, `pg_stat_activity`, and **ASH** to diagnose slow queries.
- Practice operational hygiene: **test restores**, keep clocks synced, alert on under-replication and disk pressure.
