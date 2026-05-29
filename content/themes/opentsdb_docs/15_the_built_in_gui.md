# OpenTSDB
## 15. The Built-In GUI

Every TSD ships a lightweight **web GUI** served on the same port as the API (default 4242).
It provides ad-hoc graphing, metric/tag autocomplete, and quick exploration without any
external dashboarding tool — ideal for debugging and one-off investigations.

### Accessing The GUI

Point a browser at the TSD root:

```
http://tsd-host:4242/
```

The main page is the **graph builder**. Static assets are served from the directory set by
`tsd.http.staticroot`, and rendered graphs are cached under `tsd.http.cachedir`.

### Required Setup

```properties
tsd.http.staticroot = /usr/share/opentsdb/static/
tsd.http.cachedir   = /tmp/opentsdb
```

For server-side PNG rendering, **GnuPlot** must be installed on the TSD host:

```bash
sudo apt-get install -y gnuplot-nox
```

Without GnuPlot the GUI can still build queries but cannot render the static graph image.

### Building A Graph

The graph UI exposes the same primitives as the query API:

1. **From / To** — the time range (absolute or relative like `1h-ago`).
2. **Metric** — start typing; autocomplete (`/api/suggest`) offers matches.
3. **Tags** — add `tagk=tagv` filters; values autocomplete too.
4. **Aggregator** — `sum`, `avg`, `max`, etc.
5. **Rate** — checkbox to convert counters to per-second rates.
6. **Downsample** — interval + function (e.g., `5m-avg`).

Each metric you add becomes one line/area on the chart; you can stack multiple metrics.

### Graph Options

The GUI surfaces GnuPlot-style rendering options:

| Option | Effect |
|--------|--------|
| **y-range / y2-range** | Fix axis bounds; assign series to a secondary axis. |
| **Log scale** | Logarithmic y-axis. |
| **Style** | Line, points, or filled area. |
| **Key/legend** | Position and visibility of the legend. |
| **Nokey / Nocache** | Hide legend; bypass the render cache. |
| **WxH** | Output image dimensions. |

### The /q Endpoint

Behind the GUI, graphs are produced by the legacy **`/q`** endpoint, which accepts the
graph parameters and returns a PNG (or, with `png`/`json`/`ascii` flags, other formats):

```
http://tsd:4242/q?start=2h-ago&m=avg:sys.cpu.user{host=web01}&png
http://tsd:4242/q?start=2h-ago&m=avg:sys.cpu.user&ascii   # raw points as text
http://tsd:4242/q?start=2h-ago&m=avg:sys.cpu.user&json    # JSON + metadata
```

`ascii` is handy for piping data into shell tools; `png` embeds easily in wikis and emails.

### Autocomplete And Discovery

The search box uses **`/api/suggest`**:

```bash
curl 'http://tsd:4242/api/suggest?type=metrics&q=sys.&max=25'
curl 'http://tsd:4242/api/suggest?type=tagk&q=ho&max=25'
curl 'http://tsd:4242/api/suggest?type=tagv&q=web&max=25'
```

This makes the GUI a fast way to discover what metrics and tags actually exist in your
store.

### Strengths And Limits

**Strengths**
- Zero extra infrastructure — it is part of the TSD.
- Instant ad-hoc graphing and metric discovery.
- Great for verifying ingestion and debugging queries.

**Limits**
- No saved dashboards, alerting, templating, or auth.
- Server-side PNG rendering is dated compared to modern JS charts.
- Not meant for end-user dashboards — use **Grafana** for that (see integrations).

### Sharing Graphs

Because graphs are plain URLs to `/q` or `/#...`, you can bookmark or paste them. A `/q?...&png`
URL is a stable image link you can embed anywhere.

### Key Takeaways

- The GUI is built into the TSD on port **4242**; configure `staticroot`/`cachedir` and
  install **GnuPlot** for rendering.
- It mirrors the query API: metric, tags, aggregator, rate, downsample.
- The **`/q`** endpoint backs it and emits `png`, `ascii`, or `json`.
- Use it for **ad-hoc exploration and debugging**; use Grafana for production dashboards.

### References

- HTTP API / GUI: https://opentsdb.net/http-api.html
- /api/suggest: https://opentsdb.net/docs/build/html/api_http/suggest.html
