# TimescaleDB
## 8. Hyperfunctions and Advanced Queries

### What Are Hyperfunctions?

**Hyperfunctions** are SQL functions tailored to time-series analysis. Core ones ship with TimescaleDB; advanced ones come from the **`timescaledb_toolkit`** extension.

```sql
CREATE EXTENSION IF NOT EXISTS timescaledb_toolkit;
```

### Gap Filling: time_bucket_gapfill

Real sensor data has gaps. `time_bucket_gapfill()` produces a **continuous series of buckets** even where no rows exist, then you fill the empty buckets.

```sql
SELECT time_bucket_gapfill('1 hour', time) AS bucket,
       device_id,
       avg(value) AS avg_value
FROM metrics
WHERE time >= now() - INTERVAL '1 day'
  AND time <  now()
GROUP BY bucket, device_id
ORDER BY bucket;
```

The `WHERE` clause must bound both ends of the range so gapfill knows the series boundaries. Note: `time_bucket_gapfill` must be a **top-level expression**, you cannot nest or cast its result.

### LOCF (Last Observation Carried Forward)

`locf()` fills NULL buckets with the previous known value. The optional `prev` argument supplies a value for leading gaps.

```sql
SELECT time_bucket_gapfill('1 hour', time) AS bucket,
       locf(avg(value)) AS filled_value
FROM metrics
WHERE time >= now() - INTERVAL '1 day' AND time < now()
GROUP BY bucket
ORDER BY bucket;
```

### Linear Interpolation

`interpolate()` draws a straight line between the surrounding known points.

```sql
SELECT time_bucket_gapfill('1 hour', time) AS bucket,
       interpolate(avg(value)) AS interpolated
FROM metrics
WHERE time >= now() - INTERVAL '1 day' AND time < now()
GROUP BY bucket
ORDER BY bucket;
```

### Approximate Percentiles (Toolkit)

Exact percentiles over billions of rows are costly. The Toolkit's `percentile_agg` builds a sketch you can query repeatedly.

```sql
SELECT
  approx_percentile(0.50, percentile_agg(value)) AS p50,
  approx_percentile(0.95, percentile_agg(value)) AS p95,
  approx_percentile(0.99, percentile_agg(value)) AS p99
FROM metrics
WHERE time > now() - INTERVAL '1 day';
```

### Time-Weighted Averages (Toolkit)

For irregularly sampled data, a plain `avg()` over-weights densely sampled periods. `time_weight()` accounts for the duration each value held.

```sql
SELECT device_id,
       average(time_weight('LOCF', time, value)) AS twa
FROM metrics
WHERE time > now() - INTERVAL '1 day'
GROUP BY device_id;
```

### Counter and Delta Aggregates (Toolkit)

Monotonic counters (like network bytes) reset on restart. `counter_agg` handles resets and computes correct rates and deltas.

```sql
SELECT device_id,
       delta(counter_agg(time, value)) AS total_change,
       rate(counter_agg(time, value))  AS per_second_rate
FROM metrics
WHERE time > now() - INTERVAL '1 hour'
GROUP BY device_id;
```

### Histograms

```sql
SELECT device_id,
       histogram(value, 0, 100, 5) AS buckets   -- 5 buckets between 0 and 100
FROM metrics
WHERE time > now() - INTERVAL '1 day'
GROUP BY device_id;
```

### Downsampling Algorithms (Toolkit)

For charting, `lttb()` (Largest-Triangle-Three-Buckets) preserves visual shape with far fewer points.

```sql
SELECT (lttb(time, value, 200)).*
FROM metrics
WHERE device_id = 1 AND time > now() - INTERVAL '7 days';
```

### Key Takeaways

- Use `time_bucket_gapfill` (top-level, with bounded WHERE) plus `locf`/`interpolate` for clean continuous series.
- The Toolkit adds `percentile_agg`, `time_weight`, `counter_agg`, and `lttb` for serious analytics.
- Counter aggregates correctly handle resets when computing rates/deltas.
- Approximate sketches give fast, repeatable percentiles at scale.
- Time-weighted averages are essential for irregular sampling.
