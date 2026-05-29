# TiDB
## 9. Backups, Security, Monitoring, and TiDB Cloud

Running TiDB in production means protecting data (backups), controlling access (security), seeing what is happening (monitoring), and optionally letting PingCAP run it for you (TiDB Cloud). This chapter covers all four.

### Backup and Restore with BR

**BR (Backup & Restore)** is the official distributed backup tool. It performs **snapshot (full) backups** and **point-in-time recovery (PITR)** via continuous **log backups**, writing to local disk, S3, GCS, or Azure Blob.

```bash
# Full snapshot backup of the whole cluster to S3
tiup br backup full \
  --pd "10.0.1.11:2379" \
  --storage "s3://my-bucket/backup-2026-05-29" \
  --ratelimit 128

# Database- or table-level backup
tiup br backup db --pd "10.0.1.11:2379" --db shop \
  --storage "s3://my-bucket/shop"

# Restore a full backup into a (new) cluster
tiup br restore full \
  --pd "10.0.1.11:2379" \
  --storage "s3://my-bucket/backup-2026-05-29"
```

For **point-in-time recovery**, run a continuous log backup alongside periodic snapshots, then restore to any timestamp in the retained window:

```bash
# Start continuous log backup
tiup br log start --task-name pitr \
  --pd "10.0.1.11:2379" \
  --storage "s3://my-bucket/log-backup"

# Restore snapshot + replay logs up to a chosen point in time
tiup br restore point \
  --pd "10.0.1.11:2379" \
  --full-backup-storage "s3://my-bucket/backup-2026-05-29" \
  --storage "s3://my-bucket/log-backup" \
  --restored-ts "2026-05-29 14:30:00+00:00"
```

TiDB 8.x added **client-side encryption** for backups. Always test restores regularly — an untested backup is not a backup.

### Logical Export/Import

For migrations or smaller datasets, use **Dumpling** (logical export) and **TiDB Lightning** (high-speed import):

```bash
tiup dumpling -u root -P 4000 -h 127.0.0.1 \
  --filetype sql -t 8 -o /tmp/export --database shop

tiup tidb-lightning -config lightning.toml   # bulk import into TiDB
```

### Security

**Authentication and users** — standard MySQL DCL, plus plugins:

```sql
CREATE USER 'app'@'%' IDENTIFIED BY 'StrongPassw0rd!';
GRANT SELECT, INSERT, UPDATE, DELETE ON shop.* TO 'app'@'%';
FLUSH PRIVILEGES;

-- Password complexity & expiry policies
SET GLOBAL validate_password.enable = ON;
ALTER USER 'app'@'%' PASSWORD EXPIRE INTERVAL 90 DAY;
```

TiDB supports **`caching_sha2_password`**, **LDAP**, **JWT**, and **TLS client-certificate** authentication.

**Encryption in transit** — enable TLS between clients and TiDB and between cluster components:

```yaml
# In topology / server_configs
server_configs:
  tidb:
    security.ssl-cert: "/etc/tidb/certs/server-cert.pem"
    security.ssl-key:  "/etc/tidb/certs/server-key.pem"
    security.ssl-ca:   "/etc/tidb/certs/ca.pem"
```

**Encryption at rest** — TiKV supports transparent data encryption (TDE) with AES, integrating with KMS:

```yaml
server_configs:
  tikv:
    security.encryption.data-encryption-method: "aes256-ctr"
```

**Access control** — TiDB implements MySQL privileges plus **role-based access control (RBAC)**:

```sql
CREATE ROLE 'readonly';
GRANT SELECT ON shop.* TO 'readonly';
GRANT 'readonly' TO 'analyst'@'%';
```

Additional features: **SQL auditing** (enterprise/cloud), **password reuse policy**, and **resource control / quotas** to isolate noisy tenants (`CREATE RESOURCE GROUP`).

### Monitoring

TiDB ships a full observability stack: **Prometheus** scrapes metrics, **Grafana** visualizes them, **Alertmanager** sends alerts, and the **TiDB Dashboard** (served by PD) provides built-in cluster insight.

Key Grafana dashboards (auto-deployed by TiUP):

| Dashboard | What it shows |
|-----------|---------------|
| **TiDB** | QPS, latency, connections, errors |
| **TiKV-Details** | Storage, Raft, coprocessor, scheduler, **Backup & Import** |
| **PD** | Region balance, leader counts, scheduling, TSO |
| **TiFlash-Summary** | Columnar replica sync, MPP, resource use |
| **Overview** | Cluster-wide health roll-up |

The **TiDB Dashboard** (`http://<pd>:2379/dashboard`) adds the **Key Visualizer** (hotspot heatmaps), **slow query** analysis, **SQL statement** analysis, cluster diagnostics, and a topology view.

Best practices: rotate Grafana/Prometheus credentials, alert on TiKV disk usage, store leader/Region imbalance, rising query latency, and failed backups (the **TiKV-Details → Backup & Import** panel and BR metrics). When adding new metrics after an upgrade, create a **new dashboard** rather than editing existing JSON.

```promql
# Example alert expression: a TiKV store nearly full
(tikv_store_size_bytes{type="used"} / tikv_store_size_bytes{type="capacity"}) > 0.8
```

### TiDB Cloud (Managed Service)

**TiDB Cloud** is PingCAP's fully managed DBaaS on AWS, Google Cloud, and Azure. It removes deployment, scaling, patching, and backup operations. Tiers:

- **TiDB Cloud Serverless / Starter / Essential** — auto-scaling, pay-per-use, ideal for variable or smaller workloads; includes built-in automated backups.
- **TiDB Cloud Dedicated** — isolated, dedicated nodes for predictable high-scale production; supports custom sizing, VPC peering/private link, and the **Prometheus integration** (GA since December 2025) plus Grafana for external monitoring.

Cloud highlights:

- Automated, scheduled **backups** with PITR; Serverless and Dedicated have different backup capabilities (Dedicated offers more control).
- Built-in monitoring; Dedicated clusters can export metrics to your own **Prometheus/Grafana**.
- Security: encryption at rest/in transit by default, IAM/SSO, audit logging, network isolation.
- One-click scaling and upgrades managed by PingCAP.

```bash
# TiDB Cloud also exposes a CLI/API; connect like any MySQL endpoint:
mysql --host gateway01.<region>.prod.aws.tidbcloud.com \
      --port 4000 -u '<user>' -p --ssl-mode=VERIFY_IDENTITY
```

### Key Takeaways

- Use **BR** for distributed full backups and **PITR** via continuous log backups to S3/GCS/Azure; enable **backup encryption** and test restores.
- Secure TiDB with **MySQL auth + RBAC**, **TLS in transit**, **TiKV TDE at rest**, password policies, and **resource groups** for tenant isolation.
- Monitor with the bundled **Prometheus + Grafana + Alertmanager** stack and the **TiDB Dashboard** (Key Visualizer, slow queries); alert on disk usage, imbalance, latency, and backup failures.
- **TiDB Cloud** offers **Serverless/Starter/Essential** (auto-scaling, pay-per-use) and **Dedicated** (isolated, high-scale) tiers with managed backups, security, and monitoring.
- Cloud Dedicated supports external **Prometheus integration (GA Dec 2025)** for your own observability pipeline.
