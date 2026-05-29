# TimescaleDB
## 14. Partitioning and Chunk Management

### Partitioning Dimensions Recap

Hypertables partition along **dimensions**. The required **range dimension** is time; optional **space (hash) dimensions** distribute concurrent writes across more chunks.

```sql
SELECT create_hypertable('readings', by_range('time', INTERVAL '1 day'));
SELECT add_dimension('readings', by_hash('sensor_id', 4));
```

### When To Add a Space Dimension

Add a hash dimension only when it helps:

- **High concurrent ingest** across many entities → more chunks = more parallel insert targets.
- **Multiple disks/tablespaces** → spread chunks for I/O parallelism.

For a single disk with moderate write rates, a lone time dimension is simpler and usually faster. Over-partitioning creates too many small chunks and planning overhead.

### Inspecting Chunks

```sql
SELECT chunk_name, range_start, range_end,
       is_compressed,
       pg_size_pretty(total_bytes) AS size
FROM timescaledb_information.chunks
JOIN chunks_detailed_size('readings') USING (chunk_name)
WHERE hypertable_name = 'readings'
ORDER BY range_start;
```

### Changing the Chunk Interval

`set_chunk_time_interval` affects **future** chunks only; existing chunks keep their ranges.

```sql
SELECT set_chunk_time_interval('readings', INTERVAL '6 hours');
```

If ingest rate changes over time, it is fine to have older large chunks and newer smaller ones.

### Listing and Dropping Chunks

```sql
SELECT show_chunks('readings', older_than => INTERVAL '30 days');
SELECT drop_chunks('readings', older_than => INTERVAL '30 days');

-- Range window (both bounds)
SELECT show_chunks('readings',
       older_than => INTERVAL '7 days',
       newer_than => INTERVAL '30 days');
```

### Moving Chunks Between Tablespaces

Spread storage cost/perf by placing older chunks on cheaper disks:

```sql
SELECT move_chunk(
   chunk => '_timescaledb_internal._hyper_1_42_chunk',
   destination_tablespace => 'cold_disk',
   index_destination_tablespace => 'cold_disk');
```

You can also attach a tablespace to a hypertable so new chunks land there:

```sql
SELECT attach_tablespace('fast_ssd', 'readings');
```

### Tablespace Strategy

| Tier | Storage | Holds |
|------|---------|-------|
| Hot | NVMe/SSD | Recent uncompressed chunks |
| Warm | SSD/HDD | Older compressed chunks |
| Cold | Object storage (Cloud) | Rarely accessed history |

### Reordering Chunks

Cluster an uncompressed chunk on an index for faster range scans (one-off or via policy):

```sql
SELECT reorder_chunk('_timescaledb_internal._hyper_1_10_chunk', 'readings_time_idx');
SELECT add_reorder_policy('readings', 'readings_time_idx');
```

### Chunk Sizing Heuristics

| Concern | Guidance |
|---------|----------|
| Memory fit | Hot uncompressed chunks + indexes ≤ ~25% RAM |
| Target chunk size | Hundreds of MB to a few GB |
| Too many chunks | Slows planning, bloats catalog |
| Too few chunks | Hurts cache locality and exclusion granularity |

Monitor the total chunk count; tens of thousands of chunks per hypertable can degrade planning.

### Key Takeaways

- Time is the required dimension; add a hash/space dimension only for concurrency or multi-disk I/O.
- `set_chunk_time_interval` changes only future chunks; mixed sizes are fine.
- Use `show_chunks`/`drop_chunks` to inspect and prune; `move_chunk`/tablespaces to tier storage.
- Keep chunks in the hundreds-of-MB-to-few-GB range and watch total chunk count.
- Reorder uncompressed chunks on an index for faster reads.
