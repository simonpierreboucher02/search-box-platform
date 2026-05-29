# OpenTSDB
## 2. Architecture And HBase Backing Store

OpenTSDB's architecture is deliberately simple: a fleet of **stateless TSD daemons** in
front of a **shared HBase cluster**. Understanding how these layers interact — and why the
TSD holds no durable state — is the key to operating OpenTSDB at scale.

### The Three Tiers

```
        +-------------+   +-------------+   +-------------+
        | tcollector  |   | tcollector  |   |  app/agent  |   (data sources)
        +------+------+   +------+------+   +------+------+
               |                 |                 |
               v                 v                 v
        +-------------------------------------------------+
        |   TSD   |   TSD   |   TSD   |   TSD   | ... (N)  |  (stateless daemons)
        +-------------------------------------------------+
               |   |   |   |   (HBase RPC / AsyncHBase)
               v   v   v   v
        +-------------------------------------------------+
        |     Apache HBase (RegionServers + HDFS)         |  (storage)
        |     coordinated by Apache ZooKeeper             |
        +-------------------------------------------------+
```

1. **Data sources** — agents like `tcollector`, applications, or anything that speaks the
   telnet `put` or HTTP `/api/put` protocol.
2. **TSDs** — the Java daemons that accept writes, encode them, write to HBase, and serve
   queries by scanning HBase.
3. **HBase** — the durable, sorted, distributed key-value store, itself layered on
   **HDFS** and coordinated by **ZooKeeper**.

### The TSD Is Stateless

Each TSD is **independent: no master, no shared state, no peer coordination**. This is the
property that makes OpenTSDB scale:

- Any TSD can accept any write.
- Any TSD can answer any query.
- You can add or remove TSDs at will, behind a load balancer.
- A TSD crash loses only in-flight buffered points (mitigated by client retries).

The only shared state lives in **HBase** (the data, UID mappings, and metadata). TSDs keep
in-memory **caches** (notably the UID name↔ID cache), but these are derived from HBase and
rebuildable.

### How Writes Flow

1. A data point arrives at a TSD.
2. The TSD resolves the **metric, tagk, and tagv strings to UIDs**, consulting its cache or
   the `tsdb-uid` table (assigning new UIDs if needed).
3. It constructs the HBase **row key** (salt + metric UID + base timestamp + tag UIDs) and
   the **column qualifier** (offset within the hour + value encoding flags).
4. It issues an asynchronous HBase `put` via **AsyncHBase**, a fully async HBase client.

### How Reads Flow

1. A query specifies a metric, time range, tag filters, and aggregator.
2. The TSD resolves names to UIDs and computes the range of row keys to scan.
3. It issues HBase **scans**, optionally with server-side filters.
4. Returned points are **deserialized, grouped, interpolated, aggregated, and
   downsampled** in the TSD before being serialized back to the client.

### AsyncHBase: The Glue

OpenTSDB uses **AsyncHBase**, a high-throughput, fully asynchronous, non-blocking HBase
client. Asynchrony lets a single TSD juggle huge numbers of concurrent HBase RPCs without a
thread per request, which is essential for high write and scan rates.

### Why HBase?

HBase gives OpenTSDB exactly the primitives a TSDB needs:

- **Sorted row keys** — time-contiguous data lands in adjacent rows, making time-range
  scans sequential and fast.
- **Horizontal scaling** — RegionServers split and rebalance regions automatically.
- **High write throughput** — LSM-tree storage (memstore + HFiles) absorbs append-heavy
  workloads.
- **Sparse columns** — each row can hold many data points as columns without schema churn.

### The HBase Tables

OpenTSDB creates a small fixed set of tables:

| Table | Purpose |
|-------|---------|
| `tsdb` | The actual time series data points. |
| `tsdb-uid` | Bidirectional name ↔ UID mappings. |
| `tsdb-meta` | Optional per-series metadata. |
| `tsdb-tree` | Optional hierarchical browsing trees. |

### Failure Domains

- **TSD failure** — clients reconnect to another TSD; no data lost beyond unflushed
  buffers.
- **RegionServer failure** — HBase reassigns regions; brief unavailability for affected key
  ranges.
- **ZooKeeper quorum loss** — HBase becomes unavailable; run an odd-sized ZK ensemble
  (3 or 5 nodes).

### Key Takeaways

- Architecture = **stateless TSDs** + **shared HBase**, with **ZooKeeper** coordinating
  HBase.
- TSDs scale linearly because they share nothing but the backing store.
- **AsyncHBase** provides the non-blocking RPC layer.
- HBase's sorted, sparse, horizontally scalable model is a natural fit for time series.

### References

- Architecture overview: https://opentsdb.net/overview.html
- HBase schema: https://opentsdb.net/docs/build/html/user_guide/backends/hbase.html
