# OpenSearch
## 9. Performance, Scaling, and Monitoring

A healthy OpenSearch deployment balances **indexing throughput**, **search latency**, and **resource efficiency**. This chapter covers tuning, scaling strategies, and observability.

### Hardware and JVM Fundamentals

- **Heap:** set `-Xms` = `-Xmx` = **~50% of RAM**, and keep it **below ~32 GB** to retain compressed object pointers. The other half of RAM serves the OS filesystem cache, which Lucene relies on heavily.
- **Storage:** use **local NVMe/SSD**; avoid networked storage for hot data.
- **CPU:** more cores improve concurrent indexing and search.
- **Memory lock:** enable `bootstrap.memory_lock: true` to prevent the heap from swapping.

### Indexing Performance Tuning

| Lever | Recommendation |
|-------|---------------|
| **Refresh interval** | Raise `index.refresh_interval` to **30s+** for heavy indexing (default 1s makes docs searchable quickly but costs throughput) |
| **Replicas during bulk load** | Set `number_of_replicas: 0` during initial loads, then restore — replicas duplicate indexing work |
| **Bulk size** | Start at **5–15 MiB** per bulk request; increase until throughput plateaus |
| **Translog** | Increase `index.translog.flush_threshold_size` (e.g., 1gb) to flush less often; consider `durability: async` for ingestion-tolerant workloads |
| **Auto-generated IDs** | Let OpenSearch assign `_id` to skip the version lookup on every doc |
| **Disable `_source`/fields** | Drop indexing of fields you never query (rarely worth losing `_source`) |

```json
PUT /bulk-load-index/_settings
{
  "index": {
    "refresh_interval": "30s",
    "number_of_replicas": 0,
    "translog.flush_threshold_size": "1gb"
  }
}
```

### Search Performance Tuning

- **Use filter context** for non-scoring criteria — results are cached.
- **Reduce returned fields** with `_source` filtering and avoid wildcards on large `text` fields.
- **Keep segment counts low** — one (or few) large segments per shard gives the best search latency; merging handles this automatically, but `_forcemerge` helps **read-only** indices.
- **Prefer `keyword`** for exact filters/sorts/aggregations over analyzed `text`.
- **Avoid deep pagination** — use `search_after` with PIT.
- **Index sorting** (`index.sort.field`) can speed up some queries and early termination.

```json
// Force-merge a read-only time-series index down to 1 segment per shard
POST /logs-2026.04/_forcemerge?max_num_segments=1
```

### Shard Sizing and Scaling Strategy

- Target **10–50 GB per shard**. Too many small shards waste heap (each shard has overhead); too few large shards limit parallelism and slow recovery.
- A rough heap budget is **fewer than ~25 shards per GB of heap** on a node.
- **Horizontal scaling:** add data nodes and let OpenSearch rebalance shards. More shards/replicas raise search and indexing parallelism.
- **Vertical scaling:** larger nodes (more CPU/RAM) help, but respect the 32 GB heap ceiling.
- **Workload separation:** use dedicated cluster-manager, data, ingest, and (since 2.x) dedicated **search** nodes to isolate indexing from search.

### Index Lifecycle with ISM

For time-series data, the **Index State Management (ISM)** plugin automates rollover, force-merge, replica reduction, migration to warm/cold tiers, and deletion.

```json
PUT /_plugins/_ism/policies/logs_policy
{
  "policy": {
    "default_state": "hot",
    "states": [
      {
        "name": "hot",
        "actions": [ { "rollover": { "min_size": "50gb", "min_index_age": "1d" } } ],
        "transitions": [ { "state_name": "warm", "conditions": { "min_index_age": "7d" } } ]
      },
      {
        "name": "warm",
        "actions": [ { "force_merge": { "max_num_segments": 1 } },
                     { "replica_count": { "number_of_replicas": 1 } } ],
        "transitions": [ { "state_name": "delete", "conditions": { "min_index_age": "30d" } } ]
      },
      { "name": "delete", "actions": [ { "delete": {} } ] }
    ]
  }
}
```

Pair ISM with **rollover** and a write alias so writes always go to the current index.

### Monitoring: Key APIs

```bash
GET /_cluster/health                 # green/yellow/red, shard counts
GET /_cluster/stats                  # cluster-wide stats
GET /_nodes/stats                    # per-node JVM, OS, thread pools, FS
GET /_cat/thread_pool?v              # queue/rejection counts per pool
GET /_cat/indices?v&s=store.size:desc
GET /_cat/shards?v                   # shard allocation & sizes
GET /_cat/allocation?v               # disk usage per node
GET /_nodes/hot_threads              # diagnose CPU hotspots
```

### Critical Metrics to Watch

| Metric | Why it matters |
|--------|---------------|
| **JVM heap usage / GC time** | Sustained >75% heap or long GC pauses signal pressure |
| **Thread pool rejections** | `write`/`search` rejections mean queues are saturated |
| **Indexing & search latency** | Track p50/p95/p99 over time |
| **Disk usage / watermarks** | Hitting `flood_stage` (95%) makes indices read-only |
| **CPU & I/O wait** | Bottleneck identification |
| **Pending tasks / cluster state size** | Cluster-manager pressure |

### Disk Watermarks

OpenSearch stops allocating shards at the **low watermark (85%)**, moves shards off nodes at the **high watermark (90%)**, and blocks writes at the **flood stage (95%)**:

```yaml
cluster.routing.allocation.disk.watermark.low: "85%"
cluster.routing.allocation.disk.watermark.high: "90%"
cluster.routing.allocation.disk.watermark.flood_stage: "95%"
```

### Slow Logs

Capture slow queries and indexing operations for troubleshooting:

```json
PUT /logs-2026/_settings
{
  "index.search.slowlog.threshold.query.warn": "5s",
  "index.search.slowlog.threshold.fetch.warn": "1s",
  "index.indexing.slowlog.threshold.index.warn": "10s"
}
```

### Observability Tooling

- **Performance Analyzer + RCA** — agent exposing detailed node metrics; pairs with the `PerfTop` CLI.
- **Prometheus exporter / `_prometheus/metrics`** (expanded in 3.5) — scrape metrics into Prometheus/Grafana.
- **OpenSearch Dashboards** — built-in cluster monitoring and alerting.
- **Alerting plugin** — define monitors and triggers on cluster metrics or query results.

### Caching

- **Query/request cache** — caches aggregation results of `size: 0` requests per shard.
- **Filter (query) cache** — caches filter-context bitsets.
- **Fielddata cache** — for aggregations/sorts on text fields (avoid; prefer keyword + doc_values).

### Key Takeaways

- Pin heap to ~50% RAM under 32 GB, use SSD/NVMe, lock memory, and leave the rest of RAM for the OS file cache.
- For indexing speed: raise `refresh_interval`, drop replicas during bulk loads, batch 5–15 MiB bulks, and tune the translog.
- For search speed: use filter context, keep segments low (force-merge read-only indices), filter `_source`, and avoid deep paging.
- Keep shards 10–50 GB, scale horizontally with workload-separated node roles, and automate lifecycle with ISM + rollover.
- Monitor heap/GC, thread-pool rejections, latency percentiles, and disk watermarks via `_cluster/health`, `_nodes/stats`, `_cat/*`, Performance Analyzer, and Prometheus.
