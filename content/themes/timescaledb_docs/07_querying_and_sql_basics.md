# TimescaleDB
## 7. Querying and SQL Basics

### Full SQL, No New Query Language

TimescaleDB uses **standard PostgreSQL SQL**. Everything you know, joins, CTEs, window functions, subqueries, JSON operators, works unchanged on hypertables. The time-series superpowers come from a few extra functions plus the planner's chunk exclusion.

### Always Filter on Time

The most important query habit: **include a time predicate**. It enables chunk exclusion, so the planner skips chunks outside the range.

```sql
SELECT * FROM conditions
WHERE time > now() - INTERVAL '6 hours'
  AND device_id = 'sensor-01'
ORDER BY time DESC
LIMIT 100;
```

### time_bucket: The Workhorse

`time_bucket()` floors timestamps into fixed-width buckets, the foundation of time-series aggregation.

```sql
SELECT time_bucket('15 minutes', time) AS bucket,
       device_id,
       avg(temperature) AS avg_temp,
       max(temperature) AS max_temp
FROM conditions
WHERE time > now() - INTERVAL '1 day'
GROUP BY bucket, device_id
ORDER BY bucket;
```

You can offset and align buckets, and bucket by months/years (variable-width) with a timezone:

```sql
SELECT time_bucket('1 month', time, 'UTC') AS month, sum(value)
FROM metrics GROUP BY month;
```

### first() and last()

`first(value, time)` and `last(value, time)` return the value associated with the smallest/largest time within a group, perfect for "latest reading per device."

```sql
SELECT device_id,
       last(temperature, time)  AS latest_temp,
       first(temperature, time) AS earliest_temp
FROM conditions
WHERE time > now() - INTERVAL '1 hour'
GROUP BY device_id;
```

### Window Functions for Rates and Deltas

```sql
SELECT time, value,
       value - lag(value) OVER (PARTITION BY device_id ORDER BY time) AS delta
FROM metrics
WHERE device_id = 1 AND time > now() - INTERVAL '1 hour';
```

### Downsampling and Top-N

```sql
-- Hourly max per device, last 7 days
SELECT time_bucket('1 hour', time) AS hour, device_id, max(value)
FROM metrics
WHERE time > now() - INTERVAL '7 days'
GROUP BY hour, device_id
ORDER BY hour;
```

### Joining With Relational Metadata

Time-series tables often join to dimension tables (devices, customers). Keep that metadata in normal PostgreSQL tables.

```sql
SELECT d.name, time_bucket('1 day', c.time) AS day, avg(c.temperature)
FROM conditions c
JOIN devices d ON d.id = c.device_id
WHERE c.time > now() - INTERVAL '30 days'
GROUP BY d.name, day
ORDER BY day;
```

### Reading the Plan

Use `EXPLAIN (ANALYZE, BUFFERS)` and confirm a **ChunkAppend** node and that only relevant chunks are scanned.

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT avg(value) FROM metrics WHERE time > now() - INTERVAL '1 day';
```

If you see all chunks scanned, your time filter is missing, non-sargable (e.g., wrapped in a function), or uses a non-constant boundary the planner cannot fold.

### Common Pitfalls

- **No time filter** → full scan across all chunks.
- **Function on the time column** in the predicate (e.g., `date_trunc(time) = ...`) defeats chunk exclusion.
- **`SELECT *`** on wide compressed tables forces decompression of unneeded columns.
- Forgetting `ORDER BY time` when you actually need ordered output.

### Key Takeaways

- It is plain PostgreSQL SQL; chunk exclusion does the heavy lifting when you filter on time.
- `time_bucket` is the core aggregation primitive; `first`/`last` get boundary values.
- Always include a sargable time predicate and select only needed columns.
- Join hypertables to ordinary metadata tables freely.
- Verify plans with `EXPLAIN ANALYZE` and look for ChunkAppend + pruned chunks.
