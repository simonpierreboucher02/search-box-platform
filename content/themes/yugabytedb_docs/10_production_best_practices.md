# YugabyteDB
## 10. Production Best Practices

This final chapter consolidates field-tested guidance for running YugabyteDB reliably at scale: hardware sizing, cluster topology, schema and query design, connection management, upgrades, and a pre-production checklist.

### Hardware & OS

- **CPU/RAM:** start with 8–16+ vCPU and 32–64+ GB RAM per node for production OLTP. DocDB benefits from RAM (block cache) and fast storage.
- **Storage:** use **local NVMe/SSD** with high IOPS. Avoid network-attached storage with unpredictable latency for the data path. Spread tablets over multiple disks via multiple `--fs_data_dirs`.
- **OS tuning:** disable **transparent huge pages**, set `vm.swappiness=0`, raise `ulimit -n` (open files, e.g., 1048576) and `ulimit -u`, and use a modern kernel.
- **Clocks:** run **NTP/chrony** on every node. HybridTime tolerates bounded skew; large skew degrades correctness/performance. Alert on skew.

### Cluster Topology

- Use **RF=3** as the default (tolerates one fault-domain failure). Use **RF=5** for stricter availability.
- Spread replicas across **distinct fault domains** (zones, then regions) via placement info; never co-locate all replicas in one zone.
- Run **3 (or 5) YB-Masters** for metadata HA, separate from the many YB-TServers.
- Keep cluster **node sizes uniform** so load balancing is even.
- Size for **N+1**: provision enough headroom that losing a node doesn't tip the rest over.

### Schema Design

- **Choose the primary key for the dominant access pattern** — rows are stored in the PK LSM tree. Hash-shard for point lookups, range-shard (`ASC`/`DESC`) for ordered scans.
- **Avoid monotonic leading keys** (e.g., raw timestamp or serial as the first PK column) that create write hotspots; bucket or hash a leading column.
- **Pre-split large tables** (`SPLIT INTO n TABLETS`) so they start distributed instead of from a single tablet.
- **Colocate many small tables** with `WITH COLOCATION = true` to cut tablet overhead and speed small-table joins.
- Prefer **`GENERATED ... AS IDENTITY` with caching** or **UUIDs** over hot single sequences for high-insert tables.
- Keep transactions **short** and touching as few tablets as possible.

```sql
-- Good: hash-distributed, pre-split, time-ordered within partition
CREATE TABLE telemetry (
   device_id UUID,
   ts        TIMESTAMPTZ,
   metric    DOUBLE PRECISION,
   PRIMARY KEY (device_id HASH, ts DESC)
) SPLIT INTO 24 TABLETS;
```

### Query & Index Design

- Add **covering indexes** (`INCLUDE`) for hot read paths to enable index-only scans.
- Use **partial indexes** for skewed predicates.
- Always validate with `EXPLAIN (ANALYZE, DIST)`; minimize **Storage Read/Write Requests** and avoid `Seq Scan` on large tables.
- Batch inserts and use **multi-row `INSERT`** / `COPY` for bulk loads; consider disabling secondary indexes during initial bulk load, then create them.
- Use **prepared statements** for hot queries (both YSQL and YCQL).

### Connection Management

- Each YSQL connection maps to a PostgreSQL backend process; **too many connections exhaust memory**. Use a **connection pooler**:
  - **YSQL Connection Manager** (built-in server-side pooler) or **PgBouncer** (transaction pooling).
- Use **smart drivers** (cluster-aware JDBC/Go/Python/Node) so clients auto-discover nodes and load-balance — no single-node bottleneck or manual failover handling.

```
# Example smart-driver URL (cluster-aware, load-balanced)
jdbc:yugabytedb://10.0.0.1:5433/shop?load-balance=true&topology-keys=aws.us-east-1.*
```

### Isolation & Transaction Strategy

- Choose **Serializable** for correctness-critical logic (money, inventory) and **Read Committed** for simpler app retry semantics.
- **Always retry** serialization failures (`SQLSTATE 40001`) with backoff.
- Use explicit `SELECT ... FOR UPDATE` to serialize known hot rows rather than relying on abort/retry.

### Multi-Region

- Default to **single-region multi-zone** unless you need regional survival or local latency.
- For global low latency + residency, use **row-level geo-partitioning** (tablespaces + partitions).
- Use **read replicas + follower reads** for fast local reads of shared data; **xCluster** for cross-region DR.

### Upgrades & Maintenance

- Upgrade in **rolling fashion** (one node at a time) to keep the cluster online; RF=3 tolerates one node down.
- Prefer **LTS** release series (e.g., `v2025.2`) for production; avoid Preview.
- Snapshots restore only to the **same or newer** version — plan version compatibility before restoring.
- Use **maintenance windows** and ensure backups don't overlap cluster operations.

```bash
# Drain a node before maintenance (move leaders/tablets off it)
yb-admin --master_addresses <masters> change_blacklist ADD 10.0.0.4:9100
yb-admin --master_addresses <masters> get_load_move_completion   # wait for 100
# ... perform maintenance / upgrade ...
yb-admin --master_addresses <masters> change_blacklist REMOVE 10.0.0.4:9100
```

### Capacity & Scaling

- Monitor disk, CPU, p99 latency, and tablet counts; scale **out** (add tservers — auto-rebalance) before nodes saturate.
- Keep **tablets per node** in a healthy range; too many small tablets waste resources (use colocation), too few limit parallelism (pre-split).
- Decommission with **blacklist + load-move-completion** to drain data safely.

### Disaster Recovery

- Maintain **off-cluster backups** (snapshots exported to object storage) and a tested **restore runbook**.
- Use **xCluster active-passive** for a warm standby in another region.
- Define and test **RPO/RTO** targets; rehearse failover.

### Pre-Production Checklist

- [ ] RF=3+, replicas across distinct fault domains, placement info set.
- [ ] 3+ masters, uniform node sizes, N+1 headroom.
- [ ] NTP/chrony running; clock-skew alerts configured.
- [ ] TLS (node-to-node + client), encryption at rest, RBAC least privilege.
- [ ] Connection pooling (YSQL Connection Manager / PgBouncer) + smart drivers.
- [ ] Backups scheduled + PITR + **restore tested**; off-cluster copies.
- [ ] Prometheus + Grafana dashboards; alerts on under-replication, leaderless tablets, disk > 75%, p99 latency, Raft lag.
- [ ] Hot tables pre-split; small tables colocated; covering indexes for hot reads.
- [ ] App retries `40001`; transactions short.
- [ ] LTS version; rolling-upgrade procedure rehearsed.

### Key Takeaways

- Run **RF=3+ across distinct fault domains** with **3 masters**, uniform nodes, and **N+1 headroom** on fast local NVMe with tuned OS limits and synced clocks.
- Design schema around the **dominant access pattern**: avoid hotspots, **pre-split** large tables, **colocate** small ones, and add **covering indexes**.
- Always use **connection pooling** and **smart drivers**; keep transactions short and **retry serialization conflicts**.
- Operate safely: **rolling upgrades**, **blacklist-drain** for maintenance, **LTS** releases, and **scale out** before saturation.
- Protect data with **tested off-cluster backups + PITR**, **xCluster** DR, and comprehensive **monitoring/alerting** — verify everything against the pre-production checklist.
