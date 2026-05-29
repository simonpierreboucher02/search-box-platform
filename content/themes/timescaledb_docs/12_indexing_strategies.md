# TimescaleDB
## 12. Indexing Strategies

### Indexes Are Per-Chunk

On a hypertable, an index you create is automatically propagated to every chunk, so each chunk has its own smaller B-tree. This keeps indexes cache-resident and makes range queries fast because the planner only touches relevant chunks.

### Default Indexes

When you call `create_hypertable`, TimescaleDB by default creates an index on the time column (descending). You can suppress this:

```sql
SELECT create_hypertable('metrics', by_range('time'),
    create_default_indexes => FALSE);
```

### The Canonical Time-Series Index

Most queries filter by an entity and a time range. The recommended composite index puts the **entity column first, time descending second**:

```sql
CREATE INDEX ON metrics (device_id, time DESC);
```

This supports both `WHERE device_id = X ORDER BY time DESC` and chunk exclusion on time.

### Choosing Index Columns

| Query pattern | Index |
|---------------|-------|
| Latest rows for one device | `(device_id, time DESC)` |
| Global recent scan | `(time DESC)` (default) |
| Filter by tag/label | `(tag, time DESC)` |
| JSON attribute lookups | GIN on `jsonb` column |
| Geospatial | GiST (with PostGIS) |

### Partial Indexes

Index only the rows you query to save space and write cost:

```sql
CREATE INDEX ON metrics (device_id, time DESC)
WHERE status = 'active';
```

### Covering Indexes (INCLUDE)

Avoid heap fetches for hot read paths by including extra columns:

```sql
CREATE INDEX ON metrics (device_id, time DESC) INCLUDE (value);
```

### Indexes and Compression

Compressed (columnstore) chunks do not use the same B-tree access as the rowstore; instead, query pruning relies on the **`compress_segmentby`** and **`compress_orderby`** configuration plus per-batch min/max metadata. Therefore:

- Put your common filter column(s) in `compress_segmentby`.
- Put `time DESC` in `compress_orderby`.
- Heavy B-tree indexing mainly benefits the **uncompressed** rowstore chunks.

### Concurrent Index Creation

On large hypertables, build indexes without long write locks:

```sql
CREATE INDEX CONCURRENTLY metrics_dev_time
ON metrics (device_id, time DESC);
```

### Keep Indexes Lean for Write Throughput

Every index adds write overhead. For ingest-heavy hypertables:

- Index only what queries actually need.
- Prefer one well-chosen composite index over several single-column ones.
- Drop unused indexes; check `pg_stat_user_indexes.idx_scan`.

```sql
SELECT indexrelname, idx_scan
FROM pg_stat_user_indexes
WHERE relname LIKE '%metrics%'
ORDER BY idx_scan;
```

### Hash and BRIN Considerations

For naturally time-ordered append-only data, **BRIN** indexes on the time column can be extremely small and effective, though TimescaleDB's chunk exclusion already provides much of that benefit, so a BRIN is rarely necessary on the primary time dimension.

### Verifying Index Usage

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT * FROM metrics
WHERE device_id = 1 AND time > now() - INTERVAL '1 day'
ORDER BY time DESC LIMIT 100;
```

Confirm an Index Scan/Index Only Scan on the composite index and that only recent chunks are scanned.

### Key Takeaways

- Indexes are propagated per chunk, keeping them small and fast.
- The go-to index is `(entity, time DESC)`; add the default time index unless you have a reason not to.
- Use partial and covering (`INCLUDE`) indexes to optimize hot paths.
- For compressed chunks, `segmentby`/`orderby` do the pruning, not B-trees.
- Keep indexes minimal for ingest throughput; build big ones `CONCURRENTLY`.
