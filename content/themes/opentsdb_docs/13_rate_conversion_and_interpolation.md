# OpenTSDB
## 13. Rate Conversion And Interpolation

Two query-time mechanisms turn raw stored points into meaningful answers: **rate
conversion** (turning monotonic counters into per-second rates) and **interpolation**
(reconciling series that sample at different timestamps so they can be aggregated). Both
happen in the TSD, never at write time.

### Why Store Counters Raw

OpenTSDB stores **counters** (ever-increasing totals like bytes transferred, requests
served) exactly as reported. You convert them to **rates** at query time. This preserves
the original data and lets you recompute rates over any window later.

### Requesting A Rate

In the GET form, insert `rate` between the aggregator and the metric:

```
m=sum:rate:net.bytes.in{host=web01}
```

In the POST form:

```json
{ "aggregator":"sum","metric":"net.bytes.in","rate":true,
  "tags":{"host":"web01"} }
```

The result is the **per-second change** between consecutive points:

```
rate(t) = ( value(t) - value(t-1) ) / ( t - (t-1) )
```

### Rate Options

Counters wrap (reset to 0 on restart or overflow). Without handling this, a reset produces
a huge negative spike. **Rate options** fix that. The GET syntax places options in curly
braces **after** `rate`:

```
m=sum:rate{counter,<counterMax>,<resetValue>}:if.octets.in
```

Three comma-separated options:

| Option | Meaning |
|--------|---------|
| `counter` | Treat the series as a monotonic counter (handle wraps). |
| `counterMax` | The max value before the counter rolls over (e.g., 64-bit max). Leave blank for default. |
| `resetValue` | If a computed rate exceeds this, treat it as a reset and emit 0 instead of a spike. |

Example with a 1000-unit reset threshold:

```
m=sum:rate{counter,,1000}:if.octets.in
```

POST equivalent:

```json
{ "aggregator":"sum","metric":"if.octets.in","rate":true,
  "rateOptions": { "counter": true, "counterMax": 9223372036854775807,
                   "resetValue": 1000, "dropResets": false } }
```

`dropResets` (2.3+) drops the data point entirely on a detected reset instead of emitting 0.

### Rate Plus Downsample

A common, correct pattern: downsample first, then rate, so noisy per-second jitter is
smoothed:

```
m=sum:1m-avg:rate:net.bytes.in
```

Recall the order of operations is **downsample → rate → aggregate**.

### Interpolation: Aligning Series

Different series rarely sample at the exact same instants. When the aggregator must combine
series A and B at timestamp T, but B has no point at T, OpenTSDB performs **linear
interpolation**: it estimates B's value at T from B's surrounding points.

```
series A:  t=0 -> 10     t=10 -> 20
series B:  t=0 ->  5     t=10 -> 15
sum at t=5 (B interpolated): A_interp + B_interp = 15 + 10 = 25
```

This is why a naive `sum` across sparse series can look "smoothed" — values are interpolated
between real samples.

### Controlling Interpolation

The chosen **aggregator** dictates the interpolation behavior:

| Aggregator | Interpolation behavior |
|------------|------------------------|
| `sum`, `avg`, `min`, `max` | **Linear interpolation** for missing points. |
| `zimsum` | Treat missing as **0** (no interpolation) — true sum of present values. |
| `mimmin` / `mimmax` | Min/max over **present** values only (no interpolation). |
| `count` | Number of series with a real value. |

If you do not want phantom interpolated values, use the `zim*`/`mim*` family or
**downsample first** so all series share aligned bucket timestamps (eliminating the need to
interpolate).

### Avoiding Interpolation Surprises

- **Downsample to a common interval** before aggregating — aligned timestamps mean no
  interpolation is needed.
- Use **`zimsum`** when missing data should count as zero (e.g., summing request counts
  across hosts that may be idle).
- Use a **downsample fill policy** (`-zero`, `-nan`) to make gaps explicit.

### Worked Example

"Total network ingress rate per second across a datacenter, smoothed to 1-minute buckets,
counting idle hosts as zero":

```
m=zimsum:1m-avg:rate{counter}:net.bytes.in{dc=lga}
```

### Key Takeaways

- Counters are stored raw; **`rate`** converts them to per-second deltas at query time.
- Use **`rate{counter,max,reset}`** to handle counter wraps and avoid spikes.
- Aggregation across misaligned series triggers **linear interpolation** by default.
- **Downsample to align**, or use **`zimsum`/`mim*`**, to control interpolation behavior.

### References

- Aggregation/interpolation: https://opentsdb.net/docs/build/html/user_guide/query/aggregators.html
- /api/query: https://opentsdb.net/docs/build/html/api_http/query/index.html
