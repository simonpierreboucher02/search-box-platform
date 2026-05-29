# Apache Doris
## 9. High Availability, Security, and Monitoring

Running Apache Doris in production means designing for **fault tolerance**,
locking down **access**, and continuously **observing** cluster health. This
chapter covers FE/BE high availability, backup and recovery, authentication and
authorization, encryption, auditing, and Prometheus-based monitoring.

### High Availability

#### Frontend HA

Metadata lives on the FE, so FE HA is essential. FE roles (chapter 2):

- **Leader (Master)** — the single writable metadata node.
- **Followers** — synchronous metadata replicas that participate in election;
  if the Master fails, a Follower is elected automatically.
- **Observers** — asynchronous replicas that scale metadata reads but do not vote.

**Best practice:** deploy **3 Followers** (odd number for quorum) so the cluster
tolerates losing one FE. Add **Observers** to scale read/connection throughput —
do **not** keep adding Followers, since the Leader replicates the edit log
synchronously to all Followers, increasing write latency.

```sql
SHOW FRONTENDS\G       -- check IsMaster, Role, Alive, Join
```

#### Backend HA

Each tablet is stored with **multiple replicas** (default 3) across different BEs.
The quorum protocol keeps replicas consistent; if a BE goes down, the FE scheduler
**re-replicates** affected tablets onto healthy BEs to restore the replication
factor. Set replication per table:

```sql
PROPERTIES ("replication_num" = "3");
```

```sql
SHOW BACKENDS\G        -- Alive, TabletNum, errors
SHOW PROC '/cluster_health/tablet_health'\G   -- under/over-replicated tablets
```

For **multi-rack/zone** resilience, use resource tags / replica allocation to
spread replicas across failure domains.

### Backup and Recovery

Doris supports snapshot-based **BACKUP/RESTORE** to a remote **repository**
(object storage or HDFS).

```sql
-- Register a repository
CREATE REPOSITORY my_repo
WITH S3
ON LOCATION "s3://backup-bucket/doris"
PROPERTIES (
    "s3.endpoint"   = "s3.us-east-1.amazonaws.com",
    "s3.region"     = "us-east-1",
    "s3.access_key" = "AKIA...",
    "s3.secret_key" = "..."
);

-- Back up specific tables
BACKUP SNAPSHOT demo.snap_20260529
TO my_repo
ON (orders, users);

-- Restore into a database
RESTORE SNAPSHOT demo.snap_20260529
FROM my_repo
ON (orders)
PROPERTIES ("backup_timestamp" = "2026-05-29-10-00-00");

SHOW BACKUP\G
SHOW RESTORE\G
```

Also protect **FE metadata** by backing up the `doris-meta` directory and using
the built-in image/edit-log mechanism; recover a failed Master by promoting a
Follower.

### Security: Authentication

- **Native accounts** authenticate over the MySQL protocol with username/password.
- **LDAP** integration is supported for centralized user management.
- Doris can be configured to require **password complexity** and supports per-user
  **connection/resource limits**.

```sql
CREATE USER 'analyst'@'%' IDENTIFIED BY 'StrongPass!2026';
SET PASSWORD FOR 'root' = PASSWORD('rotate-me-regularly');

-- Restrict where a user may connect from
CREATE USER 'app'@'10.1.3.%' IDENTIFIED BY '...';
```

### Security: Authorization (RBAC)

Doris implements **role-based access control** with privileges at the
**global / catalog / database / table / column / row** levels.

```sql
-- Create a role and grant table privileges
CREATE ROLE bi_reader;
GRANT SELECT_PRIV ON internal.demo.* TO ROLE 'bi_reader';
GRANT 'bi_reader' TO 'analyst'@'%';

-- Direct grants
GRANT SELECT_PRIV, LOAD_PRIV ON internal.demo.orders TO 'app'@'10.1.3.%';

-- Inspect
SHOW GRANTS FOR 'analyst'@'%';
REVOKE LOAD_PRIV ON internal.demo.orders FROM 'app'@'10.1.3.%';
```

