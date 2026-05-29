# Valkey
## 10. Production Best Practices

This final chapter consolidates the operational wisdom from earlier chapters into an actionable checklist for running **Valkey** reliably at scale.

### 10.1 Capacity Planning

- **Size memory deliberately.** Provision RAM for the dataset **plus** overhead: replication backlog, AOF/RDB buffers, client output buffers, and copy-on-write during forks. Target **~70-75% of host RAM** as `maxmemory`.
- **Estimate fork headroom.** During `BGSAVE`/`BGREWRITEAOF`, copy-on-write can transiently increase RSS; never run a node at 100% memory.
- **Plan for growth.** If a dataset will outgrow one node, design for **Cluster** from the start (hash tags, single DB, cluster-aware client) rather than retrofitting.

### 10.2 Choosing a Topology

| Scenario | Recommended topology |
|----------|----------------------|
| Ephemeral cache, single node | Standalone, persistence off |
| Durable cache/store, needs failover | Primary–replica + **Sentinel** (3+ sentinels) |
| Dataset/throughput exceeds one node | **Cluster** (3+ primaries, 1 replica each) |
| Multi-AZ HA | Replicas/primaries spread across AZs |

### 10.3 Durability Configuration

- For caches you can rebuild: persistence **off** is fine (`save ""`, `appendonly no`).
- For data you must not lose: **AOF `everysec` + periodic RDB** is the standard combination.

```conf
appendonly yes
appendfsync everysec
save 3600 1 300 100 60 10000
stop-writes-on-bgsave-error yes
aof-load-truncated yes
```

- Keep at least **RDB enabled on primaries that have replicas** to avoid wiping replicas on an empty restart.

### 10.4 High Availability Rules

- Deploy an **odd number** of failover voters: **3+ Sentinels** or **3+ primaries** in Cluster.
- Spread nodes across **failure domains** (racks, hosts, availability zones).
- Use write-safety guards on critical primaries:

```conf
min-replicas-to-write 1
min-replicas-max-lag 10
```

- Test failover regularly — **don't discover it doesn't work during an incident**:

```bash
valkey-cli -p 26379 SENTINEL FAILOVER mymaster     # Sentinel
valkey-cli --cluster check 127.0.0.1:7000          # Cluster sanity
```

### 10.5 Performance Discipline

- **Enable I/O threads** on multi-core hosts: `io-threads N` (benchmark to find N).
- **Pipeline** batched operations; reuse **connection pools**.
- **Ban O(N) commands** in app code: never `KEYS *`, `FLUSHALL`, full `SMEMBERS`/`LRANGE 0 -1` on large keys. Use `SCAN` family and ranged reads.
- **Avoid big keys.** Split giant hashes/lists/sets; a single huge key creates latency spikes and uneven cluster slots.
- Keep an eye on `SLOWLOG` and `LATENCY DOCTOR` continuously.

### 10.6 Memory & Eviction

- Always set `maxmemory` and a sensible `maxmemory-policy`.
- Use **`allkeys-lfu`** for caches that suffer scan pollution; **`volatile-*`** when mixing cache and persistent data; **`noeviction`** for must-keep datastores (and size accordingly).
- **Set TTLs** on cache entries; prefer `UNLINK` over `DEL` for big objects.
- Enable **active defragmentation** if `mem_fragmentation_ratio` stays high.

### 10.7 Security Baseline

- Private `bind`, `protected-mode yes`, firewalled ports.
- **ACL users** with least privilege; deny `@dangerous`; rename/disable `FLUSHALL`, `CONFIG`, `KEYS`.
- **TLS** for client, replication, and cluster traffic; rotate credentials.
- Run as a **non-root** service account.

### 10.8 Observability & Alerting

Alert on, at minimum:

- Cache hit ratio (`keyspace_hits` / total) dropping.
- `evicted_keys` rising (undersized cache / memory pressure).
- `used_memory` approaching `maxmemory`.
- Replication lag / `master_link_status:down`.
- `rdb_last_bgsave_status` or `aof_last_write_status` != ok.
- `connected_clients` / `blocked_clients` anomalies and rejected connections.

Export `INFO` to Prometheus/Grafana; centralize `valkey.log`.

### 10.9 OS & Deployment Hygiene

```bash
# Memory overcommit (required for reliable fork/save)
sysctl -w vm.overcommit_memory=1
# Disable Transparent Huge Pages (latency)
echo never > /sys/kernel/mm/transparent_hugepage/enabled
# Socket backlog
sysctl -w net.core.somaxconn=1024
```

- Run under **systemd** with `supervised systemd` and restart-on-failure.
- Pin a **maintained 8.x release**; track Valkey security advisories and upgrade routinely.
- Keep config in version control; apply changes via `CONFIG SET` then `CONFIG REWRITE`.

### 10.10 Backup & Disaster Recovery

```bash
# Scheduled, atomic RDB backup
valkey-cli BGSAVE
cp /var/lib/valkey/dump.rdb /backups/dump-$(date +%F-%H%M).rdb

# Verify backups are loadable
valkey-check-rdb /backups/dump-2026-05-29-0300.rdb
```

- Store backups **off-host** (object storage) with retention.
- **Test restores** periodically — an untested backup is not a backup.
- Document a runbook: failover steps, restore steps, contacts.

### 10.11 Common Anti-Patterns to Avoid

| Anti-pattern | Consequence | Fix |
|--------------|-------------|-----|
| No `maxmemory` | OOM kills the host | Set limit + policy |
| `KEYS *` in app | Blocks the server | `SCAN` |
| One giant key | Latency spikes, hot slot | Shard the key |
| Single Sentinel | No real failover | 3+ Sentinels |
| Exposed to internet | Compromise | Bind private + TLS + ACL |
| Persistence off on durable data | Total data loss | AOF + RDB |
| Reconnecting per request | Connection churn | Connection pool |
| Untested backups/failover | Outage during incident | Drill regularly |

### 10.12 Pre-Production Readiness Checklist

- [ ] `maxmemory` + eviction policy set; headroom for forks/buffers.
- [ ] Persistence matches durability requirements (AOF+RDB or intentionally off).
- [ ] HA topology with 3+ voters across failure domains; failover tested.
- [ ] Security: private bind, ACLs, TLS, dangerous commands disabled, non-root.
- [ ] Monitoring/alerting wired to `INFO` metrics + logs.
- [ ] OS tuning applied (overcommit, THP off, somaxconn).
- [ ] Backups automated, off-host, and restore-tested.
- [ ] Running a current, maintained Valkey 8.x release.

### Key Takeaways

- **Right-size memory** (~70-75% of RAM for `maxmemory`) and leave headroom for forks, buffers, and replication.
- Match **topology to need**: standalone cache, Sentinel for HA, Cluster for sharding — always with an **odd number of voters** across failure domains.
- Configure **durability** (AOF `everysec` + RDB) per data criticality; keep RDB on replicated primaries.
- Enforce a **security baseline** (private bind, ACLs, TLS, no dangerous commands, non-root) and **monitor** `INFO` metrics with alerting.
- **Avoid O(N) commands and big keys**, use I/O threads and pipelining, and apply OS tuning.
- **Automate and test** backups and failover — untested recovery is the most common production failure.
