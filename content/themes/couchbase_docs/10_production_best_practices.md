# Couchbase
## 10. Production Best Practices

This final chapter consolidates field-tested guidance for running Couchbase in production: data modeling, indexing discipline, SDK usage, capacity and durability, backup/recovery, upgrades, and a go-live checklist. Treat it as the synthesis of everything in this knowledge base.

### Data Modeling

- **Design keys deliberately** — deterministic, type-prefixed keys (`order_<id>`) enable direct key-value access and clean partitioning.
- **Embed vs. reference** — embed bounded data read together; reference large/shared/independently-updated data.
- **Keep documents reasonably sized** — very large documents hurt cache residency and mutation cost; split or reference.
- **Use scopes/collections for multi-tenancy** — one scope per tenant with collection-level RBAC.
- **Add a `type`/discriminator field** — simplifies indexing and querying across mixed collections.

### Indexing Discipline

- Build **covering composite indexes** for hot queries; verify with `EXPLAIN` (no `Fetch`, no `PrimaryScan3`).
- Put the **most selective, always-present** field as the leftmost index key.
- Use **partial indexes** to shrink size and boost residency.
- **Do not rely on the primary index** in production—it forces full scans.
- Run **`ADVISE`** / the Index Advisor on slow queries; keep **statistics** fresh for the cost-based optimizer.
- Add **`num_replica`** for index HA; **partition** very large indexes.

### Query & SDK Best Practices

- **Reuse a single `Cluster` object** per application (it manages connection pools); never connect per request.
- Always use **parameterized queries** (`$name`/`$1`) for safety and plan caching.
- Prefer **key-value gets/`USE KEYS`** over queries when you already know the document ID—orders of magnitude cheaper.
- Use the **sub-document API** for partial reads/writes instead of fetching whole documents.
- Set **timeouts and retry strategies**; SDKs retry idempotent ops automatically but tune for your SLOs.
- Choose the right **scan consistency** per query: `not_bounded` (fast) vs `request_plus` (read-your-writes).

```python
# Connect once, reuse everywhere
auth = PasswordAuthenticator("app_svc", "s3cret")
cluster = Cluster("couchbases://cb.example.cloud.couchbase.com", ClusterOptions(auth))

# Parameterized + consistency control
from couchbase.options import QueryOptions
from couchbase.n1ql import QueryScanConsistency

res = cluster.query(
    "SELECT total FROM `app_data`.tenant_acme.orders WHERE status = $s",
    QueryOptions(named_parameters={"s": "paid"},
                 scan_consistency=QueryScanConsistency.REQUEST_PLUS)
)
```

### Capacity & Memory Planning

- **Size RAM for the working set** — keep a high **resident ratio** for hot data; aim well above the ejection threshold for latency-critical reads.
- Use **Magma** storage for large, dense datasets with low memory-to-data ratios; **Couchstore** for smaller buckets.
- Provision per service: **RAM** for Data, **CPU** for Query, **fast NVMe** for Index/Search.
- Leave **headroom (~20–30%)** on CPU/RAM/disk for spikes, rebalance, and failover.
- Configure **auto-compaction** thresholds (recommended in production) to control fragmentation.

```bash
couchbase-cli setting-compaction -c localhost:8091 -u Administrator -p password \
  --compaction-db-percentage 30 \
  --compaction-view-percentage 30 \
  --enable-compaction-abort 1
```

### Durability & High Availability

- Run at least **3 Data nodes** with **1–2 replicas**; place replicas in distinct **server groups** (racks/AZs).
- Enable **auto-failover** with a sensible timeout and `max-failovers`.
- For critical writes, require **`MAJORITY`** or **`PERSIST_TO_MAJORITY`** durability.
- For multi-region resilience, use **XDCR** (active-active with matching LWW conflict resolution) or, for edge, Couchbase Mobile + XDCR.

### Backup & Recovery

Use the **Backup Service** to schedule **full and incremental** backups, with **merge/prune** and configurable **retention** (per-repository defaults, overridable per backup).

```bash
# Configure a backup repository (cbbackupmgr)
cbbackupmgr config --archive /backups --repo daily

# Take a backup
cbbackupmgr backup --archive /backups --repo daily \
  --cluster couchbase://localhost \
  -u Administrator -p password

# Restore
cbbackupmgr restore --archive /backups --repo daily \
  --cluster couchbase://target-host \
  -u Administrator -p password
```

- **Test restores regularly**—an untested backup is not a backup.
- On Kubernetes/Capella, schedule backups and set **retention** policies; monitor the **Alerts** dashboard for failed backups.

### Upgrades

- Prefer **rolling (online) upgrades**: upgrade one node at a time (swap-rebalance / failover-recover) to maintain availability.
- Validate the **target version's compatibility** with your SDKs and features before upgrading (e.g., moving to Couchbase 8.0 for GSI vector search).
- On Capella, upgrades are managed for you; on the Operator, update the `image` in the `CouchbaseCluster` spec for a controlled rollout.

### Kubernetes / Operator Production Notes

- **Always use persistent volumes (PVCs)** so a failed pod recovers via delta-recovery instead of a full rebalance, and so logs survive pod loss.
- Use **anti-affinity** and **server groups** mapped to zones for rack-aware replica placement.
- Right-size pod resource requests/limits per service profile.

### Observability in Production

- Scrape the **Prometheus `/metrics`** endpoint into your monitoring stack; alert on **resident ratio, cache miss, disk write queue, DCP lag, and query/index latency**.
- Watch `system:completed_requests` for slow queries; feed offenders into the Index Advisor.
- Enable **auditing** and centralize logs; keep `cbcollect_info` ready for support escalations.

### Go-Live Checklist

1. Multi-node cluster (≥3 Data) with replicas across **server groups**; auto-failover enabled.
2. **Covering indexes** for all hot queries; primary index removed/disabled in prod.
3. **Least-privilege RBAC** per app/tenant; **TLS** enforced; **MFA** on admin (Capella).
4. **At-rest encryption** and **auditing** enabled; logs shipped to SIEM.
5. **Backups scheduled** with retention; **restore tested**.
6. **Monitoring + alerting** wired to Prometheus/Capella alerts.
7. **Capacity headroom** verified; **auto-compaction** configured.
8. **DR plan** documented (XDCR topology, RTO/RPO).
9. SDKs use a **single reused Cluster**, parameterized queries, and tuned timeouts/consistency.
10. **Load-tested** at expected peak; rebalance and failover rehearsed.

### Key Takeaways

- Production readiness rests on **deliberate data modeling**, **covering indexes**, and **disciplined SDK usage** (reuse cluster, parameterize, prefer KV).
- Plan **RAM for the working set**, pick **Magma vs Couchstore** by dataset size, and keep **20–30% headroom** with **auto-compaction** on.
- HA = **3+ Data nodes**, **replicas across server groups**, **auto-failover**, and the right **durability levels**; multi-region via **XDCR**.
- Use the **Backup Service / cbbackupmgr** with retention and **test restores**; do **rolling upgrades**.
- On Kubernetes, **persistent volumes** and zone-aware **server groups** are mandatory for safe recovery.
- Operationalize with **Prometheus metrics, auditing, alerting, and a rehearsed DR plan** before go-live.
