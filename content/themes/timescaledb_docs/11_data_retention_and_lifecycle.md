# TimescaleDB
## 11. Data Retention and Lifecycle Management

### Why Retention Matters

Time-series data grows without bound. Most use cases keep **raw data short-term** and **rollups long-term**. TimescaleDB makes this cheap by dropping whole **chunks** instead of deleting individual rows, an `O(1)` metadata operation rather than an expensive bulk `DELETE` + vacuum.

### Retention Policies

`add_retention_policy()` schedules a background job that drops chunks older than a given interval. Only **one retention policy per hypertable** is allowed.

```sql
SELECT add_retention_policy('conditions', drop_after => INTERVAL '30 days');
```

Full form with scheduling options:

```sql
SELECT add_retention_policy('conditions',
    drop_after        => INTERVAL '30 days',
    schedule_interval => INTERVAL '12 hours',
    if_not_exists     => TRUE);
```

For integer time columns, `drop_after` must be an integer matching the column units.

### Inspecting and Removing Policies

```sql
SELECT * FROM timescaledb_information.jobs
WHERE proc_name = 'policy_retention';

SELECT remove_retention_policy('conditions');
```

### Manual Chunk Dropping

```sql
-- Preview which chunks would be dropped
SELECT show_chunks('conditions', older_than => INTERVAL '90 days');

-- Drop them
SELECT drop_chunks('conditions', older_than => INTERVAL '90 days');
```

`drop_chunks` only removes chunks **entirely** older than the boundary; a chunk partially within range is kept.

### The Tiered Lifecycle Pattern

A typical lifecycle combines several policies, applied as data ages:

```
raw insert → (rowstore, hot) → compress after 7d → roll up via CAGG
           → drop raw after 30d → keep hourly CAGG 1y → keep daily CAGG forever
```

```sql
-- 1. Compress raw chunks after a week
SELECT add_columnstore_policy('conditions', after => INTERVAL '7 days');

-- 2. Drop raw chunks after a month
SELECT add_retention_policy('conditions', drop_after => INTERVAL '30 days');

-- 3. Keep hourly rollups for a year
SELECT add_retention_policy('conditions_hourly', drop_after => INTERVAL '1 year');
```

### Retention With Continuous Aggregates: Ordering Pitfall

The data-retention period on the **source hypertable must outlast the continuous aggregate's refresh window**. If raw chunks are dropped before the CAGG materializes them, those buckets are lost forever. Ensure `start_offset` of the refresh policy is comfortably shorter than the retention `drop_after`.

### Avoiding Expensive Deletes

If you must delete by predicate rather than by chunk, do it in **batches** within a maintenance window; large single `DELETE` statements bloat tables and stress autovacuum. Whenever possible, align deletion boundaries with chunk boundaries and use `drop_chunks` instead.

### Reorder for Read Performance

Older, no-longer-changing uncompressed chunks can be physically clustered on an index to speed range scans:

```sql
SELECT add_reorder_policy('conditions', 'conditions_time_idx');
```

(Compressed chunks are already organized by `orderby`, so reorder mainly applies before compression.)

### Key Takeaways

- Dropping chunks is far cheaper than row-level deletes; prefer `drop_chunks`/retention policies.
- One retention policy per hypertable; combine with compression and CAGGs for a full lifecycle.
- Keep source retention longer than CAGG refresh windows to avoid data loss.
- Use `show_chunks` to preview before dropping; batch any predicate-based deletes.
- Reorder policies cluster aging uncompressed chunks for faster reads.
