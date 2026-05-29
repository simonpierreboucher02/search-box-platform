# Apache CouchDB
## 10. Production Best Practices

This final chapter consolidates operational wisdom for running **CouchDB 3.5.x** in production: data modeling, capacity planning, compaction, performance tuning, backup/restore, upgrades, and anti-patterns. Treat it as a checklist layered on top of the concepts from chapters 1–9.

### 10.1 Data Modeling

CouchDB rewards modeling that fits its append-only, document-centric, replicated nature.

- **One document = one transaction boundary.** There are no multi-document transactions; design so each meaningful update touches a single document.
- **Prefer meaningful IDs** (`order:2026-000123`, `user:alice`) over random UUIDs. Sorted, prefixed IDs make `_all_docs` range scans, partitioning, and debugging natural.
- **Add a `type` field** to every document. It is the universal discriminator for views, Mango selectors, and validation.
- **Avoid unbounded document growth.** A document that grows forever (e.g., an array appended on every event) increases revision size and replication cost. Use **one document per event** instead.
- **Minimize conflicts by design.** Owner-scoped documents and append-only event logs conflict far less than shared mutable aggregates.
- **Keep large binaries out of CouchDB.** Attachments bloat replication and compaction; store blobs in object storage and reference them.

### 10.2 Partitioned Databases

For workloads with a natural partition key (per-tenant, per-user, per-device), use **partitioned databases**. Documents share a partition prefix (`partition:docid`) and queries scoped to a partition are much cheaper because they hit a single shard.

```bash
# Create a partitioned database
curl -X PUT 'http://admin:secret@127.0.0.1:5984/iot?partitioned=true'

# Document ID encodes the partition
curl -X PUT http://admin:secret@127.0.0.1:5984/iot/device-42:reading-001 \
  -H 'Content-Type: application/json' -d '{"temp":21.5}'

# Partition-scoped Mango query (fast, single-shard)
curl -X POST 'http://admin:secret@127.0.0.1:5984/iot/_partition/device-42/_find' \
  -H 'Content-Type: application/json' \
  -d '{"selector":{"temp":{"$gt":20}}}'
```

Use partitions when most queries are within one partition; avoid them when queries routinely span all partitions.

### 10.3 Compaction Strategy

Append-only storage **requires** compaction to reclaim disk. Plan for it:

- Enable **automatic compaction** via the `smoosh` channels / `[compactions]` config rather than manual cron jobs where possible.
- Schedule heavy compaction during **off-peak** windows; it competes for disk I/O.
- Provision **headroom**: a database can temporarily use roughly **2×** its size during compaction (it rewrites to a new file). Keep disks below ~50–70% to be safe.
- **Compact views too** — design-document indexes have their own files (`_compact/<ddoc>`).
- Set a sane **`_revs_limit`** (default 1000); lower it for high-churn databases to bound revision-tree growth.

```ini
# local.ini — example automatic compaction policy
[smoosh]
db_channels = upgrade_dbs,ratio_dbs,slack_dbs
view_channels = upgrade_views,ratio_views,slack_views

[smoosh.ratio_dbs]
min_priority = 2.0    ; compact when file is 2x larger than live data
```

### 10.4 Performance Tuning

| Area | Recommendation |
|---|---|
| **Bulk writes** | Use `_bulk_docs`; batch hundreds–thousands of docs per request. |
| **Indexes** | Back every Mango query with a `json` index; check `execution_stats`. |
| **View staleness** | Use `update=false`/`update=lazy` for low-latency reads where slight staleness is acceptable. |
| **Stable design docs** | Isolate volatile views in their own ddoc to avoid full index rebuilds. |
| **Max request size** | Tune `chttpd/max_http_request_size` for large bulk payloads. |
| **OS limits** | Raise file-descriptor limits (`ulimit -n`, e.g. 65536) and tune VM memory. |
| **q/n** | Pick `q` for ~10 GB shards and ≥ node count; keep `n=3` for HA. |
| **Filesystem** | Fast SSD/NVMe; avoid network filesystems for data dir. |

Warm views after deploying a new design document by querying them once (or via a background job) so users don't hit the cold-build latency.

### 10.5 Backup and Restore

Two complementary strategies:

