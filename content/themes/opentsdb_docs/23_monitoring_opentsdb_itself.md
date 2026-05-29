# OpenTSDB
## 23. Monitoring OpenTSDB Itself

A monitoring system you cannot monitor is a liability. OpenTSDB conveniently emits rich
internal statistics that you can scrape — and, satisfyingly, **store back into OpenTSDB
itself** — to watch ingestion health, query performance, HBase interaction, and UID usage.

### The /api/stats Endpoint

The primary source of truth is `/api/stats`, which returns OpenTSDB's own metrics in
queryable form:

```bash
curl http://tsd:4242/api/stats
```

Each entry looks like a data point — metric, value, and tags — for example:

```json
[
  { "metric": "tsd.rpc.received", "timestamp": 1465920000, "value": 12345678,
    "tags": { "type": "put", "host": "tsd1" } },
  { "metric": "tsd.hbase.latency_50pct", "timestamp": 1465920000, "value": 4,
    "tags": { "host": "tsd1" } }
]
```

Because the output is already in OpenTSDB's data shape, you can feed it straight back into
`/api/put`.

### Key Internal Metrics To Watch

| Metric family | What it tells you |
|---------------|-------------------|
| `tsd.rpc.received` | Requests received by type (`put`, `query`, …) — ingest/query rate. |
| `tsd.rpc.errors` | RPC errors — rising = trouble. |
| `tsd.connectionmgr.connections` | Open client connections — saturation signal. |
| `tsd.hbase.latency_*pct` | HBase RPC latency percentiles — storage health. |
| `tsd.hbase.rpcs` | Volume of HBase RPCs by type (get/put/scan/delete). |
| `tsd.uid.cache.hit` / `.miss` | UID cache efficiency — high miss = churn/contention. |
| `tsd.uid.ids-used` / `.ids-available` | **UID exhaustion** early warning. |
| `tsd.compaction.count` | Row compaction activity. |
| `tsd.datapoints.added` | Throughput of stored points. |
| `tsd.jvm.ramfree` / `tsd.jvm.gc.*` | JVM heap and GC behavior. |

### Self-Monitoring Loop

The recommended pattern: a small collector periodically scrapes `/api/stats` from each TSD
and writes the results back into OpenTSDB with a `host` tag:

```bash
#!/bin/bash
TSDS="tsd1 tsd2 tsd3"
for t in $TSDS; do
  curl -s "http://$t:4242/api/stats" \
    | curl -s -X POST "http://tsd-vip:4242/api/put?details" \
        -H 'Content-Type: application/json' --data-binary @-
done
```

tcollector also ships a collector that does exactly this. Now you can graph TSD health in
Grafana alongside everything else.

### Critical Alerts

Set alerts on:

1. **UID exhaustion** — `tsd.uid.ids-available` per type trending toward zero. This is
   catastrophic and slow to fix; alert early (e.g., at 80% used).
2. **HBase latency** — `tsd.hbase.latency_99pct` spiking indicates storage trouble that will
   stall writes and queries.
3. **RPC errors** — sustained `tsd.rpc.errors`.
4. **Connection saturation** — `tsd.connectionmgr.connections` near limits.
5. **GC pauses** — long pauses risk dropped writes and HBase session timeouts.
6. **Ingestion gaps** — flat or dropping `tsd.datapoints.added` means collectors stopped.

### Health Checks

- **Liveness:** `GET /api/version` returns 200 with version JSON.
- **Readiness:** `GET /api/stats` returns and HBase latency is sane.
- Use these in the load balancer to eject unhealthy TSDs.

### JMX And JVM Monitoring

The TSD is a JVM; expose JMX (or a JMX exporter) to capture heap, GC, and thread metrics
beyond what `/api/stats` provides. Correlate GC pauses with HBase latency spikes.

### Monitoring The Storage Tier

Don't forget HBase: RegionServer request rates, memstore size, flush/compaction queues,
HFile counts, block-cache hit ratio, and ZooKeeper health. Many shops route HBase JMX
metrics into OpenTSDB too, closing the loop.

### Dashboards To Build

- **Ingestion overview:** `tsd.datapoints.added`, `tsd.rpc.received{type=put}`,
  `tsd.rpc.errors`.
- **Query health:** `tsd.rpc.received{type=query}`, HBase scan latency.
- **Capacity:** `tsd.uid.ids-used` vs `available` per type, storage growth.
- **JVM:** heap free, GC pause times per TSD.

### Key Takeaways

- **`/api/stats`** emits OpenTSDB's own metrics in put-ready form — store them back into
  OpenTSDB.
- Alert early on **UID exhaustion**, **HBase latency**, RPC errors, and GC pauses.
- Use `/api/version` + `/api/stats` for LB health checks.
- Monitor the **HBase tier** too and graph everything together in Grafana.

### References

- /api/stats: https://opentsdb.net/docs/build/html/api_http/stats/index.html
- tcollector: https://opentsdb.net/docs/build/html/user_guide/utilities/tcollector.html
