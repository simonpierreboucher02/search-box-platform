# OpenTSDB
## 17. Performance Tuning

OpenTSDB performance is governed by three layers: the **TSD** (JVM, threads, caches), the
**query patterns** clients use, and the **HBase** backing store (covered separately in the
next topic). This topic focuses on tuning the TSD and the query path.

### Write-Path Tuning

The TSD buffers incoming points and flushes them to HBase periodically. Key knobs:

```properties
# How often (ms) buffered edits flush to HBase
tsd.storage.flush_interval = 1000

# Worker threads handling network I/O
tsd.network.worker_threads = 16

# Use NIO async I/O
tsd.network.async_io = true
```

- **Larger flush intervals** batch more edits per HBase RPC (higher throughput, slightly
  higher loss window on crash).
- **More worker threads** help saturate many client connections, up to CPU limits.
- Front many TSDs with a load balancer to scale writes horizontally — a single TSD has a
  ceiling.

### Compaction Vs. Appends

How rows are written affects both write and read cost:

```properties
tsd.storage.enable_compaction = true    # collapse hourly columns after the hour
tsd.storage.enable_appends    = false   # alternative: append into one column
```

**Appends** (`enable_appends=true`) write each hour's points into a single HBase column
incrementally, avoiding separate TSD compaction passes and reducing query-time network
traffic — at the cost of HBase read-modify-write on each append. Choose based on your
write/read ratio (detailed in the compaction topic).

### UID Cache Tuning

The TSD caches name↔UID mappings. A large cache avoids repeated `tsdb-uid` reads:

```properties
# Random UID assignment reduces hot-row contention on new names (2.2+)
tsd.core.uid.random_metrics = true
```

Pre-assign UIDs and keep tag cardinality bounded so the cache stays warm and assignment
contention stays low.

### JVM And GC

```bash
export JVMARGS="-Xms6g -Xmx6g \
  -XX:+UseG1GC -XX:MaxGCPauseMillis=200 \
  -XX:+AlwaysPreTouch -XX:+HeapDumpOnOutOfMemoryError"
```

Keep heap **fixed** (`Xms == Xmx`) to avoid resize pauses, and use **G1GC** with a pause
target. Avoid oversized heaps; the OS page cache and HBase do most caching.

### Query-Path Tuning

The biggest query wins are in **how clients query**, not server config:

1. **Bound the time range** — never query "all time."
2. **Use `explicitTags`** when all tag keys are known — skips irrelevant rows.
3. **Downsample** wide ranges so fewer points are materialized.
4. **Avoid high-cardinality scans** — a query matching millions of series will be slow no
   matter what.
5. **Use rollups** for very wide ranges (months/years).

### Query Limits And Timeouts

Protect the TSD from runaway queries:

```properties
tsd.query.timeout = 0                 # max ms per query (0 = unlimited; set a real value!)
tsd.query.limits.bytes.default = 0    # cap bytes scanned per query
tsd.query.limits.data_points.default = 0  # cap points returned
```

Setting sane non-zero limits prevents a single bad dashboard from exhausting heap or
RegionServer I/O.

### Caching Query Results

For dashboards that re-run identical queries, put a cache in front (Grafana's own caching,
or an HTTP cache). The legacy `/q` graph endpoint caches rendered PNGs under
`tsd.http.cachedir`.

### Monitoring To Find Bottlenecks

`/api/stats` exposes counters that pinpoint problems:

```bash
curl http://tsd:4242/api/stats | grep -E 'hbase|uid|datapoints|connectionmgr'
```

Watch for rising HBase RPC latency, UID cache miss rate, and rejected/queued connections.

### Throughput Checklist

| Goal | Lever |
|------|-------|
| More write throughput | More TSDs + LB; larger flush interval; batched `/api/put`. |
| Lower write loss window | Smaller flush interval; `?sync` for critical writes. |
| Faster queries | `explicitTags`, downsample, bounded range, rollups. |
| Lower GC pauses | Fixed-size heap + G1GC. |
| Less UID contention | Pre-assign + random UID + bounded cardinality. |

### Key Takeaways

- Scale **writes** by adding TSDs behind a load balancer and batching `/api/put`.
- Tune `flush_interval`, worker threads, and the compaction/append mode to your workload.
- Most **query** speed comes from clients: bounded ranges, `explicitTags`, downsampling,
  rollups.
- Fix heap size, use **G1GC**, set query timeouts/limits, and watch `/api/stats`.

### References

- Configuration: https://opentsdb.net/docs/build/html/user_guide/configuration.html
- Writing data: https://opentsdb.net/docs/build/html/user_guide/writing/index.html