Doris also supports **column-level** and **row-level (policy-based)** access
control for fine-grained data governance, and **workload groups** to isolate
resource usage per tenant/user.

### Security: Encryption and Auditing

- **Transport encryption** — Enable **SSL/TLS** on the FE MySQL port and on
  internal RPC to protect data in transit.
- **At-rest** — Use disk/volume encryption on BE storage (or KMS on the object
  store in decoupled mode).
- **Audit log** — The **Audit Loader / audit plugin** records every query
  (user, SQL, scan rows, latency) into an internal table for compliance and for
  driving the audit dashboard.

```sql
SET global enable_audit_plugin = true;   -- where applicable
-- Audit data is queryable from the audit log table for review.
```

### Workload Isolation

Use **Workload Groups** to cap CPU, memory, and concurrency per group, preventing
one heavy user from starving others:

```sql
CREATE WORKLOAD GROUP etl PROPERTIES (
    "cpu_share"            = "20",
    "memory_limit"         = "30%",
    "max_concurrency"      = "10"
);
SET workload_group = 'etl';
```

In the **decoupled (3.0+)** mode, you can go further and physically isolate
workloads using **separate compute clusters** sharing the same data.

### Monitoring with Prometheus and Grafana

Every FE and BE exposes a **Prometheus-compatible** metrics endpoint:

```bash
curl http://fe_host:8030/metrics
curl http://be_host:8040/metrics
```

Wire it up:

```yaml
# prometheus.yml
scrape_configs:
  - job_name: 'doris_fe'
    metrics_path: '/metrics'
    static_configs:
      - targets: ['fe1:8030','fe2:8030','fe3:8030']
  - job_name: 'doris_be'
    metrics_path: '/metrics'
    static_configs:
      - targets: ['be1:8040','be2:8040','be3:8040']
```

Prometheus **pulls** metrics, stores them as time-series, and **Alertmanager**
fires alerts (email/SMS/webhook) on thresholds. Official **Grafana dashboards**
visualize FE/BE health, QPS, query latency, compaction, and resource usage.

#### Key Metrics and Alerts

| Area | Watch for |
|------|-----------|
| **FE** | Master availability, edit-log lag, RPC/connection counts, query latency |
| **BE** | Alive status, CPU/mem, disk usage, compaction score, scan bytes |
| **Tablets** | Unhealthy/under-replicated tablet count, "too many versions" |
| **Loads** | Routine Load lag, failed load transactions |
| **Queries** | p99 latency, slow-query count, query failures |

Useful operational SQL alongside metrics:

```sql
SHOW PROC '/statistic';                 -- cluster-wide tablet/replica stats
SHOW PROC '/current_queries';           -- live queries
SHOW PROCESSLIST;                       -- connections + running SQL
ADMIN SHOW REPLICA STATUS FROM orders;  -- replica health for a table
```

### Operational Best Practices

- Run **3 Followers** + Observers; never run a single FE in production.
- Keep **`replication_num = 3`** and spread replicas across failure domains.
- Schedule regular **BACKUP** to object storage and test **RESTORE**.
- Enforce **RBAC least privilege**, rotate passwords, enable **TLS**, and turn on
  the **audit log**.
- Stand up **Prometheus + Alertmanager + Grafana** before going live and alert on
  Master availability, unhealthy tablets, and Routine Load lag.

### Key Takeaways

- **FE HA** = 3 Followers (quorum) + Observers (read scaling); a Follower is
  auto-elected if the Master fails.
- **BE HA** comes from **multi-replica tablets** (default 3) with automatic
  re-replication; protect data with **BACKUP/RESTORE** to object storage/HDFS.
- Security spans **authentication** (native/LDAP), **RBAC** down to column/row
  level, **TLS** encryption, **workload groups**, and an **audit log**.
- Every FE/BE exposes a **Prometheus** endpoint; pair with **Alertmanager** and
  **Grafana**, and alert on Master availability, unhealthy/under-replicated
  tablets, and load lag.
- Use **workload groups** (or **separate compute clusters** in decoupled mode) to
  isolate tenants and prevent resource starvation.
