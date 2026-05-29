# TiDB
## 10. Production Best Practices

This final chapter consolidates field-tested practices for running TiDB reliably at scale. Treat it as a checklist that ties together everything from the previous chapters.

### Topology and Capacity

- **Minimum production footprint:** 3 PD, 3+ TiKV, 2+ TiDB nodes. TiFlash only for tables needing analytics.
- **Dedicated NVMe SSDs** for TiKV and TiFlash data directories, separate from the OS disk. Avoid network-attached storage with high latency for TiKV.
- **Spread across failure domains** with location labels (`zone`/`host`) so PD keeps replicas in different AZs/racks.
- **Headroom:** keep TiKV disks under ~80% used and CPU under ~70% sustained to absorb rebalancing, compaction, and spikes.
- **Pin a specific LTS patch version** (e.g., `v8.5.6`) in topology files; standardize across the fleet.

### OS and Hardware Tuning

```bash
# Mount data disks with these options (ext4)
# UUID=... /tidb-data ext4 defaults,nodelalloc,noatime 0 2

echo never > /sys/kernel/mm/transparent_hugepage/enabled   # disable THP
swapoff -a                                                  # disable swap
# CPU governor to performance, raise file-descriptor limits to 1,000,000
```

Let `tiup cluster check --apply` enforce most of these automatically.

### Schema Design

- Use **`AUTO_RANDOM`** primary keys for high-write tables to avoid hotspots; reserve `AUTO_INCREMENT` for low-write tables and never assume gapless IDs.
- For implicit-rowid tables under heavy insert load, set **`SHARD_ROW_ID_BITS`** and **`PRE_SPLIT_REGIONS`**.
- **Pre-split Regions** before bulk loads: `SPLIT TABLE t BETWEEN (...) AND (...) REGIONS n;`.
- Choose **clustered** PKs for range-scan-heavy tables; keep secondary indexes lean (each index costs write amplification).
- Prefer **covering indexes** for hot read paths.
- Use **partitioning** + **TTL** for time-series data to keep tables manageable and auto-expire old rows.

### Transactions and Application Behavior

- Keep transactions **small and short**; respect `txn-total-size-limit`. Batch large DML with `BATCH ON ... LIMIT` or chunked `DELETE ... LIMIT`.
- Default **pessimistic mode** suits most apps; choose optimistic only for low-contention, high-throughput paths and **implement retry loops** for write conflicts.
- Use **connection pooling** with sane limits; many short-lived connections waste resources. Reuse prepared statements.
- Use **stale reads** / **follower reads** for dashboards and reports to offload leaders and cut latency.

```sql
SET SESSION tidb_replica_read = 'closest-adaptive';   -- low-latency reads
```

### Performance and the Optimizer

- Keep **statistics fresh** — enable auto-analyze and run manual `ANALYZE TABLE` after large data changes or off-peak.
- Investigate slow queries via `information_schema.statements_summary` and the **TiDB Dashboard**; use `EXPLAIN ANALYZE`.
- **Lock in good plans** with SQL bindings to prevent regressions across upgrades.
- Watch the **Key Visualizer** for hotspots and remediate with `AUTO_RANDOM`/pre-split.
- For analytics, enable **TiFlash** selectively, keep stats fresh so the CBO picks it, and verify **MPP** via `EXchangeSender`/`ExchangeReceiver` in plans.

### High Availability and DR

- Always run **3 replicas** minimum (`replication.max-replicas: 3`) with location labels.
- Front the **stateless TiDB layer** with a TCP load balancer (HAProxy / cloud LB) and health checks.
- Stand up a **standby cluster** in another region via **TiCDC** for disaster recovery.
- Practice **failover drills**: kill a TiKV node, confirm automatic recovery and no data loss.

### Backups

- Run **scheduled full backups** with **BR** plus **continuous log backup** for PITR, to S3/GCS/Azure.
- **Encrypt** backups and store them in a different failure domain/region from the cluster.
- **Test restores** on a regular cadence — verify the restored data, not just that the job succeeded.
- Define and monitor **RPO/RTO** targets; alert on backup failures via the BR/TiKV-Details metrics.

### Security

- Enforce **TLS** for client-to-server and intra-cluster traffic; enable **TiKV TDE** for encryption at rest.
- Apply **least privilege** with RBAC roles; rotate credentials and enforce password policies.
- Restrict network access (security groups / VPC), and audit access (enterprise/cloud audit logging).
- Use **resource groups** to isolate noisy tenants/workloads:

```sql
CREATE RESOURCE GROUP rg_reports RU_PER_SEC = 2000;
ALTER USER 'analyst'@'%' RESOURCE GROUP rg_reports;
```

### Monitoring and Alerting

- Deploy the bundled **Prometheus + Grafana + Alertmanager**; keep the **TiDB Dashboard** accessible.
- Alert on: TiKV disk > 80%, store/leader/Region imbalance, rising P99 query latency, connection saturation, failed DDL, replication lag (TiCDC/TiFlash), and backup failures.
- Review the **Overview**, **TiDB**, **TiKV-Details**, **PD**, and **TiFlash-Summary** dashboards routinely.

### Upgrades and Change Management

- Test upgrades in **staging** first; read the target version's **release notes** for behavior changes and deprecations.
- Use **rolling upgrades** (`tiup cluster upgrade`) during low-traffic windows; upgrades transfer leaders away before restarting each node.
- Refresh statistics and validate critical query plans (and bindings) after upgrading.
- Keep TiUP itself updated (`tiup update --self && tiup update cluster`).

### Pre-Production Go-Live Checklist

1. [ ] 3 PD, 3+ TiKV, 2+ TiDB across multiple AZs with location labels.
2. [ ] Dedicated NVMe SSDs, OS tuning applied (`tiup cluster check --apply`).
3. [ ] Load balancer + health checks in front of TiDB.
4. [ ] Hot tables use `AUTO_RANDOM` / pre-split; indexes reviewed.
5. [ ] BR scheduled full + log backups, encrypted, restore-tested.
6. [ ] TLS on, TDE on, RBAC + least privilege, credentials rotated.
7. [ ] Monitoring + alerts wired; dashboards reviewed.
8. [ ] TiCDC standby for DR; failover drill performed.
9. [ ] Statistics/auto-analyze configured; key plans bound.
10. [ ] Runbooks written for scale-out/in, upgrade, node replacement.

### Key Takeaways

- Build on a solid **multi-AZ topology** (3 PD / 3+ TiKV / 2+ TiDB), dedicated SSDs, OS tuning, and a pinned LTS version.
- Design schemas to **avoid hotspots** (`AUTO_RANDOM`, pre-split), keep **transactions small**, and use **pooling** + stale/follower reads.
- Keep **statistics fresh**, diagnose with `EXPLAIN ANALYZE` and the Dashboard, and **stabilize plans with bindings**.
- Protect data with **encrypted, restore-tested BR backups**, **TiCDC DR**, **TLS/TDE/RBAC**, and **resource groups**.
- Operate with **full monitoring + alerting** and **rolling, staged upgrades**; rehearse failover before you need it.
