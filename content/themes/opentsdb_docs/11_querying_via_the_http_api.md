# OpenTSDB
## 11. Querying Via The HTTP API

Reading data from OpenTSDB is done almost entirely through the **`/api/query`** endpoint.
It supports both a compact **GET query string** form and a rich **POST JSON** form, and it
returns one result object per resolved time series.

### The GET Form

The metric sub-query packs everything into the `m` parameter:

```
m=<aggregator>:[rate]:[<downsample>:]<metric>[{<tag filters>}]
```

A minimal example over the last hour:

```bash
curl 'http://tsd:4242/api/query?start=1h-ago&m=avg:sys.cpu.user'
```

With tags, downsampling, and an explicit end:

```bash
curl 'http://tsd:4242/api/query?start=2h-ago&end=1h-ago\
&m=sum:5m-avg:sys.cpu.user{host=web01,dc=lga}'
```

### Common Query Parameters

| Parameter | Meaning |
|-----------|---------|
| `start` | Start time: epoch, or relative like `1h-ago`, `30m-ago`, `1d-ago`. |
| `end` | End time (default: now). |
| `m` | A metric sub-query (repeatable for multiple metrics). |
| `tsuid` | Query by raw TSUID instead of metric+tags. |
| `ms` | Output millisecond-resolution timestamps. |
| `arrays` | Return data points as arrays for compactness. |
| `show_query` | Echo the parsed query back in the response. |
| `no_annotations` | Suppress annotations in the result. |
| `globalAnnotations` | Include global annotations. |

### Relative Time Syntax

```
1s-ago 5m-ago 2h-ago 7d-ago 4w-ago 1n-ago 1y-ago
```

Units: `s` seconds, `m` minutes, `h` hours, `d` days, `w` weeks, `n` months, `y` years.

### The POST JSON Form

For anything non-trivial, POST a query object — it is clearer and supports filters,
multiple metrics, and per-metric options:

```bash
curl -X POST http://tsd:4242/api/query \
  -H 'Content-Type: application/json' \
  -d '{
    "start": "2h-ago",
    "end":   "now",
    "msResolution": false,
    "queries": [
      {
        "aggregator": "sum",
        "metric": "sys.cpu.user",
        "downsample": "5m-avg",
        "rate": false,
        "filters": [
          { "type": "literal_or", "tagk": "dc", "filter": "lga|sjc", "groupBy": true },
          { "type": "wildcard",   "tagk": "host", "filter": "web*",   "groupBy": false }
        ]
      }
    ]
  }'
```

### The Response Shape

One object per resolved series:

```json
[
  {
    "metric": "sys.cpu.user",
    "tags": { "dc": "lga" },
    "aggregateTags": [ "host" ],
    "dps": {
      "1465920000": 42.5,
      "1465920300": 41.8,
      "1465920600": 43.1
    }
  }
]
```

- **`tags`** — tags common to every series in this group (the group-by keys).
- **`aggregateTags`** — tags that were collapsed by aggregation.
- **`dps`** — the `timestamp → value` map (or arrays if `arrays=true`).

### Multiple Metrics In One Request

Repeat `m=` (GET) or add objects to `queries` (POST):

```bash
curl 'http://tsd:4242/api/query?start=1h-ago\
&m=avg:sys.cpu.user&m=avg:sys.cpu.system'
```

### Helper Endpoints

| Endpoint | Purpose |
|----------|---------|
| `/api/suggest?type=metrics&q=sys.` | Autocomplete metric/tagk/tagv names. |
| `/api/search/lookup` | Find series by metric and tag filters. |
| `/api/query/last` | Fetch the most recent value(s) of series. |
| `/api/query/gexp` | Evaluate a graphite-style expression. |
| `/api/query/exp` | Evaluate the 2.3+ expression language. |

`/api/query/last` example:

```bash
curl -X POST http://tsd:4242/api/query/last \
  -H 'Content-Type: application/json' \
  -d '{ "queries":[{"metric":"sys.cpu.user","tags":{"host":"web01"}}],
        "resolveNames": true }'
```

### Validating Queries

Use `show_query=true` (GET) or inspect the parsed `query` field to confirm the TSD
interpreted your aggregator, downsample, and filters as intended before relying on results.

### Performance Notes

- Always bound `start`/`end` tightly.
- Prefer **filters with `explicitTags`** (next topics) to skip irrelevant rows.
- **Downsample** to reduce points returned for wide ranges.
- Wide-open queries (no tags, huge ranges) scan enormous key spaces — avoid them.

### Key Takeaways

- Query via GET `m=<agg>:[rate]:[ds:]metric{tags}` or POST a `queries` array.
- Responses return one object per group with `tags`, `aggregateTags`, and `dps`.
- Use `/api/suggest`, `/api/search/lookup`, and `/api/query/last` as helpers.
- Bound the time range and use filters/downsampling for fast queries.

### References

- /api/query: https://opentsdb.net/docs/build/html/api_http/query/index.html
