# OpenTSDB
## 18. HBase Tuning For OpenTSDB

Because OpenTSDB stores everything in HBase, the backing cluster's health and tuning
ultimately determine throughput and latency. This topic covers the HBase-side settings that
matter most for an OpenTSDB workload — a write-heavy, time-ordered, scan-on-read pattern.

### The OpenTSDB Workload Profile

- **Writes:** enormous numbers of small puts, append-heavy, time-ordered.
- **Reads:** range scans over contiguous row keys, often large.
- **Compaction churn:** OpenTSDB's own row compaction plus HBase's HFile compaction.

This profile stresses the **write path** (memstore, WAL, flushes) and **scan throughput**.

### Region Distribution: Salting And Pre-Splitting

Time-ordered keys cause **region hotspotting** — the newest data all lands on one region.
Two complementary fixes:

1. **Salting** (TSD-side): prepend hash bytes so writes spread across buckets/regions.
   ```properties
   tsd.storage.salt.width   = 1
   tsd.storage.salt.buckets = 20
   ```
2. **Pre-splitting** (HBase-side): create the `tsdb` table with multiple regions up front so
   writes are distributed from the first point.

Match `salt.buckets` to a multiple of your RegionServer count for even spread.

### Column Family Settings On `tsdb`

Tune the `t` family for compactness and fast scans:

```
hbase> alter 'tsdb', {NAME => 't',
  COMPRESSION         => 'SNAPPY',
  DATA_BLOCK_ENCODING => 'DIFF',
  BLOOMFILTER         => 'ROW',
  BLOCKSIZE           => 65536 }
```

| Setting | Why |
|---------|-----|
| `COMPRESSION=SNAPPY` | 2–4x storage reduction, cheap CPU. |
| `DATA_BLOCK_ENCODING=DIFF` (or `FAST_DIFF`) | Exploits near-identical adjacent row keys. |
| `BLOOMFILTER=ROW` | Skips HFiles that lack a row, speeding lookups. |
| `BLOCKSIZE` | Larger blocks favor scans; smaller favor point reads. |

### Memstore And Flush Tuning

Write-heavy workloads need generous memstore and well-timed flushes:

```xml
<property><name>hbase.regionserver.global.memstore.size</name><value>0.4</value></property>
<property><name>hbase.hregion.memstore.flush.size</name><value>134217728</value></property>
<property><name>hbase.hregion.memstore.block.multiplier</name><value>4</value></property>
```

- Raise the global memstore fraction for write-dominant clusters.
- A larger flush size produces bigger HFiles (fewer, larger compactions).

### Block Cache

Reads benefit from a large block cache, but write-heavy OpenTSDB clusters often favor
memstore over cache. Balance them:

```xml
<property><name>hfile.block.cache.size</name><value>0.3</value></property>
```

Consider the **BucketCache** (off-heap/L2) for large read working sets without GC pressure.

### Compaction (HBase HFile Compaction)

Distinguish two compactions: **OpenTSDB row compaction** (TSD-side, collapsing hourly
columns) and **HBase compaction** (merging HFiles). For HBase compactions:

```xml
<property><name>hbase.hstore.compactionThreshold</name><value>3</value></property>
<property><name>hbase.hstore.blockingStoreFiles</name><value>16</value></property>
```

Stagger or throttle major compactions (often disabled on a schedule and run manually
off-peak) to avoid I/O storms that stall writes.

### WAL And Durability

The Write-Ahead Log protects against RegionServer crashes. For absolute throughput some
deployments relax WAL durability per-table, but this risks data loss — keep WAL on for
production unless you fully accept the trade-off.

### Region Sizing

```xml
<property><name>hbase.hregion.max.filesize</name><value>10737418240</value></property>
```

Larger max region size (e.g., 10–20 GB) means fewer regions to manage; too large hurts
recovery and balancing. Tune to your data rate and RegionServer count.

### GC And Heap On RegionServers

RegionServers are JVMs too. Use **G1GC**, size heap to fit memstore + block cache + overhead,
and enable off-heap BucketCache to keep on-heap pressure manageable. Monitor for long GC
pauses that trigger ZooKeeper session timeouts (which cause region reassignment).

### ZooKeeper

Run a **3- or 5-node** ensemble on dedicated disks. ZK instability directly destabilizes
HBase, which directly takes down OpenTSDB writes and reads.

### Monitoring HBase For OpenTSDB

Watch: RegionServer request counts, memstore size, flush/compaction queues, HFile counts,
block cache hit ratio, and RPC latency. Feed these back into OpenTSDB itself for a tidy
self-monitoring loop.

### Key Takeaways

- Combat hotspotting with **salting + pre-splitting**, aligned to RegionServer count.
- Tune the `t` family: **Snappy + DIFF encoding + ROW bloom**.
- Favor **memstore** sizing for write-heavy ingest; balance with block cache for reads.
- Control HBase **compactions**, keep **ZooKeeper** healthy, and use **G1GC** on
  RegionServers.

### References

- HBase schema/tuning: https://opentsdb.net/docs/build/html/user_guide/backends/hbase.html
- Apache HBase book: https://hbase.apache.org/book.html
