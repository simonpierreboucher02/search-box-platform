# OpenTSDB
## 27. Real-World Use Cases

OpenTSDB was born at StumbleUpon to monitor a growing fleet, and over the years it has been
deployed at large scale across many industries. This topic surveys concrete use cases and
the architectural patterns each one drives.

### Use Case 1: Infrastructure And Systems Monitoring

The original and still most common use: collecting OS- and process-level metrics from a
fleet of servers.

- **Data:** `sys.cpu.*`, `sys.mem.*`, `df.bytes.*`, `net.*`, per host.
- **Collection:** `tcollector` on every host with standardized `EXTRA_TAGS` (`dc`, `env`).
- **Scale driver:** thousands to tens of thousands of hosts × dozens of metrics × seconds.
- **Pattern:** salted `tsdb` table, write/read TSD pools, Grafana dashboards, Bosun alerts.

Datto, for example, documented building OpenTSDB to monitor **10,000 hosts**, tuning HBase
regions and salting to absorb the write rate.

### Use Case 2: Application And Service Metrics

Instrumenting applications to emit business and latency metrics.

- **Data:** `http.requests{status,endpoint}`, `app.latency.p99{service}`,
  `queue.depth{queue}`.
- **Collection:** apps push via `/api/put` (batched JSON) or through a sidecar/agent.
- **Query patterns:** group-by `endpoint`/`status`, percentile aggregators, rate of requests.
- **Watch-out:** keep `endpoint` cardinality bounded (template, don't use raw URLs).

### Use Case 3: Network And Telecom Monitoring

ISPs and telecoms ingest interface counters from huge numbers of devices via SNMP.

- **Data:** `if.octets.in/out{device,iface}`, `if.errors{...}` — classic counters.
- **Query:** `rate{counter,,...}` to turn octet counters into bandwidth.
- **Scale driver:** millions of interface counters polled frequently.
- **Pattern:** rate conversion at query time, rollups for long-term capacity trends.

### Use Case 4: IoT And Sensor Telemetry

Industrial and consumer IoT generating continuous sensor streams.

- **Data:** `sensor.temp{device,site}`, `sensor.vibration{...}`, often millisecond-resolution.
- **Scale driver:** vast device fleets, high sample rates, long retention for analysis.
- **Pattern:** millisecond timestamps, tiered retention (short raw TTL + long rollups),
  downstream anomaly detection reading via the API. Research deployments have used OpenTSDB
  as the store behind anomaly-detection pipelines for power-generating assets.

### Use Case 5: Financial And Market Data

Capturing high-frequency time series for analytics (not order execution).

- **Data:** `price{symbol,exchange}`, `volume{...}` at sub-second cadence.
- **Scale driver:** extreme write rates on a bounded symbol universe (low cardinality, high
  frequency).
- **Pattern:** millisecond resolution, salting, long raw retention for backtesting.

### Use Case 6: Capacity Planning And Trend Analysis

Long-horizon analysis of resource usage to plan growth.

- **Data:** the same infra/app metrics, queried over months/years.
- **Pattern:** **rollups** (hourly/daily) with multi-year TTL while raw data ages out after
  weeks; queries use `rollupUsage: ROLLUP_FALLBACK`.

### Cross-Cutting Architectural Patterns

| Pattern | Where it appears |
|---------|------------------|
| **Salting + pre-split** | Any high write-rate deployment. |
| **Write/read TSD pools** | Mixed ingest + heavy dashboards. |
| **tcollector with EXTRA_TAGS** | Fleet-wide host monitoring. |
| **Rate at query time** | Network/telecom counters. |
| **Tiered retention + rollups** | IoT, capacity planning. |
| **Bounded cardinality discipline** | Every successful deployment. |

### A Reference Architecture

```
[hosts + apps + devices]
        |  tcollector / Telegraf / /api/put
        v
   [ Write TSD pool ] --+
                        |--> [ HBase (salted tsdb, pre-split, Snappy) ]
   [ Read  TSD pool ] --+        + tsdb-rollup-1h (multi-year)
        ^   ^
        |   |
   [Grafana] [Bosun]   (+ self-monitoring loop scraping /api/stats)
```

### Lessons From Production Deployments

- **Cardinality discipline is the #1 success factor** — bound tag values relentlessly.
- **Pre-assign UIDs** for the known schema before scaling ingest.
- **Separate read/write paths** so dashboards never starve ingestion.
- **Tier retention** with rollups to keep years of history affordable.
- **Monitor OpenTSDB with OpenTSDB** and alert on UID exhaustion early.

### Key Takeaways

- OpenTSDB excels at **infra, app, network, IoT, and financial** time series at large scale.
- Each use case drives recurring patterns: salting, rate-at-query, tiered retention, and
  read/write pool separation.
- Production success hinges on **bounded cardinality**, **UID pre-assignment**, and **tiered
  retention via rollups**.

### References

- Overview: https://opentsdb.net/overview.html
- Datto case study: https://datto.engineering/post/building-opentsdb-for-10-000-hosts
