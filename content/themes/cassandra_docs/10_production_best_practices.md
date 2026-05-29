# Apache Cassandra
## 10. Production Best Practices

This final topic consolidates the hard-won rules for running Apache Cassandra reliably at scale. Treat it as a checklist that ties together everything from data modeling to operations.

### 1. Get the Data Model Right First

Most Cassandra incidents trace back to data modeling, not the engine.

- **Model around queries**, one table per access pattern; **denormalize** freely.
- **Bound partitions**: aim for **< 100 MB** and **< ~100,000 rows** per partition. Bucket time-series by day/hour.
- **High-cardinality partition keys** to avoid **hot partitions**; never partition by low-cardinality columns like `status` or `country` alone.
- **Avoid `ALLOW FILTERING`** on hot paths; use a query table or an **SAI index** instead.
- **Minimize tombstones**: avoid frequent deletes/overwrites, avoid inserting `null`, use TTL deliberately.

```sql
-- Hot-partition smell: everything in one partition
PRIMARY KEY (status, id)            -- BAD: few statuses
-- Better: spread + bound
PRIMARY KEY ((customer_id, bucket_day), created_at)
```

### 2. Replication and Consistency

- Always use **NetworkTopologyStrategy**, even for a single DC.
- Use **RF = 3 per DC** as the default — tolerates one node down at QUORUM.
- Default to **`LOCAL_QUORUM`** reads and writes for strong consistency without cross-DC latency.
- Remember **R + W > RF** for read-your-writes guarantees.
- Spread nodes across **racks/availability zones** so replicas survive a rack failure.

### 3. Cluster Topology and Capacity

- Run **at least 3 nodes per DC** (you cannot do QUORUM with fewer at RF=3).
- Keep nodes **homogeneous** (same CPU/RAM/disk) for predictable balance.
- Target **manageable data density per node** (commonly ~1–4 TB depending on hardware/compaction) so repair, bootstrap, and compaction stay fast.
- Use **`num_tokens: 16`** with the token allocation algorithm for balanced ownership.
- Scale **horizontally** by adding nodes; add a few at a time, waiting for `UN`, then `nodetool cleanup`.

### 4. Hardware and OS Tuning

- Prefer **local NVMe/SSD**; avoid network-attached storage for the data path.
- Separate **commit log** and **data** directories onto different devices when possible.
- **Disable swap** (`swapoff -a`); set `vm.max_map_count=1048575`.
- Run **NTP/chrony** everywhere — Cassandra resolves writes by timestamp; clock skew corrupts last-write-wins.
- **JVM heap**: typically 8–16 GB; **do not exceed ~31 GB** (lose compressed oops). Cassandra 5.0 uses **G1GC** by default; tune for low pause times.
- Leave plenty of RAM for the **OS page cache** (it caches SSTable chunks).

### 5. Compaction Strategy

- Choose by workload: **STCS** (write-heavy), **LCS** (read-heavy), **TWCS** (time-series + TTL), or the adaptive **Unified Compaction Strategy (UCS)** in 5.0.
- Keep **pending compactions low** and **SSTables-per-read** small; both directly affect read latency.
- Throttle with `nodetool setcompactionthroughput` to balance compaction vs. live traffic.
- For TTL'd time-series, **TWCS** lets whole time windows expire cheaply — avoid mixing TTL data with STCS/LCS.

### 6. Repair Discipline

- **Repair every node within `gc_grace_seconds`** (default 10 days) — non-negotiable to prevent data resurrection.
- Use **incremental** and **primary-range** repairs; **stagger** across nodes.
- Automate with **Cassandra Reaper** for segmented, throttled, observable repairs instead of raw cron.

### 7. Security Hardening

- Enable **PasswordAuthenticator + CassandraAuthorizer**; change the default `cassandra` superuser immediately.
- Apply **least-privilege RBAC** roles per application.
- Enable **TLS** for client-to-node (9042) and node-to-node (7001).
- Keep **JMX (7199) on localhost** or secure it; firewall internode ports to the cluster.
- Use **dynamic data masking** (5.0) and **audit logging** where compliance requires it.

