# ArangoDB
## 10. Production Best Practices

This final chapter consolidates operational guidance for running ArangoDB **3.12** reliably in production: data modeling, query discipline, capacity planning, deployment, security hardening, backup/DR, upgrades, and a go-live checklist.

### Data Modeling

- **Model for your queries, not your entities.** Decide upfront which questions you must answer fast, then design collections, edges, and shard keys to serve them.
- **Embed vs. reference.** Embed data that is read together and changes together; reference (separate collection + join/traversal) data that is large, shared, or independently updated.
- **Use graphs for true relationships.** If you frequently do variable-depth or path queries, an edge collection beats repeated self-joins.
- **Keep documents reasonably sized.** Very large documents inflate RocksDB writes and cache pressure; split rarely-read blobs into their own collection.
- **Apply schema validation** on critical collections (`level: "moderate"` or `"strict"`) to catch malformed writes early.

### Query Discipline

- **Always use bind parameters** — never string-concatenate input (injection + plan-cache misses).
- **Profile before shipping.** Run `db._explain` / `PROFILE` and confirm an `IndexNode`, not a full collection scan.
- **Project only needed fields** with `RETURN { ... }` to reduce I/O and enable covered indexes.
- **Paginate with `LIMIT`** and prefer keyset pagination (filter on the last seen sort key) over large `OFFSET`.
- **Push filters into traversals** via `PRUNE` and path conditions; avoid materializing huge intermediate result sets.
- **Bound traversals** with a sensible `max` depth and `uniqueVertices`/`uniqueEdges` to prevent runaway queries.
- **Set query limits**: `--query.memory-limit` and a `maxRuntime` option to kill pathological queries.

```aql
FOR p IN products
  OPTIONS { maxRuntime: 5 }    -- seconds; abort if exceeded
  FILTER p.category == @cat
  LIMIT @after, @pageSize
  RETURN KEEP(p, "_key", "name", "price")
```

### Indexing in Production

- Index for real query patterns; **avoid over-indexing** (each index slows writes and uses disk).
- Honor the **left-prefix rule** for composite persistent indexes.
- Remember **inverted and vector indexes need index hints** and are eventually consistent.
- Build indexes **after** large bulk loads, then verify with `db.coll.indexes()`.

### Capacity Planning

- Size **`--rocksdb.block-cache-size`** to hold the hot working set; this is usually the dominant memory consumer.
- Provision RAM for: block cache + edge/document cache + per-query memory + OS page cache. Leave headroom.
- Use **fast SSD/NVMe** storage; RocksDB compaction and the WAL are I/O sensitive.
- For clusters, plan **shard count** ahead — `numberOfShards` is fixed at creation. A common guideline is a small multiple of DB-Servers so you can scale out later, but avoid excessive shards (each adds overhead).

### Deployment and High Availability

- Run **3 Agents** (tolerates 1 failure), **multiple Coordinators** behind a load balancer, and DB-Servers with **`replicationFactor >= 2`** and **`writeConcern >= 2`** for critical data.
- Use the **Kubernetes Operator (kube-arangodb)** or the **arangodb starter** for repeatable, automated deployments and rolling upgrades.
- Use **OneShard** databases when data fits a single DB-Server to get single-server query performance with HA.
- Spread DB-Servers across **availability zones**; for cross-region DR use **ArangoSync** (Enterprise).
- Put Coordinators behind a health-checked **load balancer**; they are stateless and horizontally scalable.

### Security Hardening Checklist

- `authentication = true` on every server; **never** expose an unauthenticated instance.
- Strong, rotated **JWT secret**; restrict file permissions (`chmod 400`).
- **TLS everywhere** (`ssl://` endpoints) — clients, inter-node, and ArangoSync.
- **Encryption at rest** (Enterprise) for sensitive data.
- **Least-privilege users**; deny `_system` to application accounts; separate read-only reporting users.
- **Network isolation**: bind to private interfaces, firewall port `8529`, expose only Coordinators.
- Disable or lock down **Foxx** if you do not use it; review any custom Foxx services for security.
- Enable **auditing** (Enterprise) for compliance.

### Backup and Disaster Recovery

- Schedule regular **arangodump** logical backups, or **hot backups** (`arangobackup`, Enterprise) for consistent point-in-time snapshots.
- Store backups **off-host** (object storage) and **test restores** routinely — an untested backup is not a backup.
- Define and rehearse **RTO/RPO**; use ArangoSync for low-RPO cross-DC failover.

```bash
# Example nightly cron: dump + ship to object storage
arangodump --all-databases true --output-directory /tmp/adb-$(date +%F) \
  --server.password "$ADB_PW"
tar czf /tmp/adb-$(date +%F).tgz /tmp/adb-$(date +%F)
aws s3 cp /tmp/adb-$(date +%F).tgz s3://my-backups/arangodb/
```

### Upgrades

- Read the **release notes** for the target version; check for incompatible changes.
- ArangoDB supports **rolling upgrades** within a cluster — upgrade Agents, then DB-Servers, then Coordinators, one at a time, keeping the cluster available.
- **Always back up** before upgrading. Test the upgrade in staging first.
- Stay on a **supported release**: major releases get at least 18 months of support; as of 2026, **3.12** is the current line (latest patch **3.12.9.2**) and **3.11** is still supported.

### Observability

- Scrape **`/_admin/metrics/v2`** into Prometheus; visualize with the official Grafana dashboard.
- Alert on: follower replication lag, fewer in-sync followers than expected, low block-cache hit rate, high compaction backlog, disk usage, coordinator/DB-server unavailability, and slow-query spikes.
- Keep the **slow-query log** enabled and review it regularly (`--query.slow-threshold`).

### Go-Live Checklist

1. Authentication on, TLS configured, JWT secret secured.
2. Least-privilege application users; `_system` locked down.
3. Indexes created and verified via `EXPLAIN`/`PROFILE`; no unexpected collection scans.
4. Replication factor and write concern set for critical collections.
5. Shard keys chosen to keep queries local; OneShard/Satellite where appropriate.
6. Backups scheduled, shipped off-host, and a **restore tested**.
7. Monitoring + alerting wired into Prometheus/Grafana.
8. Query limits (`memory-limit`, `maxRuntime`) configured.
9. Capacity (RAM, SSD) sized to the hot working set with headroom.
10. Rolling-upgrade and failover procedures documented and rehearsed.

### Key Takeaways

- **Model and index for your actual queries**; profile everything and avoid full scans and over-indexing.
- Run HA with **3 Agents**, multiple **Coordinators**, and `replicationFactor`/`writeConcern >= 2`; use **OneShard** when data fits one server.
- Harden security: **auth + TLS + least privilege + encryption at rest + auditing**, exposing only Coordinators.
- **Back up regularly, store off-host, and test restores**; use **ArangoSync** for cross-DC DR.
- Stay on a **supported release** (3.12 in 2026), do **rolling upgrades** after backing up, and run continuous **Prometheus/Grafana monitoring** with actionable alerts.
