# TimescaleDB
## 4. Hypertables and the Data Model

### What Is a Hypertable?

A **hypertable** is the central abstraction in TimescaleDB. To your application it looks and behaves like an ordinary PostgreSQL table, you `INSERT`, `SELECT`, `UPDATE`, `JOIN`, and add indexes normally, but internally it is automatically partitioned into **chunks** along one or more **dimensions**. The primary dimension is almost always **time**.

### Creating a Hypertable

Start from a regular table, then call `create_hypertable`. The modern API uses **dimension builders** like `by_range()` and `by_hash()`.

```sql
CREATE TABLE metrics (
    time       TIMESTAMPTZ      NOT NULL,
    device_id  INTEGER          NOT NULL,
    value      DOUBLE PRECISION NOT NULL
);

-- Partition by time
SELECT create_hypertable('metrics', by_range('time'));
```

Useful options:

```sql
SELECT create_hypertable(
    'metrics',
    by_range('time', INTERVAL '1 day'),  -- chunk interval
    if_not_exists       => TRUE,
    migrate_data        => TRUE,         -- move existing rows into chunks
    create_default_indexes => TRUE
);
```

### Chunks

A **chunk** is a child table covering one range of the partition dimension(s). TimescaleDB creates chunks lazily as rows arrive: when an insert falls outside every existing chunk's range, a new chunk is created automatically. Each chunk has its own indexes and constraints, keeping working data sets small and cache-friendly.

```sql
-- See the chunks of a hypertable
SELECT chunk_name, range_start, range_end, is_compressed
FROM timescaledb_information.chunks
WHERE hypertable_name = 'metrics'
ORDER BY range_start;
```

### Dimensions: Time and Space Partitioning

The **range (time) dimension** is mandatory. You may add **space (hash) dimensions** to spread data across more chunks for parallelism, useful when many devices write concurrently.

```sql
-- Add a hash/space dimension on device_id (e.g. 4 partitions)
SELECT add_dimension('metrics', by_hash('device_id', 4));
```

Space partitioning is most valuable when chunks are spread across multiple tablespaces/disks or to increase insert parallelism. For most single-disk workloads, a single time dimension is sufficient and simpler.

### Choosing the Chunk Time Interval

The **`chunk_time_interval`** is the single most important sizing decision. The widely used rule of thumb: **the most recent (uncompressed) chunks plus their indexes should fit within roughly 25% of main memory** across all active hypertables.

```sql
-- Change the interval for future chunks
SELECT set_chunk_time_interval('metrics', INTERVAL '6 hours');
```

| Ingest rate | Typical interval |
|-------------|------------------|
| Low (few rows/s) | 1 week – 1 day |
| Medium | 1 day – 12 hours |
| High (heavy concurrent writes) | 1 hour or less |

Too-large chunks waste memory and slow inserts; too-small chunks create planning overhead and excessive metadata. Aim for chunks in the hundreds of MB to a few GB range.

### Constraints, Primary Keys, and Unique Indexes

A subtlety: **any UNIQUE or PRIMARY KEY constraint on a hypertable must include all partitioning columns** (i.e., the time column). This is because uniqueness is enforced per chunk.

```sql
-- Valid: includes the partitioning column `time`
ALTER TABLE metrics ADD PRIMARY KEY (device_id, time);
```

### Integer Time Columns

The time dimension does not have to be a timestamp. Integer columns (e.g., epoch microseconds or a monotonic counter) are supported; provide an integer chunk interval and an optional `set_integer_now_func` so policies can compute "now."

```sql
SELECT create_hypertable('events', by_range('ts_epoch', 86400000000)); -- 1 day in microsec
```

### Key Takeaways

- A hypertable is a virtual table auto-partitioned into chunks by a time dimension.
- Use `by_range()` for time and optionally `by_hash()`/`add_dimension` for space partitioning.
- Pick `chunk_time_interval` so recent chunks + indexes fit in ~25% of RAM.
- Unique/primary-key constraints must include the partitioning (time) column.
- Integer time columns are supported with an integer-now function for policies.
