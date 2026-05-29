# OpenTSDB
## 16. Expressions And Filters

Two features dramatically expand query power: **filters** (precise, server-assisted
selection of which series to read, introduced in 2.2) and **expressions** (math across
multiple metrics, introduced in 2.3). Together they let you select exactly the right data
and compute derived results.

### Filters Vs. Legacy Tags

Pre-2.2 queries used simple `tagk=tagv` matching. **Filters (2.2+)** are a richer system
applied per `tagk`. Crucially, **tags and filters are mutually exclusive** in a single
sub-query — if you specify `filters`, you cannot also specify `tags`.

### Filter Types

| Type | Matches |
|------|---------|
| `literal_or` | One of an exact set: `lga|sjc|fra`. |
| `not_literal_or` | Anything **not** in the set. |
| `wildcard` | Glob with `*`: `web*`, `*-prod`. |
| `iwildcard` | Case-insensitive wildcard. |
| `regexp` | Full regular expression. |
| `not_key` | Series that do **not** have this tag key at all. |

### Using Filters

```json
{
  "aggregator": "avg",
  "metric": "sys.cpu.user",
  "filters": [
    { "type": "wildcard",   "tagk": "host", "filter": "web*",     "groupBy": false },
    { "type": "literal_or", "tagk": "dc",   "filter": "lga|sjc",  "groupBy": true  },
    { "type": "regexp",     "tagk": "env",  "filter": "prod|stag","groupBy": false }
  ]
}
```

- **`groupBy: true`** keeps that tag's values as separate output series.
- **`groupBy: false`** uses the filter only to select, then folds those series together.

### explicitTags: A Major Speedup

If you know the **complete set of tag keys** for a metric, set `explicitTags`. The TSD then
fetches **only** rows whose tag keys exactly match, skipping vast numbers of irrelevant rows
and answering far faster:

```json
{
  "aggregator": "sum",
  "metric": "sys.cpu.user",
  "explicitTags": true,
  "filters": [
    { "type": "literal_or", "tagk": "host", "filter": "web01" },
    { "type": "literal_or", "tagk": "dc",   "filter": "lga"   }
  ]
}
```

This is one of the most effective query optimizations in OpenTSDB.

### Expressions (2.3+)

The **`/api/query/exp`** endpoint evaluates arithmetic across named sub-queries. You define
metrics, then combine them with an expression:

```bash
curl -X POST http://tsd:4242/api/query/exp \
  -H 'Content-Type: application/json' \
  -d '{
    "time": { "start": "1h-ago", "aggregator": "sum", "downsampler": {
        "interval": "1m", "aggregator": "avg" } },
    "filters": [
      { "id": "f1", "tags": [
        { "tagk": "host", "filter": "web*", "type": "wildcard", "groupBy": true } ] }
    ],
    "metrics": [
      { "id": "used",  "metric": "mem.used",  "filter": "f1" },
      { "id": "total", "metric": "mem.total", "filter": "f1" }
    ],
    "expressions": [
      { "id": "pct_used", "expr": "used / total * 100" }
    ],
    "outputs": [ { "id": "pct_used", "alias": "Memory % Used" } ]
  }'
```

This computes memory utilization percentage from two raw metrics — something no single
stored series contains.

### Expression Operators And Functions

| Category | Examples |
|----------|----------|
| Arithmetic | `+`, `-`, `*`, `/`, `%` |
| Relational | `>`, `<`, `>=`, `<=`, `==`, `!=` |
| Logical | `&&`, `||` |
| Functions | `scale()`, `absolute()`, `movingAverage()`, `highestMax()`, `timeShift()`, `diff()` |

### Graphite-Style Expressions (gexp)

For users coming from Graphite, **`/api/query/gexp`** accepts familiar function syntax:

```
/api/query/gexp?start=1h-ago&exp=scale(sum:sys.cpu.user,100)
```

### Choosing The Right Tool

- **Filters** — select precisely which series to read; always prefer them (with
  `explicitTags`) over wide tag matches.
- **Expressions (`/exp`)** — derive new values via math across metrics.
- **gexp** — Graphite-compatible single-line functions.

### Key Takeaways

- **Filters** (`literal_or`, `wildcard`, `regexp`, `not_key`, …) replace legacy tag
  matching and are **mutually exclusive** with `tags`.
- **`explicitTags`** is a powerful speedup when you know all tag keys.
- **`/api/query/exp`** does cross-metric math (e.g., `used/total*100`).
- `groupBy` controls whether a filtered tag stays a separate output series.

### References

- Query filters: https://opentsdb.net/docs/build/html/user_guide/query/filters.html
- Expressions: https://opentsdb.net/docs/build/html/api_http/query/exp.html
