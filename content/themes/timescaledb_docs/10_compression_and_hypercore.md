# TimescaleDB
## 10. Compression and Hypercore

### Hypercore: Hybrid Row + Columnar Storage

**Hypercore** is TimescaleDB's storage engine. Fresh data lives in the **rowstore** (a standard heap, great for inserts and point queries). Older chunks are converted to the **columnstore**, where data is reorganized into compressed, column-oriented batches. This delivers **90–98% storage reduction** and large speedups on analytical scans, while keeping recent data write-friendly.

### How Columnar Compression Works

When a chunk is compressed, rows are grouped into batches (up to ~1000 rows) and each column is stored together and encoded with a type-aware algorithm:

| Data type | Encoding |
|-----------|----------|
| Integers, timestamps, booleans | Delta, delta-of-delta, simple-8b, run-length |
| Floats / numeric (low repetition) | XOR-based (Gorilla-style) + some dictionary |
| Text / other | Dictionary compression |

Because similar values sit next to each other, ratios are far higher than row-based compression.

### Configuring Compression

Define how chunks are organized in the columnstore using **`segmentby`** and **`orderby`**:

```sql
ALTER TABLE metrics SET (
    timescaledb.compress,
    timescaledb.compress_segmentby = 'device_id',
    timescaledb.compress_orderby   = 'time DESC'
);
```

- **`compress_segmentby`**: columns to group batches by, choose columns you filter on (e.g., `device_id`). Queries filtering on a segmentby column can skip whole batches.
- **`compress_orderby`**: ordering within a batch (usually `time DESC`); good ordering boosts the compression ratio and range scans.

### Automating Compression With a Policy

Use a **columnstore policy** to compress chunks once they age past a threshold:

```sql
SELECT add_columnstore_policy('metrics', after => INTERVAL '7 days');
```

Older API name still seen in the wild:

```sql
SELECT add_compression_policy('metrics', INTERVAL '7 days');
```

### Manual Compression / Decompression

```sql
-- Compress one chunk
SELECT compress_chunk(c) FROM show_chunks('metrics', older_than => INTERVAL '7 days') c;

-- Decompress if needed
SELECT decompress_chunk('_timescaledb_internal._hyper_1_5_chunk');
```

### Mutating Compressed Data

Modern TimescaleDB allows `INSERT`, `UPDATE`, and `DELETE` against compressed chunks; affected batches are decompressed and recompressed automatically. **Direct Compress** (added in recent 2.2x releases) compresses on the ingest path, enabling very fast bulk loads straight into the columnstore.

### Measuring Compression

```sql
SELECT * FROM hypertable_compression_stats('metrics');

SELECT pg_size_pretty(before_compression_total_bytes) AS before,
       pg_size_pretty(after_compression_total_bytes)  AS after
FROM hypertable_compression_stats('metrics');
```

### Choosing segmentby and orderby

| Goal | Choice |
|------|--------|
| Filter queries by an entity | `segmentby = 'device_id'` (the entity column) |
| Time-range scans | `orderby = 'time DESC'` |
| Many distinct segment values | Keep segmentby cardinality moderate; too high hurts ratio |
| Best ratio | Order so adjacent values are similar |

Avoid putting a very high-cardinality column in `segmentby` (e.g., a unique id), it produces tiny batches and poor ratios.

### Interaction With Continuous Aggregates

Continuous aggregates are hypertables too, so compress them with the same mechanism for long-term, space-efficient rollups.

### Key Takeaways

- Hypercore = hot rowstore + compressed columnstore in one hypertable.
- Type-aware columnar encoding yields 90%+ savings and faster analytics.
- Set `compress_segmentby` (filter columns) and `compress_orderby` (usually `time DESC`).
- Automate with `add_columnstore_policy`; mutate compressed chunks normally; Direct Compress speeds ingest.
- Verify with `hypertable_compression_stats` and tune segmentby cardinality.
