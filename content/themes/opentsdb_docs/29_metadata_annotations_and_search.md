# OpenTSDB
## 29. Metadata, Annotations, And Search

Beyond raw data points, OpenTSDB can store **metadata** about UIDs and time series,
**annotations** (events overlaid on graphs), and offers **search/suggest** endpoints to
discover what exists. These features power dashboards, navigation, and event correlation.

### Metadata Overview

Metadata is **optional** descriptive information stored in the `tsdb-meta` table:

- **UIDMeta** — info about a single metric, tagk, or tagv UID (display name, description,
  notes, custom key/values).
- **TSMeta** — info about an entire time series (identified by TSUID): units, data type,
  retention notes, description.

Metadata is **not** required to store or query data; it enriches discovery and tooling.

### Enabling Real-Time Metadata

Metadata can be generated automatically as new series appear:

```properties
tsd.core.meta.enable_realtime_ts  = true
tsd.core.meta.enable_realtime_uid = true
tsd.core.meta.enable_tsuid_tracking = true
tsd.core.meta.enable_tsuid_incrementing = true
```

With tracking enabled, the TSD records when each TSUID is seen and increments a counter,
enabling "last seen" and series-existence features. Note this adds write overhead, so enable
deliberately.

### Working With UIDMeta

```bash
# Read metadata for a UID
curl 'http://tsd:4242/api/uid/uidmeta?uid=000001&type=metric'

# Update it (description, display name, custom fields)
curl -X POST http://tsd:4242/api/uid/uidmeta \
  -H 'Content-Type: application/json' \
  -d '{
    "uid": "000001",
    "type": "metric",
    "displayName": "CPU User Time",
    "description": "Percent of CPU spent in user space",
    "custom": { "team": "infra", "unit": "percent" }
  }'
```

### Working With TSMeta

```bash
# Fetch metadata for a whole time series by TSUID
curl 'http://tsd:4242/api/uid/tsmeta?tsuid=000001000001000005'

# Update series-level metadata
curl -X POST http://tsd:4242/api/uid/tsmeta \
  -H 'Content-Type: application/json' \
  -d '{ "tsuid":"000001000001000005",
        "description":"web01 user CPU","units":"percent","dataType":"absolute" }'
```

### Annotations

**Annotations** attach textual notes to a point in time — deployments, incidents,
config changes — so they can be overlaid on graphs for correlation.

- **Local annotation:** tied to a specific time series (TSUID).
- **Global annotation:** TSUID `000000...` / empty — applies to all graphs.

Create one:

```bash
curl -X POST http://tsd:4242/api/annotation \
  -H 'Content-Type: application/json' \
  -d '{
    "startTime": 1465920000,
    "endTime":   1465920600,
    "tsuid":     "000001000001000005",
    "description": "Deployed v2.3.1",
    "notes": "Rolling deploy across web fleet",
    "custom": { "ticket": "OPS-4242" }
  }'
```

Retrieve and include them in queries:

```bash
curl 'http://tsd:4242/api/annotation?start_time=1465920000&tsuid=000001000001000005'

# Include annotations in a query result
curl 'http://tsd:4242/api/query?start=1h-ago&m=avg:sys.cpu.user&globalAnnotations=true'
```

Grafana can render these as vertical event markers on panels.

### Bulk Annotation Operations

```bash
# Bulk create/delete
curl -X POST http://tsd:4242/api/annotation/bulk -d '[ ... ]'
```

### Search And Suggest

**Suggest** powers autocomplete:

```bash
curl 'http://tsd:4242/api/suggest?type=metrics&q=sys.&max=25'
curl 'http://tsd:4242/api/suggest?type=tagk&q=ho'
curl 'http://tsd:4242/api/suggest?type=tagv&q=web'
```

**Lookup** finds time series by metric and tag filters using the meta table:

```bash
curl -X POST http://tsd:4242/api/search/lookup \
  -H 'Content-Type: application/json' \
  -d '{ "metric":"sys.cpu.user",
        "tags":[ {"key":"dc","value":"lga"} ],
        "limit": 100 }'
```

### External Search Plugins

For richer full-text search over metadata, OpenTSDB supports a **search plugin** interface
(e.g., indexing meta into Elasticsearch):

```properties
tsd.search.enable = true
tsd.search.plugin = net.opentsdb.search.ElasticSearch
```

Meta/annotation changes are then mirrored into the external index for advanced queries the
built-in lookup cannot serve.

### The Tree Feature

The `tsdb-tree` table builds **hierarchical browsing trees** from metric/tag metadata using
configurable rules, letting UIs present metrics in a filesystem-like hierarchy. It is
optional and adds processing overhead.

### Key Takeaways

- **Metadata** (UIDMeta/TSMeta) is optional descriptive info in `tsdb-meta`; enable
  real-time generation deliberately.
- **Annotations** overlay events (deploys, incidents) on graphs — local or global.
- **`/api/suggest`** and **`/api/search/lookup`** drive autocomplete and series discovery.
- A **search plugin** (e.g., Elasticsearch) and the **tree** feature add richer
  discovery/browsing.

### References

- Metadata: https://opentsdb.net/docs/build/html/user_guide/metadata.html
- Annotations: https://opentsdb.net/docs/build/html/api_http/annotation/index.html
