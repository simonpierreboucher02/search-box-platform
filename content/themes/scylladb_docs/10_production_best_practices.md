# ScyllaDB
## 10. Production Best Practices

This final chapter consolidates the lessons of the prior nine into an actionable checklist for running ScyllaDB reliably at scale. Treat it as a pre-flight and steady-state guide.

### 1. Cluster Topology

- Use **`NetworkTopologyStrategy`** with **RF = 3** per data center.
- Spread replicas across **racks/availability zones** so a single rack failure never costs a quorum.
- Use **`GossipingPropertyFileSnitch`** and correct `cassandra-rackdc.properties` on every node.
- List only **1–3 stable seeds**, not every node.
- Keep clusters **homogeneous** — same CPU/RAM/disk per node — so the shard-per-core and tablet balancers stay even.

### 2. Hardware & OS

- **Local NVMe SSD** on **XFS**; avoid network-attached storage for the data path.
- At least **20 cores** and **10 Gbps** networking for operational nodes.
- Always run **`scylla_setup`** (and let `iotune` measure the disk) before first start.
- Dedicate the machine to ScyllaDB; do not co-locate noisy neighbors.
- Run **NTP/chrony** — last-write-wins conflict resolution depends on synchronized clocks.

### 3. Data Modeling

- Design **query-first**; one table per access pattern, denormalize freely.
- Always query by the **full partition key**; never rely on `ALLOW FILTERING` in the hot path.
- Prevent **large partitions** (bucket by time/range) and **hot partitions** (high-cardinality keys).
- Keep collections small; use **TTL + TWCS** for time-series.
- Prefer **materialized views / query tables** over high-cardinality global secondary indexes.

### 4. Consistency

- Default to **`LOCAL_QUORUM`** reads and writes in multi-DC for strong, low-latency, DC-fault-tolerant behavior (`R + W > RF`).
- Use **LWT (`IF`)** only where you truly need compare-and-set — it costs a Paxos round.
- Rely on **Raft-backed** topology/schema coordination; you can issue concurrent schema and node changes safely.

### 5. Tablets & Elasticity

- Keep **tablets enabled** (`tablets_mode_for_new_keyspaces: enabled`) — the default since 2025.1.
- Let the **load balancer** handle distribution; add/remove nodes and let tablets rebalance in parallel.
- Tablets (2025.4) support **MVs, secondary indexes, CDC, LWT, and Alternator** — no need to fall back to vNodes for these features.

### 6. Compaction & Storage

- Match strategy to workload: **STCS** (write-heavy), **LCS** (read-heavy), **ICS** (overwrite + disk-aware), **TWCS** (time-series).
- Set **`gc_grace_seconds`** deliberately and **repair within that window** to avoid zombie data.
- Keep **20–30% free disk** as compaction headroom; alert before saturation.
- Consider the trie-based **`ms` SSTable index** (2025.4) for faster lookups / lower index memory.

### 7. Performance & Multi-Tenancy

- Use **shard-aware, token-aware drivers** with **prepared statements**, a set **local DC**, and **paging**.
- Maximize the **row cache hit ratio**; use **`BYPASS CACHE`** for analytical scans.
- Isolate mixed workloads with **service levels** (workload prioritization): high shares for OLTP, low shares + `batch` type for ETL.
- Reuse a single **Session/Cluster** object per app instance.

### 8. Operations

- Schedule **repairs and backups** with **ScyllaDB Manager** (`sctool`), not ad-hoc cron.
- Take **SSTable snapshots** before risky changes; ship backups to object storage and **test restores** regularly.
- Perform **rolling upgrades** one node at a time (`nodetool drain` → restart → confirm `UN`).
- Decommission gracefully (`nodetool decommission`); use `removenode` only for dead nodes.

### 9. Security

- Enable **PasswordAuthenticator** + **CassandraAuthorizer (RBAC)**; rotate the default `cassandra` role immediately.
- Enable **TLS** for client and inter-node traffic, and **encryption at rest** for sensitive data.
- Restrict ports with firewalls/security groups; expose only what is needed.
- Grant **least privilege** per role and bind roles to service levels.

### 10. Observability

- Deploy the **ScyllaDB Monitoring Stack** (Prometheus + Grafana) and enable the **Advisor**.
- Alert on **p99/p999 latency**, **cache hit ratio**, **pending compactions**, **per-shard skew**, **coordinator timeouts**, and **disk utilization**.
- Investigate slow queries with `nodetool tablehistograms`, `proxyhistograms`, `toppartitions`, and CQL `TRACING`.

### Production Readiness Checklist

```
[ ] RF=3, NetworkTopologyStrategy, rack/AZ-aware placement
[ ] scylla_setup + iotune run on every node; NVMe/XFS; NTP synced
[ ] Tablets enabled; homogeneous nodes
[ ] Query-first schema; no large/hot partitions; no ALLOW FILTERING
[ ] LOCAL_QUORUM defaults; appropriate compaction strategy per table
[ ] gc_grace_seconds set; scheduled repair < gc_grace via Manager
[ ] Scheduled backups to object storage; restore tested
[ ] Auth + RBAC + TLS + encryption-at-rest enabled; default role rotated
[ ] Shard-aware drivers, prepared statements, local DC set
[ ] Service levels separating OLTP vs analytics
[ ] Monitoring Stack live with alerts and Advisor
[ ] Rolling-upgrade runbook documented and rehearsed
```

### Common Pitfalls to Avoid

- **Skipping `scylla_setup`** — leaves the node untuned and slow.
- **Unbounded partitions** — the most common production outage cause.
- **Forgetting repair** — leads to inconsistency and resurrected deletes.
- **Using `ALL`/`QUORUM` cross-DC** — needless latency; use `LOCAL_QUORUM`.
- **Heterogeneous nodes** — defeats balancing and creates hotspots.
- **No restore test** — backups you cannot restore are not backups.

### Key Takeaways

- Production success rests on **homogeneous, rack-aware topology**, tuned NVMe hardware, and synced clocks.
- **Query-first modeling** with bounded partitions and **`LOCAL_QUORUM`** consistency delivers predictable latency.
- Keep **tablets** on, pick the right **compaction strategy**, and **repair within `gc_grace_seconds`**.
- Automate **repair/backup with ScyllaDB Manager**, secure all layers (auth, RBAC, TLS, at-rest), and run the **Monitoring Stack** with alerts.
- Use **shard-aware drivers** and **workload prioritization** to maximize throughput while isolating mixed workloads, and rehearse **rolling upgrades** and **restores**.
