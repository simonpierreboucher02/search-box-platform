# ScyllaDB
## 8. Performance Tuning & Workload Prioritization

ScyllaDB is self-tuning by design, but extracting its full potential and running mixed workloads safely requires understanding hardware sizing, caching, and **workload prioritization** via service levels.

### Hardware Sizing Rules of Thumb

ScyllaDB scales with cores, RAM, fast storage, and network:

- **CPU:** A single physical core handles roughly **12.5K ops/sec** for ~1 KB payloads. To serve ~400K ops/sec, plan for at least **32 physical cores** (64 hyper-threaded). Minimum recommended for operational workloads: **20 cores per node**.
- **Memory:** More RAM = larger row cache = fewer disk reads. Plan generous RAM relative to the hot dataset.
- **Storage:** Local **NVMe SSDs** on **XFS**. ScyllaDB measures disk capacity at setup (iotune) and schedules I/O against it.
- **Network:** Minimum **10 Gbps** for operational workloads.

`scylla_setup` applies kernel, IRQ-affinity, and NIC optimizations automatically — always run it.

### The Row Cache

ScyllaDB's **row cache** stores deserialized rows and replaces reliance on the OS page cache. A high **cache hit ratio** is the single biggest read-latency lever.

```bash
# Cache hit/miss ratios and sizes per shard
nodetool info | grep -i cache

# Per-table cache statistics
nodetool tablestats store.orders | grep -i "cache"
```

For **analytical / scan** workloads that read data once, bypass the cache to avoid evicting hot operational data (**cache pollution**):

```cql
SELECT * FROM store.events WHERE day = '2026-05-29' BYPASS CACHE;
```

### Compaction and I/O Tuning

Background compaction competes with foreground queries for disk. ScyllaDB's I/O scheduler already prioritizes queries, but you can throttle compaction throughput:

```bash
# Cap compaction throughput (MB/s); 0 = unlimited
nodetool setcompactionthroughput 64

# Limit concurrent compactors
nodetool setconcurrentcompactors 4
```

### Workload Prioritization with Service Levels

A core differentiator: **workload prioritization** lets one cluster safely serve a latency-sensitive **operational** workload and a throughput-hungry **analytical/batch** workload, preventing the latter from starving the former. It is implemented with **service levels** and the Seastar I/O/CPU scheduler.

A **service level** defines:

- **shares** — relative priority (think weighted CPU/IO fair-share). A 1000-share workload gets ~2x the resources of a 500-share workload under contention.
- **timeout** — per-operation timeout for the workload.
- **workload_type** — `unspecified`, `interactive`, or `batch`.

```cql
-- Create two service levels with different priorities
CREATE SERVICE LEVEL oltp
  WITH shares = 1000
   AND workload_type = 'interactive'
   AND timeout = 500ms;

CREATE SERVICE LEVEL analytics
  WITH shares = 200
   AND workload_type = 'batch'
   AND timeout = 30s;
```

Service levels are attached to **roles**, so connections authenticated as that role inherit the priority:

```cql
-- Bind a role to a service level
ATTACH SERVICE LEVEL oltp TO app_user;
ATTACH SERVICE LEVEL analytics TO etl_user;

-- Inspect configured service levels
LIST ALL SERVICE LEVELS;
LIST ATTACHED SERVICE LEVELS;
```

Under contention, the operational role (1000 shares) gets the lion's share of CPU and I/O, keeping p99 latency stable while the ETL job proceeds with whatever capacity remains.

### Connecting Service Levels with BYPASS CACHE

A complete analytical setup combines low shares, a long timeout, and cache bypass:

```cql
CREATE SERVICE LEVEL analytics WITH shares = 200 AND workload_type = 'batch';
ATTACH SERVICE LEVEL analytics TO etl_user;
-- In the ETL queries:
SELECT * FROM store.events WHERE day = ? BYPASS CACHE;
```

### Query and Driver-Side Tuning

- Use **prepared statements** and **token/shard-aware** routing (Chapter 7).
- Choose the right **consistency level** — `LOCAL_QUORUM`, not `QUORUM`/`ALL`, in multi-DC.
- **Page** large reads; avoid `ALLOW FILTERING` and unbounded scans.
- Avoid **large/hot partitions** (Chapter 4) — they pin one shard and create latency outliers.
- Batch only **within a partition** for atomicity, never for bulk loading.

### Diagnosing Latency

```bash
# Per-operation latency histograms (read/write percentiles)
nodetool proxyhistograms

# Per-table coordinator + replica latency
nodetool tablehistograms store.orders

# Detect hot partitions causing imbalance
nodetool toppartitions store.orders 5000
```

CQL tracing pinpoints slow queries end-to-end:

```cql
TRACING ON;
SELECT * FROM store.orders WHERE user_id = 8d...;
TRACING OFF;
```

### Benchmarking

Use `cassandra-stress` (CQL) or `latte`/`tlp-stress` to validate sizing against your schema before production. Always benchmark with **realistic payloads and partition distributions**, and watch the Monitoring Stack (Chapter 9) for saturation.

### Key Takeaways

- Size for **~12.5K ops/sec per physical core**; use NVMe SSD on XFS and ≥10 Gbps networking, and always run **`scylla_setup`**.
- Maximize the **row cache hit ratio**; use **`BYPASS CACHE`** for scan/analytics to prevent cache pollution.
- **Workload prioritization** via **service levels** (shares, timeout, workload_type) attached to roles lets operational and analytical workloads coexist without starvation.
- Tune compaction throughput, use shard-aware prepared statements with `LOCAL_QUORUM`, and avoid `ALLOW FILTERING` and hot partitions.
- Diagnose with `proxyhistograms`, `tablehistograms`, `toppartitions`, and CQL `TRACING`.
