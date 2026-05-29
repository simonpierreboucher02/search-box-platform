# OpenTSDB
## 30. Production Best Practices

This final topic consolidates the hard-won practices that separate a stable, scalable
OpenTSDB deployment from a fragile one. Treat it as a pre-production checklist and an
operational doctrine that ties together every preceding topic.

### 1. Discipline Cardinality Above All Else

Cardinality is the single biggest determinant of cost and performance.

- **Never** put unbounded values in tags: user IDs, request IDs, full URLs, timestamps,
  session tokens.
- Keep tag values **enumerable and stable**; template high-variety dimensions.
- Remember the **16.7M-per-type UID limit** — exceeding it requires a painful migration.
- Estimate cardinality (`product of tag-value counts`) **before** ingesting at scale.

### 2. Design And Freeze A Naming Schema

- Use hierarchical metric names: `app.subsystem.measurement`.
- Standardize a **small fixed set of tag keys** (`host`, `dc`, `env`, `service`).
- Document the schema and enforce it at the collector/proxy layer.
- **Pre-assign UIDs** (`mkmetric`, `uid assign`, `/api/uid/assign`) for the known schema.

### 3. Protect The Write Path

```properties
tsd.core.auto_create_metrics = false   # reject unknown metrics from untrusted writers
tsd.core.auto_create_tagks   = true
tsd.core.auto_create_tagvs   = true
tsd.core.uid.random_metrics  = true    # reduce UID counter-row contention
```

- Ingest via **batched `/api/put?details`** with retry of only failed points.
- Use **tcollector/Telegraf** with a TSD VIP and `EXTRA_TAGS` for consistent fleet tagging.

### 4. Choose Salting And Splitting Up Front

```properties
tsd.storage.salt.width   = 1
tsd.storage.salt.buckets = <multiple of RegionServer count>
```

- **Decide salting before first ingest** — it is permanent and cannot change on live data.
- **Pre-split** the `tsdb` table so writes spread from the first point.
- Keep salting and table names **identical across every TSD** forever.

### 5. Separate Read And Write TSD Pools

```
Agents  -> [ Write TSDs ] -> HBase <- [ Read TSDs ] <- Grafana/Bosun
```

- Heavy ad-hoc queries must never starve ingestion.
- Apply **query timeouts and limits** on the read pool:

```properties
tsd.query.timeout = 30000
tsd.query.limits.bytes.default = 100000000
tsd.query.limits.data_points.default = 5000000
```

### 6. Tune Storage Deliberately

- `tsdb` `t` family: **Snappy compression + DIFF block encoding + ROW bloom filter**.
- Pick **compaction** (write-heavy) **or appends** (read-heavy) — never both.
- Size **memstore** generously for write-dominant ingest; balance block cache for reads.
- Control HBase **major compactions** (run off-peak), keep **ZooKeeper** (3/5 nodes) healthy.

### 7. Implement Tiered Retention

```
tsdb            TTL = 30 days        (raw, high resolution)
tsdb-rollup-1h  TTL = 2 years        (hourly rollups for trends)
```

- OpenTSDB has no native retention — set **HBase TTL** on the data family.
- Generate **rollups** externally; query old ranges with `rollupUsage: ROLLUP_FALLBACK`.
- Run **major compaction** to reclaim space after lowering a TTL.

### 8. Query Efficiently

- **Bound** every query's time range.
- Use **filters with `explicitTags`** when all tag keys are known.
- **Downsample** wide ranges; use **rollups** for months/years.
- Use **`zimsum`/`mim*`** or pre-downsample to control interpolation.
- Handle counters with **`rate{counter,max,reset}`**.

### 9. Secure The Deployment

- Firewall **port 4242** to internal networks only.
- Front HTTP with **nginx (TLS + auth)**; split read/write by path.
- Disable `auto_create_metrics` for untrusted writers; **validate tags**.
- Secure the stack beneath: **Kerberos, HDFS encryption, HBase ACLs**, audit logging.

### 10. Monitor OpenTSDB With OpenTSDB

- Scrape **`/api/stats`** from every TSD and **store it back** into OpenTSDB.
- **Alert early** on:
  - `tsd.uid.ids-available` trending toward zero (UID exhaustion).
  - `tsd.hbase.latency_99pct` spikes.
  - `tsd.rpc.errors`, connection saturation, GC pauses.
  - Flat `tsd.datapoints.added` (ingestion stalled).
- Health-check via `/api/version`; deep-check via `/api/stats` in the load balancer.

### 11. Operate Safely

- **Rolling restarts** behind the LB for zero-downtime upgrades.
- Keep **NTP** in sync everywhere — timestamps are sacred.
- Test `uid delete` / `fsck --fix` / bulk `import` on **non-prod** first, with backups.
- Run **`uid fsck`** periodically to catch mapping drift.
- Plan **multi-DC** via HBase replication or client dual-writes.

### 12. Know When To Move On

OpenTSDB is **maintenance-mode** in 2026. Stay for large HBase-backed, raw-retention,
high-write workloads; evaluate **VictoriaMetrics/Prometheus/Mimir** if operational burden or
query-language needs outgrow it. VictoriaMetrics speaks the OpenTSDB protocol natively for a
low-friction exit.

### Production Readiness Checklist

| Area | Done? |
|------|-------|
| Cardinality estimated and bounded | ☐ |
| Naming schema documented; UIDs pre-assigned | ☐ |
| `auto_create_metrics = false` (untrusted writers) | ☐ |
| Salting + pre-split decided and applied | ☐ |
| Separate read/write TSD pools + query limits | ☐ |
| `t` family: Snappy + DIFF + bloom; compaction/appends chosen | ☐ |
| HBase memstore/compaction/ZK tuned | ☐ |
| Tiered retention (raw TTL + rollups) | ☐ |
| Port firewalled; TLS+auth proxy; storage hardened | ☐ |
| Self-monitoring loop + UID/latency/GC alerts | ☐ |
| Rolling-restart, NTP, backup, fsck procedures | ☐ |

### Key Takeaways

- **Bounded cardinality + frozen schema + pre-assigned UIDs** are the foundation.
- **Salting, pre-splitting, and read/write pool separation** make it scale and stay stable.
- **Tiered retention via TTL + rollups** controls cost while keeping history.
- **Monitor OpenTSDB with OpenTSDB**, secure it at the network/proxy layer, and operate with
  safe, rehearsed procedures.

### References

- Configuration: https://opentsdb.net/docs/build/html/user_guide/configuration.html
- Overview & docs: https://opentsdb.net/overview.html