1. **Replication-based backup (preferred, online):** continuously replicate production databases to a separate backup cluster/host. It is consistent, incremental, and always current.

   ```bash
   curl -X POST http://admin:secret@127.0.0.1:5984/_replicator \
     -d '{"_id":"backup-mydb","source":"http://admin:secret@prod:5984/mydb",
          "target":"http://admin:secret@backup:5984/mydb","continuous":true,"create_target":true}'
   ```

2. **File-system snapshot:** stop writes or use a filesystem snapshot of the `data/` directory. Because files are append-only and crash-safe, a snapshot is internally consistent, but coordinate it cluster-wide for shard consistency. Tools like `couchbackup` (Cloudant) can also dump/restore via the API.

Test restores regularly — an untested backup is not a backup.

### 10.6 Upgrades

- CouchDB 3.x supports **rolling upgrades** within the 3.x line: upgrade one node at a time while the cluster keeps serving (quorum tolerates one node down with `n=3`).
- Always read the **release notes** for the target version; 3.5.x added/refined **Nouveau** (full-text), which requires **Java 21**.
- Back up (or have a live replica) before upgrading.
- Upgrade order: drain/health-check a node via `/_up`, stop it, upgrade the package, restart, confirm `_membership` and `_up`, then proceed to the next.

### 10.7 Capacity and HA Planning

- **Minimum 3 nodes** for `n=3` quorum and tolerance of a single node failure.
- Spread shard replicas across **failure zones** (racks/AZs) with placement rules (file 08).
- Front nodes with a **load balancer** health-checking `/_up`; any node can coordinate.
- Monitor disk closely — append-only growth plus compaction headroom is the most common production surprise.

### 10.8 Anti-Patterns to Avoid

| Anti-pattern | Why it hurts | Do instead |
|---|---|---|
| Using `skip` for deep pagination | Scans and discards rows; O(n). | Page by `startkey`/bookmark. |
| Mango queries with no index | Full database scan per query. | Create a matching `json` index. |
| One ever-growing document | Huge revisions, slow replication. | One document per event. |
| Treating `_rev` as version history | Old revs are compacted away. | Store history as separate documents. |
| Storing large blobs as attachments | Bloats replication/compaction. | External object store + reference. |
| Ignoring conflicts | Silent data divergence. | Detect (`conflicts=true`) and resolve. |
| Custom JS reduce that doesn't shrink | `reduce_overflow_error`. | Use `_sum`/`_count`/`_stats`. |
| Running a single node for "HA" | No quorum, no failover. | 3-node cluster, n=3. |
| Disabling checkpoints in replication | Restarts from scratch on failure. | Keep `use_checkpoints=true`. |
| Exposing 5984 + Fauxton to the internet | Attack surface. | TLS proxy, `require_valid_user`, restrict `/_utils`. |

### 10.9 Production Readiness Checklist

- [ ] 3+ nodes, `n=3`, shards spread across zones.
- [ ] Strong admin password; `require_valid_user` on; per-DB `_security` set.
- [ ] TLS terminated; clustering ports private; Erlang cookie secret.
- [ ] Automatic compaction configured with disk headroom; `_revs_limit` tuned.
- [ ] Every Mango query indexed; views warmed after deploy.
- [ ] Continuous replication backup to a separate host/cluster; restore tested.
- [ ] Monitoring on `/_up`, `/_stats`, `/_system`, `/_scheduler/jobs`; Prometheus scrape; alerts wired.
- [ ] Rolling-upgrade runbook; Java 21 present if using Nouveau.
- [ ] Conflict detection/resolution implemented in the application.

### Key Takeaways

- Model around **single-document transactions**, meaningful IDs, a `type` field, bounded document size, and conflict-minimizing layouts.
- Use **partitioned databases** for natural partition keys to get fast single-shard queries.
- **Compaction is mandatory**: automate it, schedule off-peak, keep ~2× disk headroom, compact views, tune `_revs_limit`.
- Tune throughput with **`_bulk_docs`**, indexed Mango queries, warmed/isolated views, raised OS limits, and SSD storage.
- Back up via **continuous replication** (and tested snapshots); perform **rolling upgrades** (Nouveau needs **Java 21**).
- Run **3+ nodes across zones**, monitor health/replication/disk, and avoid the listed anti-patterns (deep `skip`, unindexed queries, giant documents, single-node "HA").
