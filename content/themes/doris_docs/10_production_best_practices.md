# Apache Doris
## 10. Production Best Practices

This final chapter consolidates field-tested guidance for running Apache Doris at
scale: cluster sizing, schema and ingestion patterns, query performance, upgrades,
capacity management, and a go-live checklist. It assumes the **3.x** line.

### Cluster Sizing and Topology

| Component | Production guidance |
|-----------|---------------------|
| **FE** | 3 Followers for HA; add Observers for read concurrency; 8–16 GB+ heap each |
| **BE** | Scale out for throughput; 16+ cores, 32 GB+ RAM, NVMe SSD per node |
| **Storage** | Coupled: `replication_num=3` on SSD. Decoupled: object store + local cache |
| **Network** | 10 GbE+ between BEs; low latency for shuffle-heavy joins |

- Keep FE and BE on **separate hosts** in larger clusters.
- In the **decoupled (3.0+) mode**, size the **local cache** to hold the hot
  working set; cold data streams from object storage.
- Use **resource tags / replica allocation** to place replicas across racks/zones.

### Schema Design Best Practices

- **Pick the right table model**: Duplicate (raw), Aggregate (pre-rolled),
  Unique-MoW (upserts). MoW is the default for Unique since 2.1.
- **Order key columns by filter frequency** — they form the prefix index
  (first ~36 bytes matter most). Keep keys short.
- **Partition by time** (range/auto) for lifecycle management and pruning; use
  **dynamic/auto partitioning** to avoid manual upkeep and set TTL via
  `dynamic_partition.start` to drop old data automatically.
- **Bucket on a high-cardinality column**; target **~1–10 GB per tablet**. Use
  `BUCKETS AUTO` if unsure. Avoid skew from low-cardinality bucket keys.
- Prefer **fewer, wider rollups/MVs** over many narrow ones to limit write
  amplification.
- Use compact types (`INT` over `BIGINT` when range allows, `DATE`/`DATETIME`
  over strings) to shrink storage and speed scans.

### Ingestion Best Practices

- **Batch your loads.** Many tiny loads create excessive rowsets and trigger the
  **"too many versions" (-235)** error. Aim for **larger micro-batches**
  (e.g., commit every few seconds / tens of MB), not per-row inserts.
- **Use the right method**: Stream Load (push), Broker Load / `INSERT...SELECT FROM S3`
  (batch), Routine Load (Kafka), Flink Connector + CDC (exactly-once streams).
- **Set meaningful labels** for idempotency; monitor failed transactions and the
  returned `ErrorURL` for rejected rows.
- For real-time upserts, combine **Unique-MoW + partial column updates**.
- Keep **compaction healthy** — monitor compaction score; raise compaction
  threads if ingestion is heavy.

```sql
-- Watch version/compaction pressure
SHOW TABLET FROM orders;
-- Spot too-many-versions errors early via load results and metrics.
```

### Query Performance Best Practices

- **Collect statistics** (`ANALYZE` or auto-collect) so Nereids reorders joins
  correctly.
- **Always filter on partition (and bucket) columns** to enable pruning.
- Add the **right index**: Bloom (high-cardinality equality), bitmap
  (low-cardinality), inverted (text/range, full-text `MATCH_*`).
- **Pre-aggregate** recurring heavy queries with rollups or materialized views;
  confirm rewrites with `EXPLAIN`.
- Lean on **runtime filters** for large joins (enabled by default) and
  **result/partition caching** for repeated reads.
- For high-QPS lookups, use **prepared statements** and the **point-query** path.
- Profile with `SET enable_profile=true` to find the true bottleneck before
  changing schema.

### Resource and Workload Management

- Use **Workload Groups** to cap CPU/memory/concurrency per tenant and isolate
  ETL from BI.
- In **decoupled mode**, assign heavy ingestion and interactive BI to **separate
  compute clusters** sharing the same data.
