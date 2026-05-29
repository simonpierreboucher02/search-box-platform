# OpenTSDB
## 12. Aggregators And Downsampling

Two distinct operations shape every OpenTSDB query result: the **aggregator** (how
**multiple time series** are combined at each timestamp) and the **downsampler** (how
**multiple points within one series** are collapsed over time). Confusing them is the most
common query mistake.

### Aggregators: Combining Series

An **aggregator** is mandatory in every query. When a query matches more than one time
series (e.g., `sys.cpu.user` across 100 hosts), the aggregator merges them **at each
timestamp** into a single output series:

```
m=sum:sys.cpu.user          # total CPU across all matching hosts
m=avg:sys.cpu.user          # average CPU across all matching hosts
m=max:sys.cpu.user          # the peak host at each timestamp
```

### Available Aggregators

| Aggregator | Result at each timestamp |
|------------|--------------------------|
| `sum` | Sum of all series' values. |
| `avg` | Arithmetic mean. |
| `min` | Minimum value. |
| `max` | Maximum value. |
| `count` | Number of contributing series. |
| `dev` | Standard deviation. |
| `first` / `last` | First / last value. |
| `zimsum` | Sum treating missing values as 0 (no interpolation). |
| `mimmin` / `mimmax` | Min/max ignoring missing values. |
| `p50`,`p75`,`p90`,`p95`,`p99`,`p999` | Percentiles (estimated). |
| `ep50` … `ep999` | Exact percentiles. |
| `none` | No cross-series aggregation (raw per-series output). |

### Group-By Vs. Full Aggregation

By default the aggregator collapses **all** matching series into one. To keep some
dimensions separate, use **group-by** in a filter so output is grouped per tag value:

```json
{ "aggregator":"avg","metric":"sys.cpu.user",
  "filters":[ {"type":"literal_or","tagk":"dc","filter":"lga|sjc","groupBy":true} ] }
```

This returns one series **per datacenter**, each an average across that DC's hosts.

### Downsampling: Reducing Points Over Time

A **downsampler** collapses the points **within a single series** into coarser buckets. The
syntax is:

```
<interval>-<aggregator>[-<fill policy>]
```

Examples:

```
1m-avg        # one average value per minute
5m-max        # one max value per 5 minutes
1h-sum        # hourly totals
10m-count     # number of raw points per 10 minutes
```

Used in a query:

```bash
curl 'http://tsd:4242/api/query?start=1d-ago\
&m=avg:1h-avg:sys.cpu.user{host=web01}'
```

Here `1h-avg` is the downsampler (per-series, hourly) and the leading `avg` is the
aggregator (across series).

### Interval Units

```
1s 1m 1h 1d 1w 1n(month) 1y     also: 0all (collapse the whole range to one point)
```

`0all-sum` yields a single summed value for the entire time range — handy for totals.

### Downsample Fill Policies

When a bucket has no data, a **fill policy** controls the output:

| Policy | Behavior |
|--------|----------|
| `none` | Omit the bucket (gap). |
| `nan` | Emit `NaN`. |
| `null` | Emit `null`. |
| `zero` | Emit `0`. |

```
m=sum:1m-avg-zero:requests     # missing minutes count as 0
```

Fill policies matter for stacked graphs and rate calculations where gaps would otherwise
distort the picture.

### Order Of Operations

For each query OpenTSDB applies steps in this order:

1. **Filter** rows by metric and tag filters.
2. **Downsample** each series into aligned buckets.
3. **Rate** conversion (if requested).
4. **Aggregate** across series at each aligned timestamp.

Knowing this order explains, e.g., why downsampling before aggregating produces aligned
timestamps that make cross-series math meaningful.

### Worked Example

"Average CPU per datacenter, sampled every 5 minutes, over the last day":

```json
{
  "start": "1d-ago",
  "queries": [{
    "aggregator": "avg",
    "metric": "sys.cpu.user",
    "downsample": "5m-avg",
    "filters": [
      { "type": "wildcard", "tagk": "host", "filter": "*", "groupBy": false },
      { "type": "literal_or","tagk": "dc",  "filter": "lga|sjc","groupBy": true }
    ]
  }]
}
```

### Key Takeaways

- **Aggregator** = combine across **series** at each timestamp (always required).
- **Downsampler** = collapse points within **one series** over time (`<int>-<agg>[-fill]`).
- Use **group-by filters** to keep chosen dimensions separate.
- Order: filter → downsample → rate → aggregate; fill policies control empty buckets.

### References

- Aggregation: https://opentsdb.net/docs/build/html/user_guide/query/aggregators.html
- Downsampling: https://opentsdb.net/docs/build/html/user_guide/query/downsampling.html
