# Aerospike
## 10. Production Best Practices

This final chapter consolidates operational guidance for running Aerospike reliably at scale: capacity planning, data modeling, configuration discipline, backup/restore, upgrades, failure handling, and a pre-launch checklist.

### 10.1 Capacity Planning

Size three dimensions independently:

| Resource | Rule of thumb |
| --- | --- |
| **Index RAM** | ~**64 bytes per record** for the primary index in HMA (per replica). Plan for `objects × 64B × replication-factor`, plus headroom. |
| **Device capacity** | `record_size × objects × replication-factor`, then divide by your target **max-used-pct** (e.g., aim to stay under ~50–60%). |
| **Throughput** | Plan ops/sec headroom for peak + a node failure (cluster must absorb the lost node's load). |

Always size so the cluster survives **N-1** (one node down) and, ideally, a full rack/AZ loss with rack awareness.

```
Example: 1B records, 1.5 KB each, RF=2, in-memory index
  Index RAM total = 1e9 * 64B * 2  = ~128 GB across cluster
  Device total    = 1e9 * 1.5KB * 2 = ~3 TB raw data
  Provision device for ~50% target  => ~6 TB usable across cluster
```

If the index won't fit in RAM, switch to **All-Flash** (chapter 5).

### 10.2 Data Modeling Best Practices

- **Choose keys that distribute uniformly**; avoid monotonic or skewed keys that create hot partitions.
- **Avoid hot keys** — a single very-hot record bottlenecks one master node. Shard hot counters across multiple keys if needed.
- **Keep records reasonably sized**; very large records increase device I/O and write-block pressure.
- **Use CDTs (lists/maps)** for structured/nested data instead of many flat bins; operate on them in place atomically.
- **Set TTLs** to bound growth; prefer expiration over manual deletes where possible.
- **Use short, deliberate bin names** to save space.
- **Enable send-key only when needed** — it costs extra storage per record.

### 10.3 Configuration Discipline

- **Keep all nodes' configs consistent** (cluster-name, namespaces, replication-factor). Manage config as code (Git, Ansible, or the Kubernetes Operator).
- **Use raw, dedicated devices** for HMA namespaces; never share a device across namespaces or with a filesystem.
- **Use multiple devices** per namespace for I/O parallelism.
- **Prefer dynamic config changes** (`asadm manage config`) over restarts; persist them to `aerospike.conf` so they survive reboots.
- **Set replication-factor ≥ 2** in production; use **rack awareness** for AZ/rack failure tolerance.
- **Decide consistency mode up front**: AP for max availability, **SC** (with roster + durable deletes) where correctness is paramount.

### 10.4 Backup and Restore

Use **asbackup** / **asrestore** for logical backups; combine with XDR for DR.

```bash
# Back up an entire namespace to a directory (parallel files)
asbackup --host 10.0.0.1 --namespace ssd --directory /backups/ssd_$(date +%F)

# Back up a single set, compressed
asbackup -h 10.0.0.1 -n ssd -s profiles -d /backups/profiles --compress zstd

# Restore into a (possibly different) cluster
asrestore --host 10.0.0.2 --directory /backups/ssd_2026-05-29

# Restore with bin/set filters or into a new namespace mapping
asrestore -h 10.0.0.2 -d /backups/ssd_2026-05-29 --no-generation
```

Best practices:

- Run backups against a **replica** or off-peak to limit impact.
- Store backups **off-cluster** (object storage) and test **restores** regularly — an untested backup is not a backup.
- Combine **periodic logical backups** (point-in-time recovery) with **XDR** (continuous DR).

### 10.5 Upgrades and Maintenance

Aerospike supports **rolling upgrades** with no downtime:

1. Read the **release notes** for the target version (config/parameter changes — e.g., 7.0 renamed several storage parameters).
2. Quiesce / drain one node at a time:
   ```bash
   asadm -e "enable; manage quiesce with 10.0.0.1"   # stop new traffic to node
   asadm -e "enable; manage recluster"
   ```
3. Stop `asd`, upgrade the package, restart, and **wait for migrations to finish** (`migrate_partitions_remaining` → 0) before proceeding to the next node.
4. Use **fast restart** (Enterprise) / persistent index to avoid lengthy index rebuilds.

Never upgrade multiple nodes simultaneously if doing so would drop you below the replication factor.

### 10.6 Failure Handling

- **Node failure**: the cluster auto-detects (heartbeat timeout), reforms via Paxos, promotes replicas to master, and migrates to restore RF. Ensure capacity headroom so survivors absorb the load.
- **Split brain**: in **AP** mode both sides may stay available (reconcile later); in **SC** mode affected partitions go unavailable to protect correctness. Roster + rack design minimizes blast radius.
- **Disk full / stop-writes**: monitor `device_available_pct` and `stop_writes`; add capacity or tune TTL/eviction before hitting limits.
- **Hot key / hot partition**: identify via latency/microbenchmarks; remodel keys or add a read cache layer.

### 10.7 Observability and SLAs

- Run the **Prometheus exporter + Grafana** on every node; alert on cluster_size changes, stop_writes, rising p99 latency, migrations stuck > threshold, device usage, and defrag backlog.
- Track **latency tails (p99/p999)**, not just averages — they define user-visible SLAs.
- Keep dashboards for **per-namespace** object counts, evictions/expirations, and XDR lag.

### 10.8 Production Readiness Checklist

| Area | Check |
| --- | --- |
| **Capacity** | Index RAM + device sized with N-1 (and rack-loss) headroom |
| **Replication** | `replication-factor ≥ 2`; rack awareness configured |
| **Consistency** | AP vs SC chosen; SC roster set; durable deletes enabled |
| **Storage** | Raw dedicated devices; multiple per namespace; stop-write thresholds set |
| **Security** | Auth + RBAC enabled; TLS in transit; encryption-at-rest if required |
| **Backup/DR** | asbackup scheduled + tested restores; XDR to standby region |
| **Monitoring** | Prometheus/Grafana + alerts on key metrics |
| **Upgrades** | Rolling-upgrade runbook; config managed as code |
| **OS tuning** | THP off; fd/memlock limits raised; NIC/NUMA tuned |
| **Load testing** | Validated at peak + node-failure load before launch |

### Key Takeaways

- Plan capacity for **index RAM (~64 B/record × RF)**, **device space at a safe usage target**, and **throughput with N-1 headroom**.
- Model for **uniform keys**, avoid **hot keys/large records**, use **CDTs and TTLs**, and keep configs **consistent and version-controlled**.
- Use **asbackup/asrestore** for tested, off-cluster backups, complemented by **XDR** for continuous disaster recovery.
- Perform **rolling upgrades** (quiesce → upgrade → wait for migrations) and design for graceful **failure handling** (replica promotion, SC partition unavailability).
- Ship metrics to **Prometheus/Grafana**, alert on the key signals, and validate the **production-readiness checklist** before go-live.
