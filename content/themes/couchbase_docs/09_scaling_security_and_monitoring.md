# Couchbase
## 9. Scaling, Security & Monitoring

Running Couchbase reliably means scaling the right service at the right time, locking down access with **RBAC and TLS**, and watching the metrics that predict trouble. This chapter covers all three operational pillars.

### Scaling

Couchbase scales **horizontally** by adding nodes and **independently per service** via Multi-Dimensional Scaling (MDS).

**Scale-out workflow (online, no downtime):**

```bash
# Add a Query+Index node and rebalance
couchbase-cli server-add -c localhost:8091 -u Administrator -p password \
  --server-add 10.0.0.9:8091 \
  --server-add-username Administrator --server-add-password password \
  --services query,index

couchbase-cli rebalance -c localhost:8091 -u Administrator -p password
```

**Scaling guidance by symptom:**

| Symptom | Likely bottleneck | Action |
|---------|-------------------|--------|
| Low cache residency / high disk fetches | Data RAM | Add Data nodes or RAM |
| Slow queries, high Query CPU | Query Service | Add Query nodes |
| Slow index scans, index lag | Index Service | Add Index nodes; partition/replicate indexes |
| FTS latency | Search Service | Add Search nodes; add index partitions |
| Heavy analytical jobs slowing OLTP | Analytics | Run Analytics on its own nodes |

**Capella** auto-handles much of this; you review the metrics dashboard and scale the cluster to match workload/dataset growth.

### Durability, Replicas & Auto-Failover (Resilience at Scale)

- Set **1–3 replicas** per bucket; place them in different **server groups** (racks/AZs).
- Enable **auto-failover** so a replica is promoted automatically on node loss.
- Use **durability levels** (`MAJORITY`, `PERSIST_TO_MAJORITY`) for write guarantees.

```bash
couchbase-cli setting-autofailover -c localhost:8091 -u Administrator -p password \
  --enable-auto-failover 1 --auto-failover-timeout 30 \
  --max-failovers 2
```

### Security: Authentication

- **Local users** with passwords, or external auth via **LDAP / Active Directory**, **SAML**, and **x.509 certificates**.
- **Capella**: enable **Multi-Factor Authentication (MFA)**; manage credentials and IP allowlists.
- **TLS 1.2+ everywhere** — Capella enforces encryption in transit and it cannot be disabled.

### Security: Role-Based Access Control (RBAC)

Couchbase associates users with **roles** that grant system-defined privileges. RBAC is enforceable down to the **scope and collection** level—essential for multi-tenant least privilege.

```bash
# Create an application user limited to read/write on one bucket
couchbase-cli user-manage -c localhost:8091 -u Administrator -p password \
  --set --rbac-username app_svc --rbac-password 's3cret' \
  --auth-domain local \
  --roles 'data_reader[app_data],data_writer[app_data],query_select[app_data]'
```

**Common built-in roles:** `data_reader`, `data_writer`, `query_select`, `query_update`, `query_insert`, `query_delete`, `query_manage_index`, `bucket_admin`, `cluster_admin`, `ro_admin`, `security_admin`, `fts_admin`.

Scope/collection-scoped grant in SQL++:

```sql
GRANT data_reader ON app_data.tenant_acme TO app_svc;
```

### Security: Encryption & Auditing

- **Encryption in transit:** TLS for client↔cluster, intra-cluster, and XDCR.
- **Encryption at rest:** OS/volume-level or Capella-managed encryption for stored data.
- **Auditing:** enable the audit log to record management and (optionally) data-access events—proving system tasks are performed appropriately.

```bash
couchbase-cli setting-audit -c localhost:8091 -u Administrator -p password \
  --set --audit-enabled 1 --audit-log-rotate-interval 86400
```

### Security Hardening Checklist

1. Change all default credentials; enforce strong password policies (or use LDAP/AD/SAML).
2. Enable **MFA** (Capella) for admin access.
3. Apply **least-privilege RBAC** at scope/collection granularity—one credential per app/tenant.
4. Enforce **TLS** on all connections; rotate certificates.
5. Restrict network exposure with **IP allowlists / private endpoints / VPC peering**.
6. Enable **auditing** and ship logs to your SIEM.
7. Turn on **at-rest encryption**.

### Monitoring

Couchbase exposes metrics via the Web Console, REST `/pools`, the **Prometheus-format metrics endpoint**, and system keyspaces.

**Metrics that matter:**

| Metric | What it signals |
|--------|-----------------|
| **Resident ratio (% docs in RAM)** | Below ~10–20% → reads hit disk; add RAM/nodes |
| **Cache miss ratio** | High → working set exceeds memory |
| **Ops/sec & latency (KV)** | Throughput and tail latency health |
| **Disk write queue length** | Persistence falling behind writes |
| **DCP replication lag** | Replica/XDCR/index catch-up |
| **Index fragmentation / scan latency** | Index health; trigger compaction |
| **Query latency / errors** | Query Service load |
| **CPU / RAM / disk per node** | Capacity headroom |

**Prometheus-compatible scrape:**

```bash
curl -u Administrator:password http://localhost:8091/metrics
```

**Health and stats via REST / CLI:**

```bash
couchbase-cli server-info -c localhost:8091 -u Administrator -p password
couchbase-cli bucket-list -c localhost:8091 -u Administrator -p password

# Per-bucket stats
curl -u Administrator:password \
  "http://localhost:8091/pools/default/buckets/app_data/stats"
```

**Slow-query and request monitoring (SQL++):**

```sql
SELECT statement, elapsedTime, resultCount
FROM system:completed_requests
ORDER BY elapsedTime DESC
LIMIT 20;
```

**Capella alerts:** the Alerts dashboard surfaces problems (e.g., a failed backup, high resource usage); configure notifications to your team.

### Logs

- Self-managed logs live under `/opt/couchbase/var/lib/couchbase/logs/` (e.g., `query.log`, `indexer.log`, `memcached.log`, `goxdcr.log`).
- Collect diagnostics for support with `cbcollect_info`.

### Key Takeaways

- Scale **horizontally and per-service** with MDS; add Query/Index/Data nodes based on the bottleneck, then **rebalance online**.
- Resilience = **replicas across server groups** + **auto-failover** + appropriate **durability levels**.
- Security: **TLS 1.2+ (enforced in Capella)**, **LDAP/AD/SAML/x.509** auth, **MFA**, and **least-privilege RBAC down to collections**.
- Enable **auditing** and **at-rest encryption**; restrict access with **IP allowlists / private endpoints**.
- Monitor **resident ratio, cache miss, ops/latency, disk write queue, DCP lag, and query latency** via the Web Console, Prometheus `/metrics`, and `system:` keyspaces.
