# OpenTSDB
## 14. Rollup And Pre-Aggregation

For very wide queries — months of data, or sums across tens of thousands of series —
scanning every raw point is slow. OpenTSDB 2.4 introduced **rollups** (lower-resolution
pre-computed data) and **pre-aggregates** (cross-series sums computed ahead of time) to
answer such queries in a fraction of the time.

### The Problem They Solve

A query for "average CPU over the last year" at raw resolution might scan **billions** of
points. A rollup that stores one value per hour reduces that by orders of magnitude.
Similarly, "total requests across 50,000 hosts per minute" can pre-store the sum so the
query reads one series instead of 50,000.

### Rollups Vs. Downsampling

| | Downsampling | Rollup |
|---|--------------|--------|
| When computed | At **query** time, on raw data | **Ahead of time**, stored persistently |
| Data scanned | All raw points | Pre-reduced points |
| Speed | Slower for wide ranges | Fast |
| Storage | None extra | Extra rollup tables |

**Important:** OpenTSDB does **not** compute rollups itself. You generate the
lower-resolution data with an external job (e.g., Spark) and write it back via the rollup
API. OpenTSDB stores and queries it.

### Two Concepts

1. **Rollup** — a single time series stored at coarser resolution (e.g., hourly `sum` and
   `count`), enabling re-aggregation (avg = sum/count) at query time.
2. **Pre-aggregate** — a series whose tags have been **collapsed** across a dimension
   (e.g., summed across all hosts), tagged with a special aggregate marker.

### Configuration

Enable rollups and define the intervals/aggregations in the config:

```properties
tsd.rollups.enable = true
tsd.rollups.config = /etc/opentsdb/rollup_config.json
```

A `rollup_config.json` defines tables and intervals:

```json
{
  "aggregationIds": { "sum": 0, "count": 1, "min": 2, "max": 3, "avg": 5 },
  "intervals": [
    { "table": "tsdb",          "preAggregationTable": "tsdb-preagg",
      "interval": "1m", "rowSpan": "1h", "defaultInterval": true },
    { "table": "tsdb-rollup-1h","preAggregationTable": "tsdb-rollup-preagg-1h",
      "interval": "1h", "rowSpan": "1d" }
  ]
}
```

Create the rollup tables with `create_table.sh` using the rollup table names.

### Writing Rollup Data

Use **`/api/rollup`** to store pre-computed values, specifying the interval and the
aggregation function each value represents:

```bash
curl -X POST http://tsd:4242/api/rollup \
  -H 'Content-Type: application/json' \
  -d '[
    {
      "metric": "sys.cpu.user",
      "timestamp": 1465920000,
      "interval": "1h",
      "aggregator": "sum",
      "value": 152340,
      "tags": { "host": "web01" }
    },
    {
      "metric": "sys.cpu.user",
      "timestamp": 1465920000,
      "interval": "1h",
      "aggregator": "count",
      "value": 3600,
      "tags": { "host": "web01" }
    }
  ]'
```

Storing both `sum` and `count` lets the TSD compute `avg` correctly at query time.

### Writing Pre-Aggregates

Pre-aggregates are written like rollups but with the collapsed tag replaced by an aggregate
marker. They live in the `preAggregationTable` and let queries read one summed series rather
than scanning all underlying series.

### Querying Rollups

Add a `rollupUsage` option (and a downsampler matching a stored interval) to the query so
the TSD reads from the rollup tables:

```json
{
  "start": "30d-ago",
  "queries": [{
    "aggregator": "sum",
    "metric": "sys.cpu.user",
    "downsample": "1h-avg",
    "rollupUsage": "ROLLUP_FALLBACK"
  }]
}
```

`rollupUsage` values:

| Value | Behavior |
|-------|----------|
| `ROLLUP_RAW` | Use only raw data. |
| `ROLLUP_NOFALLBACK` | Use only rollups; fail if none match. |
| `ROLLUP_FALLBACK` | Use rollups; fall back to raw where missing. |
| `ROLLUP_FALLBACK_RAW` | Prefer raw, fall back to rollups. |

### Operational Notes

- Rollups add **storage** and an **external compute pipeline** — adopt them only when wide
  queries are genuinely too slow.
- Keep rollup intervals aligned with the downsample intervals your dashboards request.
- Store `sum`+`count` for averages; store `min`/`max` separately if you need them.

### Key Takeaways

- Rollups store **coarser data ahead of time**; pre-aggregates store **cross-series sums**.
- OpenTSDB **stores/queries** rollups but you **compute** them externally.
- Write via **`/api/rollup`** (store `sum`+`count` to derive `avg`).
- Query with a matching downsample and **`rollupUsage`** (commonly `ROLLUP_FALLBACK`).

### References

- Rollups: https://opentsdb.net/docs/build/html/user_guide/rollups.html
