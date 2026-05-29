# SingleStore
## 10. Production Best Practices

This final chapter consolidates the operational wisdom from the previous nine into a practical playbook for running SingleStore reliably and economically at scale.

### 1. Schema Design First

The cheapest performance win is correct schema design — it's painful to change later (shard key and partition count are effectively immutable for a database's life).

- **Default to columnstore (Universal Storage)**; use rowstore only for the smallest, hottest, most update-heavy tables.
- **Shard key**: high-cardinality, evenly distributed, aligned with your dominant join/group-by key for **local joins**.
- **Sort key**: lead with your most common range-filter column (usually a timestamp) for **segment elimination**.
- **Reference tables** for small dimensions to avoid broadcasts in star-schema joins.
- Add **hash indexes** for point lookups and **multi-value hash indexes** for JSON arrays.

```sql
CREATE TABLE fact_events (
    event_id    BIGINT,
    user_id     BIGINT,
    event_ts    DATETIME(6),
    event_type  VARCHAR(40),
    amount      DECIMAL(12,2),
    SHARD KEY (user_id),          -- co-locate with users dimension
    SORT KEY (event_ts)           -- prune by time range
);
```

### 2. Capacity and Sizing

- **Partition count** ≈ total leaf CPU cores; set once at `CREATE DATABASE PARTITIONS N`.
- Provision **memory headroom**: `maximum_memory` and `maximum_table_memory` must leave room for query execution, plancache, and vector index caches. Memory pressure is the #1 cause of instability.
- **Leaves for storage/compute, aggregators for concurrency** — scale the tier that's the bottleneck. Start near a 5:1 leaf:aggregator ratio and adjust.
- For Helios, use **separate workspaces** to isolate ingest from analytics against the same data.

### 3. Run with HA and Backups

```sql
-- Always run production at redundancy 2
SHOW REDUNDANCY;

-- Scheduled, incremental backups to object storage
BACKUP DATABASE retail WITH INIT TO S3 's3://backups/retail/'
CONFIG '{ "region":"us-east-1" }'
CREDENTIALS '{ "aws_access_key_id":"...","aws_secret_access_key":"..." }';
```

- **Redundancy-2** for automatic failover; **Multi-AZ** for zone resilience.
- Automate **backups**, test **restores** regularly, and configure **DR replication** for critical databases.
- Keep at least one **child aggregator** so the MA can fail over.

### 4. Ingest Efficiently

- Prefer **Pipelines** for streaming (exactly-once, parallel, resumable) over app-side loops.
- Keep **source parallelism ≥ DB partitions** (Kafka partitions, S3 file count).
- Avoid millions of tiny files; batch sources into reasonably sized objects.
- Load into **columnstore**, build vector/secondary indexes **after** bulk load.
- Monitor `PIPELINES_BATCHES_SUMMARY` and `PIPELINES_ERRORS`; alert on lag.

### 5. Query Performance Discipline

```sql
PROFILE SELECT ...;   -- then SHOW PROFILE;
ANALYZE TABLE fact_events;   -- keep optimizer stats fresh
```

- Use **`PROFILE`** to hunt **Repartition** and **Broadcast** operators; fix with shard-key alignment and reference tables.
- Keep **`ANALYZE`** statistics current; let 9.x **auto-reoptimization** and the **Bottomless Plancache** assist.
- Run **`OPTIMIZE TABLE`** periodically (or rely on the background merger) to keep columnstore segments well-sorted and compacted.
- Set **resource governance** (workload management / resource pools) to protect interactive queries from heavy analytics.

```sql
CREATE RESOURCE POOL analytics
  WITH MEMORY_PERCENTAGE = 40, QUERY_TIMEOUT = 300;
SET resource_pool = analytics;
```

### 6. Security Hardening

- Enforce **TLS** in transit and **encryption at rest**.
- Implement **RBAC with least privilege**: narrow roles granted via groups; version-control and code-deploy the grants.
- Integrate **SSO/Kerberos/JWT**; minimize use of admin accounts.
- Enable the **audit log** and forward to your SIEM.

### 7. Observe Everything

- Stand up the **native monitoring** database and/or the **Prometheus exporter + Grafana**.
- Dashboard the critical signals: memory vs cap, disk, partition/AG balance, query queues (`MV_ACTIVITIES`), pipeline lag, replication lag.
- Use **Enhanced Query History** (9.x) to catch regressions and resource-hog queries with per-phase (CPU/disk/network/lock) breakdowns.
- Alert on **degraded redundancy** after a failover — re-replication must complete.

### 8. Upgrades and Change Management

- Track release notes; **test on a staging cluster** before upgrading production.
- Use **rolling upgrades** (Operator on Kubernetes, or Toolbox `sdb-deploy upgrade`) to avoid downtime.
- Validate application compatibility against the target engine version (MySQL-dialect edge cases, new defaults).
- Take a **backup before upgrading**.

### 9. Cost Optimization

- Lean on **columnstore compression** (10:1–100:1) and object-storage-backed **Bottomless** to keep storage cheap.
- **Suspend / right-size** Helios workspaces during off-peak; scale compute independently of data.
- Avoid oversized rowstore tables — RAM is the expensive resource.
- Consolidate workloads onto one HTAP cluster instead of paying for separate OLTP + OLAP + vector systems.

### Production Readiness Checklist

- [ ] Columnstore-first schema; shard/sort keys chosen deliberately
- [ ] Partition count = leaf cores; memory caps with headroom
- [ ] Redundancy-2 (+ Multi-AZ where needed)
- [ ] Automated, tested backups + DR replication
- [ ] Pipelines monitored; ingest parallelism matched
- [ ] `PROFILE`/`ANALYZE` in the tuning loop; resource pools set
- [ ] TLS + encryption at rest + RBAC + audit logging
- [ ] Monitoring dashboards + alerts (memory, balance, lag)
- [ ] Staged, backed-up, rolling upgrade process

### Key Takeaways

- **Design the schema correctly first** — shard key, sort key, columnstore default, and reference tables determine most of your performance and are hard to change later.
- **Size for memory headroom** and set partition count to leaf cores; scale leaves for compute/storage and aggregators for concurrency.
- **Run redundancy-2 with automated, tested backups and DR**; keep a spare aggregator.
- **Operationalize tuning** with `PROFILE`/`ANALYZE`/`OPTIMIZE`, resource pools, and 9.x auto-reoptimization.
- **Harden security (TLS, encryption, RBAC, audit)** and **observe continuously**; consolidating OLTP + OLAP + vector onto one HTAP cluster is the core cost and simplicity win.