- Set per-query guards: `exec_mem_limit`, `query_timeout`, and sensible
  `parallel_pipeline_task_num`.

```sql
CREATE WORKLOAD GROUP bi PROPERTIES (
    "cpu_share" = "40", "memory_limit" = "40%", "max_concurrency" = "50"
);
```

### Upgrades and Maintenance

- **Read the release notes** for each version; Doris supports rolling upgrades.
- **Upgrade order**: typically **BE first, then FE** (follow the version-specific
  upgrade guide), one node at a time, validating health between steps.
- **Back up FE metadata** (`doris-meta`) and take a **BACKUP** snapshot before
  major upgrades.
- Test upgrades in **staging** with production-like data and queries first.
- Decommission BEs gracefully with `ALTER SYSTEM DECOMMISSION BACKEND` so tablets
  migrate before removal.

```sql
ALTER SYSTEM DECOMMISSION BACKEND "10.1.3.13:9050";  -- drains tablets first
```

### Capacity and Cost Management

- Monitor **disk usage per BE**; keep headroom (e.g., <80%) for compaction and
  rebalancing.
- Use **dynamic partition TTL** and `DROP PARTITION` to retire old data.
- Use **tiered storage** (hot SSD / cold HDD via `storage_medium` + cooldown), or
  the **decoupled mode** to push cold data to cheap object storage — the latter can
  cut storage cost up to **~90%** versus 3 local replicas.

### Reliability and DR

- `replication_num = 3` across failure domains; monitor unhealthy tablets.
- Scheduled, **tested** BACKUP/RESTORE to object storage or HDFS.
- 3 FE Followers; verify automatic Master failover in game-day drills.

### Go-Live Checklist

```text
[ ] 3 FE Followers (+Observers) deployed; failover tested
[ ] replication_num=3, replicas spread across racks/zones
[ ] priority_networks + BE host tuning (vm.max_map_count, ulimit, no swap)
[ ] Table models chosen per workload; keys ordered by filter frequency
[ ] Dynamic/auto partitioning + TTL configured; buckets sized (~1-10GB/tablet)
[ ] Loads batched; labels + max_filter_ratio set; compaction monitored
[ ] Statistics collection enabled; key MVs/indexes in place and verified
[ ] Workload groups (or compute-cluster isolation) configured
[ ] RBAC least-privilege, TLS enabled, audit log on, root password rotated
[ ] Prometheus + Alertmanager + Grafana live; alerts on Master/tablets/load lag
[ ] BACKUP repository configured; RESTORE tested
[ ] Upgrade/runbook documented; staging mirrors production
```

### Common Pitfalls Recap

| Pitfall | Fix |
|---------|-----|
| "Too many versions" (-235) | Batch loads; raise compaction throughput |
| Data skew / hot tablets | High-cardinality bucket key; right bucket count |
| Slow joins | Collect stats; ensure runtime filters; pre-aggregate |
| Single FE | Run 3 Followers for HA |
| Runaway query | Workload groups + exec_mem_limit + query_timeout |
| Surprise storage cost | Tiered storage / decoupled mode + partition TTL |

### Key Takeaways

- **Size for HA**: 3 FE Followers + Observers, `replication_num=3` across failure
  domains, NVMe BEs, and (in decoupled mode) a hot-set-sized local cache.
- **Schema discipline** — right table model, filter-ordered short keys,
  time partitioning with TTL, high-cardinality buckets (~1–10 GB/tablet).
- **Batch ingestion** to avoid "too many versions," use labels + the right load
  method, and keep **compaction** healthy.
- **Tune queries** with statistics, pruning, the right indexes, materialized
  views, runtime filters, and profiling — verify with `EXPLAIN`.
- **Operate safely**: workload isolation, RBAC + TLS + audit, Prometheus/Grafana
  alerting, tested BACKUP/RESTORE, and staged rolling upgrades (BE then FE).