### 8. Backups and DR

- Take **regular snapshots** (and enable **incremental backups**); ship them **offsite** (Medusa, K8ssandra, or custom S3 sync).
- **Back up schema separately** (`DESCRIBE SCHEMA`).
- **Test restores** periodically — an untested backup is not a backup.
- For multi-region DR, rely on **multi-DC replication** plus snapshots.

### 9. Observability

- Export **JMX metrics** to **Prometheus/Grafana** (or AxonOps/OpsCenter).
- Alert on: **p99 read/write latency**, **dropped messages**, **pending compactions**, **tombstone scan rate**, **GC pauses**, **disk usage**, and **time since last repair**.
- Use **virtual tables** (`system_views.*`) for quick in-CQL diagnostics.
- Watch for **`TombstoneOverwhelmingException`** and **read timeouts** as early model-problem signals.

### 10. Application & Driver Best Practices

- Use **official drivers** with **prepared statements** (faster, safer, cacheable):

```python
stmt = session.prepare("INSERT INTO orders (id, total) VALUES (?, ?)")
session.execute(stmt, [order_id, total])
```

- Enable **token-aware + DC-aware load balancing** so the driver sends requests directly to a replica in the local DC.
- Set sensible **timeouts and retry policies**; use **idempotent** writes where possible so retries are safe.
- Avoid large **multi-partition `LOGGED BATCH`**; use single-partition batches only for atomicity.
- Reserve **LWT (`IF`)** for genuine compare-and-set needs — it is expensive (Paxos).
- Use **async/parallel** execution for fan-out reads/writes rather than serial loops.

### Anti-Patterns to Avoid (Quick List)

| Anti-pattern | Why it hurts |
|--------------|--------------|
| `ALLOW FILTERING` on hot paths | Cluster-wide scans, no scaling |
| Unbounded / hot partitions | Latency, GC, node imbalance |
| Frequent deletes / `null` inserts | Tombstone buildup, read failures |
| Skipping repair | Data resurrection, inconsistency |
| Large multi-partition batches | Coordinator overload |
| Overusing LWT | High latency from Paxos |
| `SimpleStrategy` in production | No rack/DC awareness |
| Huge JVM heap (> ~31 GB) | Lost compressed oops, long GC |
| RF=1 or 2-node clusters | No real fault tolerance |

### Pre-Production Readiness Checklist

- [ ] NetworkTopologyStrategy + RF=3 per DC, nodes across racks/AZs
- [ ] LOCAL_QUORUM default; verified R + W > RF
- [ ] Partition sizes modeled and bounded; no `ALLOW FILTERING` hot paths
- [ ] Compaction strategy chosen per table (UCS/TWCS/LCS/STCS)
- [ ] Automated, staggered repairs within gc_grace_seconds (Reaper)
- [ ] Auth + RBAC + TLS enabled; default superuser rotated
- [ ] Snapshots + offsite backups + schema backup + tested restore
- [ ] Monitoring/alerting on latency, drops, compaction, tombstones, GC, repair
- [ ] NTP, swap off, tuned heap (G1GC), SSD/NVMe storage
- [ ] Drivers: prepared statements, token/DC-aware LB, retries, idempotency

### Key Takeaways

- **Data modeling is the foundation** — bounded, high-cardinality partitions and query tables prevent most production pain.
- Standardize on **NTS, RF=3, LOCAL_QUORUM**, nodes spread across racks/AZs.
- **Repair within `gc_grace_seconds`** (automate with Reaper) and run **disciplined, tested backups** with separate schema backup.
- **Harden security** (auth, RBAC, TLS) and **observe everything** (latency, drops, compaction, tombstones, GC, repair).
- Tune **hardware/JVM** (SSD, NTP, heap ≤ 31 GB, G1GC) and pick the right **compaction strategy** (UCS in 5.0).
- On the app side, use **prepared statements, token-aware drivers, idempotent writes**, and avoid the listed **anti-patterns**.
