# InfluxDB
## 22. Visualization with Grafana and Explorer

### Visualization Options

Time series data is only useful when you can see it. The main visualization tools for InfluxDB are:

- **Grafana** — the de facto open source dashboarding platform; first-class InfluxDB support.
- **InfluxDB Explorer** — InfluxData's modern UI for InfluxDB 3 (query, ingest preview, dashboards).
- **InfluxDB 2.x UI** — the built-in Data Explorer and dashboards in v2.
- **Chronograf** — the legacy TICK-stack UI (largely superseded).

### InfluxDB Explorer (v3)

**InfluxDB Explorer** is the official UI companion for InfluxDB 3 Core and Enterprise. It provides a web interface to write data, run SQL/InfluxQL queries, browse schemas, and build visualizations. Recent releases added notable capabilities:

- **Explorer 1.8** introduced **streaming data subscriptions (beta)**, **line protocol preview** (see parsed schema and parse errors before writing), and **query history & saved queries**.

Explorer typically runs as a separate container alongside InfluxDB:

```bash
docker run -d -p 8888:8888 \
  -e INFLUXDB_HOST=http://influxdb3:8181 \
  influxdata/influxdb3-explorer
```

### Connecting Grafana to InfluxDB 3

Grafana ships an **InfluxDB data source** that supports SQL, InfluxQL, and Flux depending on version. For InfluxDB 3:

1. In Grafana, add a new **InfluxDB** data source.
2. Choose the **query language**: **SQL** (recommended for v3) or **InfluxQL**.
3. Set the URL to your InfluxDB 3 host (e.g., `http://influxdb3:8181`).
4. Configure authentication with your **API token** (as a custom header `Authorization: Bearer apiv3_...` or the data source's token field).
5. Set the **database** name.

For SQL queries, Grafana sends queries to the v3 query API; for InfluxQL it uses the InfluxQL endpoint.

### Example Grafana Panel Queries

**SQL panel (v3)** — use Grafana macros for the dashboard time range:

```sql
SELECT
  date_bin(INTERVAL '$__interval', time) AS time,
  mean(temp) AS temp
FROM home
WHERE $__timeFilter(time)
  AND room = '$room'
GROUP BY 1
ORDER BY 1
```

**InfluxQL panel (any version)**:

```sql
SELECT mean("temp")
FROM "home"
WHERE $timeFilter AND "room" = '$room'
GROUP BY time($__interval) FILL(null)
```

### Connecting Grafana to InfluxDB 2.x (Flux)

For v2, the InfluxDB data source uses **Flux** (or InfluxQL via the v1-compatible API):

```flux
from(bucket: "metrics")
  |> range(start: v.timeRangeStart, stop: v.timeRangeStop)
  |> filter(fn: (r) => r._measurement == "home" and r._field == "temp")
  |> aggregateWindow(every: v.windowPeriod, fn: mean)
```

Set the data source token, org, and default bucket in the connection settings.

### Dashboard Variables (Templating)

Grafana template variables make dashboards reusable. Populate a `room` variable from the data:

```sql
-- SQL variable query (v3)
SELECT DISTINCT room FROM home WHERE time >= now() - INTERVAL '7 days'
```

```sql
-- InfluxQL variable query
SHOW TAG VALUES FROM "home" WITH KEY = "room"
```

Reference it in panels as `$room`.

### Visualization Best Practices

| Practice | Why |
|----------|-----|
| Use `$__interval` / `windowPeriod` | Match aggregation to zoom level |
| Always apply the time filter macro | Prevent full scans |
| Query downsampled tables for long ranges | Faster dashboards |
| Use template variables | Reusable, parameterized dashboards |
| Pick appropriate panel types | Time series, stat, gauge, heatmap, table |
| Set sensible refresh intervals | Avoid hammering the database |
| Read-only Grafana token | Least privilege |

### Alerting in Grafana

Grafana's unified alerting can evaluate InfluxDB queries on a schedule and notify via Slack, PagerDuty, email, etc. This is a common alternative to in-database alerting, keeping query and alert logic together with dashboards.

### Key Takeaways

- **Grafana** is the primary visualization tool; **InfluxDB Explorer** is the official v3 UI (query, ingest preview, dashboards).
- For v3, configure the Grafana InfluxDB data source with **SQL or InfluxQL** and a **bearer token**; use **`$__timeFilter`** and `date_bin`.
- Use **template variables** and query **downsampled tables** for responsive dashboards.
- Grafana **alerting** can run InfluxDB queries and notify external channels.
