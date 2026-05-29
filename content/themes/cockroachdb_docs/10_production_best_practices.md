# CockroachDB
## 10. Production Best Practices

This final chapter consolidates the operational, schema, and application practices that make a CockroachDB deployment reliable, performant, and maintainable in production. Treat it as a checklist that ties together everything from the previous chapters.

### Topology and Sizing

- **Run at least 3 nodes**, an **odd number**, spread across **distinct failure domains** (zones, and regions if multi-region). A quorum must survive the loss you want to tolerate.
- **Set meaningful `--locality`** tags (`region`, `zone`) on every node — they drive replica placement and enable multi-region.
- **Hardware per node**: start with **8+ vCPU, 32+ GB RAM**, and **local NVMe SSD**. Keep CPU below ~80% sustained and disks below ~80% full.
- **Match nodes within a cluster** in size; heterogeneous nodes complicate balancing.
- **Synchronize clocks** with NTP/chrony; clock skew beyond `--max-offset` (default 500ms) makes nodes self-terminate.
- Set **`--cache=.25`** and **`--max-sql-memory=.25`** as sensible defaults.

### Production Checklist Before Go-Live

1. **Secure mode (TLS)** enabled; `--insecure` never used.
2. **Certificates** generated, distributed, and a rotation plan in place.
3. **Load balancer** in front of SQL, health-checking `/health?ready=1`.
4. **Backups** scheduled to object-locked cloud storage and **test-restored**.
5. **Monitoring** (Prometheus + Grafana + alerts) wired up.
6. **`gc.ttlseconds`** sized to cover your incremental backup interval (with buffer).
7. **Connection pooling** configured; connection counts bounded.
8. **Schema reviewed** for hotspots and proper indexing.
9. **Upgrade / patch runbook** documented (rolling, one node at a time).
10. **Capacity headroom** for growth and for re-replication during a node loss.

### Schema and Data Modeling

- **Avoid sequential primary keys** for write-heavy tables — use **UUID** or **hash-sharded** keys to spread writes.
- **Index for real queries** and drop unused indexes (`crdb_internal.index_usage_statistics`).
- **Use `STORING`** to make hot read paths covering and eliminate index joins.
- **Keep rows modestly sized**; very large blobs bloat ranges and slow rebalancing.
- **Plan multi-region localities early** (REGIONAL BY ROW / GLOBAL) if you will geo-distribute.
- **Keep statistics fresh** (automatic stats on) so the optimizer plans well.

### Application Patterns

- **Handle `40001` retry errors** under SERIALIZABLE — wrap write transactions in a retry loop with backoff, or use **READ COMMITTED** to avoid client retries.
- **Keep transactions short**; batch related writes into one transaction rather than many round-trips.
- **Use `SELECT ... FOR UPDATE`** to serialize access to contended rows predictably.
- **Use `AS OF SYSTEM TIME` / follower reads** for read-heavy, latency-tolerant queries.
- **Use bulk operations** (`IMPORT INTO`, multi-row `INSERT`/`UPSERT`) for large data loads instead of row-by-row.
- **Prefer prepared statements** and parameterized queries.

```sql
-- Bulk ingest from cloud storage (fast initial load)
IMPORT INTO orders (id, customer_id, total, created_at)
CSV DATA ('s3://my-bucket/orders.csv?AUTH=implicit');

-- Multi-row upsert instead of N single-row writes
UPSERT INTO inventory (sku, qty) VALUES ('A1',10),('A2',5),('A3',7);
```

### Upgrades

CockroachDB releases quarterly (`vYY.R.PP`); some releases are **Regular/LTS** (recommended for production stability) and others are **Innovation** (newer features, shorter support). For production, prefer **LTS / Regular** releases.

Upgrade procedure (rolling, zero-downtime):

1. **Back up** the cluster first.
2. Verify the **current version** and read the target version's **upgrade notes**.
3. Upgrade **one node at a time**: drain it, replace the binary, restart, wait for it to rejoin and ranges to be healthy, then proceed.
4. After all nodes run the new version, the upgrade **auto-finalizes** (or finalize manually if `cluster.preserve_downgrade_option` was set).

```sql
-- Optionally hold finalization so you can roll back during the upgrade
SET CLUSTER SETTING cluster.preserve_downgrade_option = '25.3';
-- ... upgrade all nodes, verify ...
RESET CLUSTER SETTING cluster.preserve_downgrade_option;  -- finalize
```

You can generally upgrade across **one major version at a time**; do not skip multiple majors in one step.

### Operations Runbook Essentials

```bash
# Cluster / node health
cockroach node status --certs-dir=certs --host=db1:26257

# Drain a node before maintenance (sheds leases/connections gracefully)
cockroach node drain <node-id> --certs-dir=certs --host=db1:26257

# Permanently remove a node
cockroach node decommission <node-id> --certs-dir=certs --host=db1:26257
```

- **Drain before restart** so the node sheds leaseholders and in-flight connections cleanly.
- **Decommission, don't just kill**, when removing nodes permanently.
- **Watch under-replicated/unavailable ranges** during any maintenance.

### Cost and Capacity Management

- **Monitor disk growth** and the impact of `gc.ttlseconds` (longer TTL = more MVCC history = more storage).
- **Right-size replication factor**: 3 is the default; 5 doubles fault tolerance but increases storage and write cost.
- **Use TTL on tables** to expire old rows automatically:

```sql
-- Row-level TTL: auto-delete rows older than 90 days
ALTER TABLE events SET (ttl_expire_after = '90 days');
```

### Anti-Patterns to Avoid

- Sequential/auto-increment primary keys on high-write tables (hotspots).
- Long-running, wide transactions holding intents across many ranges.
- Thousands of idle connections without pooling.
- Ignoring `40001` retry errors in application code.
- Running `--insecure` in production.
- Skipping multiple major versions during an upgrade.
- Backups that are never test-restored.
- Letting disks exceed ~80% (degrades performance and complicates re-replication).

### Putting It All Together

A healthy production CockroachDB deployment is: **3+ matched nodes across failure domains**, secure with TLS and RBAC, well-indexed with non-sequential keys, monitored with Prometheus/Grafana alerts, backed up on a tested schedule to object-locked storage, upgraded with rolling zero-downtime procedures, and fronted by pooled, retry-aware applications. Multi-region clusters add regions, choose a survival goal, and assign table localities to balance latency against resilience.

### Key Takeaways

- **Topology**: 3+ matched nodes, odd count, across failure domains, with accurate `--locality` and synced clocks.
- **Schema/app**: non-sequential keys, targeted indexes, short retry-aware transactions, bulk ops, connection pooling.
- **Data protection**: scheduled, test-restored backups to object-locked storage; `gc.ttlseconds` sized to backup cadence.
- **Upgrades**: prefer **LTS/Regular** releases; upgrade **one node and one major version at a time**, with `preserve_downgrade_option` for safe rollback.
- **Operations**: **drain** before maintenance, **decommission** to remove nodes, and watch under-replicated ranges.
- **Avoid anti-patterns**: hotspot keys, long transactions, unhandled `40001`, insecure mode, untested backups, full disks.
