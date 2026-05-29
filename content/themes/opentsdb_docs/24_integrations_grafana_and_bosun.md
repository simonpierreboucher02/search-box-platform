# OpenTSDB
## 24. Integrations: Grafana And Bosun

OpenTSDB's HTTP API makes it a first-class backend for the broader observability ecosystem.
The two most important integrations are **Grafana** (visualization) and **Bosun**
(alerting), both purpose-built to work with OpenTSDB. This topic also touches on ingestion
agents that speak the OpenTSDB protocol.

### Grafana As A Data Source

Grafana ships a native **OpenTSDB data source**. Configure it pointing at your TSD VIP:

```
Type:    OpenTSDB
URL:     http://tsd-vip:4242
Version: ==2.4
Resolution: second
```

You also choose the **lookup limit** and **download limit**. Once added, Grafana panels
issue `/api/query` requests for you.

### Building Grafana Panels

The OpenTSDB query editor mirrors the API:

- **Metric** — with autocomplete backed by `/api/suggest`.
- **Aggregator** — `sum`, `avg`, `max`, etc.
- **Down sample** — interval + function (e.g., `1m` `avg`).
- **Filters / Tags** — supports **wildcards, regular expressions, and exclusion** patterns.
- **Rate** — toggle counter-to-rate conversion with counter/reset options.

### Dynamic Aliases And Templating

Grafana substitutes tag values into series names using **`$tag_<tagname>`**:

```
Alias: $tag_host - $tag_dc
```

Combine with **dashboard variables** (e.g., a `host` variable populated via the suggest API)
for templated, reusable dashboards:

```
Variable query:  metrics(sys.cpu.user)         # list metrics
                 tag_values(sys.cpu.user, host) # list host tag values
```

This turns one dashboard into a per-host/per-DC explorer.

### Grafana Performance Tips

- Push **downsampling** to OpenTSDB so panels return fewer points.
- Use **explicitTags**-style precise filters where possible.
- Set sensible Grafana lookup/download limits so a wide panel can't overload a TSD.
- Use a dedicated **read TSD pool** behind the Grafana data-source URL.

### Bosun For Alerting

**Bosun** (from Stack Exchange) is a monitoring and alerting system designed around
OpenTSDB. It indexes OpenTSDB metadata and provides a powerful expression language for alert
rules.

Configure Bosun's OpenTSDB backend:

```toml
# bosun.toml
tsdbHost = "tsd-vip:4242"
```

### Bosun Expressions

Bosun expressions query OpenTSDB and apply math/reduction. A simple high-CPU alert:

```
alert high_cpu {
    template = cpu
    $series = q("avg:5m-avg:sys.cpu.user{host=*}", "10m", "")
    $avg = avg($series)
    crit = $avg > 90
    warn = $avg > 75
}
```

`q(query, start, end)` runs an OpenTSDB query; reduction functions (`avg`, `max`, `last`,
`percentile`) collapse the series into a number for `crit`/`warn` thresholds. Bosun filters
use `keyword:value` glob/literal matching (with the reserved `empty` for empty values).

### Bosun + Grafana Together

The **bosun-grafana-app** lets Grafana use Bosun as a data source and enables a **Query
Helper** that generates OpenTSDB queries from Bosun's indexed metadata — useful for building
dashboards that leverage Bosun expressions OpenTSDB alone cannot express.

### Ingestion Integrations

Many agents push to OpenTSDB via the telnet/HTTP protocol:

| Tool | Mechanism |
|------|-----------|
| **tcollector** | Native OpenTSDB collection framework. |
| **Telegraf** | `outputs.opentsdb` plugin (telnet or HTTP). |
| **collectd** | `write_tsdb` plugin. |
| **Scollector** | Bosun's collector, OpenTSDB-native. |
| **proxyTSDB** | Buffering proxy supporting telnet and HTTP with RAM/disk buffering. |

Telegraf output config example:

```toml
[[outputs.opentsdb]]
  host = "http://tsd-vip"
  port = 4242
  http_batch_size = 1000
  http_path = "/api/put"
```

### Migration And Compatibility Glue

Tools like **VictoriaMetrics** can ingest the OpenTSDB protocol directly, easing migration:
point existing OpenTSDB writers at the new backend without changing agents.

### Key Takeaways

- **Grafana** has a native OpenTSDB data source with wildcard/regex filters, rate options,
  and `$tag_<name>` aliases plus templating via `/api/suggest`.
- **Bosun** is purpose-built for OpenTSDB alerting via its `q()` expression language.
- **bosun-grafana-app** bridges the two for richer dashboards.
- Many agents (**Telegraf, collectd, Scollector, proxyTSDB**) speak the OpenTSDB protocol.

### References

- Grafana OpenTSDB: https://grafana.com/docs/grafana/latest/datasources/opentsdb/query-editor/
- Bosun expressions: https://bosun.org/expressions
