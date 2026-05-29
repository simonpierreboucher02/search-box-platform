# SingleStore
## 9. High Availability, Security, and Monitoring

Running SingleStore in production means surviving node failures, protecting data and access, and observing the cluster continuously. This chapter covers **high availability & disaster recovery**, **security & RBAC**, and **monitoring**.

### High Availability (HA)

SingleStore achieves HA by storing data **redundantly across leaves** organized into **availability groups**. There are two redundancy modes:

- **Redundancy-1** — no extra online copies. A leaf failure takes its partitions offline until recovered. Suitable for dev or cost-sensitive non-critical workloads.
- **Redundancy-2** — every partition has a **master** and a **replica** on different leaves in separate availability groups. On leaf failure, the appropriate **replica is promoted to master** automatically, keeping databases online.

```sql
-- Inspect redundancy and group balance
SHOW REDUNDANCY;
SELECT * FROM information_schema.MV_NODES;
SELECT * FROM information_schema.DISTRIBUTED_PARTITIONS;  -- master/replica roles
```

Leaves are **paired across availability groups** so that the master and replica of any partition never share a host. When a failed leaf returns, the cluster re-replicates and rebalances.

In **Helios**, HA within a single availability zone is the default; **Multi-AZ** can be enabled to place each availability group in a separate cloud zone, surviving the loss of an entire zone.

### Disaster Recovery (DR) and Backups

```sql
-- Full backup to object storage
BACKUP DATABASE retail TO S3 's3://my-backups/retail/'
CONFIG '{ "region": "us-east-1" }'
CREDENTIALS '{ "aws_access_key_id": "...", "aws_secret_access_key": "..." }';

-- Restore
RESTORE DATABASE retail FROM S3 's3://my-backups/retail/2026-05-29/'
CONFIG '{ "region": "us-east-1" }'
CREDENTIALS '{ "aws_access_key_id": "...", "aws_secret_access_key": "..." }';
```

For cross-region DR, SingleStore supports **asynchronous replication** of a database to a secondary cluster (`REPLICATE DATABASE`), and incremental backups reduce backup cost/time. The **Bottomless** architecture (Helios and supported self-managed setups) continuously persists columnstore data to object storage, providing point-in-time recovery and fast compute re-provisioning.

### Security: Authentication and Encryption

- **Authentication**: native password auth, plus integrations such as **SAML / SSO**, **Kerberos/GSSAPI**, **PAM**, and **JWT** for Helios.
- **Encryption in transit**: TLS/SSL for client-server and node-to-node connections.
- **Encryption at rest**: supported (data files, backups); Helios encrypts at rest by default.

```sql
CREATE USER 'analyst'@'%' IDENTIFIED BY 'StrongPassw0rd!'
    REQUIRE SSL;
```

### Role-Based Access Control (RBAC)

SingleStore's RBAC model adds **roles** (collections of permissions) and **groups** (collections of users). Roles are granted to groups (or users), and users are placed into groups, simplifying access management at scale.

```sql
-- Create granular roles
CREATE ROLE 'r_read_retail';
CREATE ROLE 'r_write_retail';

GRANT SELECT ON retail.* TO ROLE 'r_read_retail';
GRANT INSERT, UPDATE, DELETE ON retail.* TO ROLE 'r_write_retail';

-- Group users and attach roles
CREATE GROUP 'g_analysts';
GRANT ROLE 'r_read_retail' TO 'g_analysts';

CREATE USER 'jdoe'@'%' IDENTIFIED BY '...';
GRANT GROUP 'g_analysts' TO 'jdoe';
```

RBAC best practices:

- **Least privilege**: define narrow roles; grant via groups, not directly to users.
- **Version-control your RBAC scripts** and load them as code; re-apply on all aggregators (where users connect).
- Avoid over-using the `root`/admin account; create purpose-specific users.
- Use **row-level security** patterns (views + functions) where finer isolation is needed.

### Auditing

SingleStore supports an **audit log** capturing connections and statements for compliance:

```sql
SET GLOBAL audit_log_level = 'ALL';   -- enable engine audit logging
```

Audit output can feed SIEM systems for security monitoring.

### Monitoring and Observability

SingleStore exposes rich live telemetry through the `information_schema` management views (the `MV_*` tables) and integrates with external tools.

```sql
-- Live workload: currently running queries
SELECT * FROM information_schema.MV_ACTIVITIES
ORDER BY cpu_time_ms DESC LIMIT 20;

-- Resource usage per node
SELECT * FROM information_schema.MV_NODES;

-- Memory by table
SELECT database_name, table_name, memory_use
FROM information_schema.TABLE_STATISTICS
ORDER BY memory_use DESC;

-- Query history / plan stats
SELECT * FROM information_schema.MV_QUERIES
ORDER BY total_elapsed_time DESC LIMIT 20;
```

Operational tooling:

- **SingleStore Studio** — web UI for cluster topology, query profiling, and health.
- **Native monitoring solution** — pipelines metrics into a monitoring database for historical dashboards.
- **Prometheus exporter** — SingleStore exposes a metrics endpoint; scrape it into Prometheus/Grafana.
- **Enhanced Query History** (9.x) — high-frequency event tracing with CPU/disk/network/lock time breakdowns to pinpoint expensive or failing queries.

```bash
# Scrape engine metrics into Prometheus
curl -s http://<host>:9104/cluster-metrics
```

### What to Watch

| Signal | Why |
|--------|-----|
| Memory use vs `maximum_memory` | OOM risk, especially rowstore + vector indexes |
| Partition/availability-group balance | skew or degraded redundancy after failover |
| Disk usage on leaves | columnstore growth, log growth |
| Long-running / queued queries (`MV_ACTIVITIES`) | concurrency / planning bottlenecks |
| Pipeline lag (`PIPELINES_BATCHES_SUMMARY`) | ingest falling behind |
| Replication lag (DR) | RPO risk |

### Key Takeaways

- **Redundancy-2** plus **availability groups** gives automatic failover by promoting replica partitions; **Multi-AZ** (Helios) survives zone loss.
- Protect data with **BACKUP/RESTORE to object storage**, async **`REPLICATE DATABASE`** for DR, and Bottomless point-in-time recovery.
- Secure access with **TLS in transit, encryption at rest, SSO/Kerberos/JWT auth**, and **RBAC** (roles + groups, least privilege, version-controlled).
- Observe via **`MV_*` management views**, **Studio**, the **Prometheus exporter**, and 9.x **Enhanced Query History**.
- Watch memory headroom, partition balance, disk, query queues, and pipeline/replication lag.
