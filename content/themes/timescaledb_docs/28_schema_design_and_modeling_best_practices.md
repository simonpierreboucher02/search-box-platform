# TimescaleDB
## 28. Schema Design and Modeling Best Practices

### Schema Choices Are Decisive

The schema you pick determines ingest speed, query performance, compression ratio, and operational simplicity for the life of the system. Get the data model right before tuning anything else.

### Narrow vs Wide vs Semi-Structured

| Model | Shape | Best when |
|-------|-------|-----------|
| **Wide** | One row per timestamp with many measurement columns | Fixed, known set of metrics per source |
| **Narrow** | `(time, series_key, value)` one row per measurement | Sparse/variable metrics, many metric names |
| **Semi-structured** | Core columns + `JSONB` for variable attributes | Mixed/evolving fields |

**Wide** tables compress best and query simplest when the column set is stable (e.g., a weather station). **Narrow** is flexible but multiplies row count and needs good indexing. Combine a stable core with a `JSONB` overflow for evolving attributes.

```sql
-- Wide
CREATE TABLE weather (
  time TIMESTAMPTZ NOT NULL, station_id INT NOT NULL,
  temp DOUBLE PRECISION, humidity DOUBLE PRECISION, pressure DOUBLE PRECISION
);

-- Narrow
CREATE TABLE measurements (
  time TIMESTAMPTZ NOT NULL, series_id INT NOT NULL,
  value DOUBLE PRECISION
);
```

### Keep Metadata Relational

Store device/sensor/customer attributes in **normal relational tables** and join at query time. This avoids repeating wide string metadata in every time-series row and keeps the hypertable narrow and compressible.

```sql
CREATE TABLE sensors (
  id INT PRIMARY KEY, name TEXT, location TEXT, owner_id INT
);
-- readings hypertable references sensors(id)
```

### Column Types Matter

- Use **`TIMESTAMPTZ`** for the time column (timezone-correct, integer-backed). Avoid `timestamp without time zone`.
- Prefer compact numeric types (`INTEGER`, `DOUBLE PRECISION`, `REAL`) over `NUMERIC` when exactness is not required, they compress and compute faster.
- Use enums or smallints for low-cardinality categoricals to aid compression.

### Designing for Compression

Compression quality depends on schema:

- Put your common filter/group column in `compress_segmentby` (e.g., `device_id`, `symbol`).
- Keep `segmentby` cardinality moderate; never put a unique id there.
- Order by `time DESC` and group similar values together.
- Narrow rows with repetitive values (labels) compress dramatically.

### Primary Keys and Uniqueness

Any unique/primary key on a hypertable **must include the time partitioning column**. Often a natural key `(entity, time)` works; if you need a surrogate id, make the PK composite.

```sql
ALTER TABLE readings ADD PRIMARY KEY (device_id, time);
```

### Chunk Interval at Design Time

Decide the chunk interval from expected ingest rate so recent uncompressed chunks fit ~25% of RAM. Revisit with `set_chunk_time_interval` as volume grows.

### Avoid Over-Partitioning

Add a space (hash) dimension only for genuine concurrency or multi-disk needs. Too many chunks bloat the catalog and slow planning. Start with a single time dimension.

### Plan the Lifecycle Upfront

Design which data is raw vs rolled up, when chunks compress, and how long each tier is retained. Define continuous aggregates and retention as part of the schema, not as an afterthought.

```sql
-- Lifecycle as part of the model
SELECT add_columnstore_policy('readings', after => INTERVAL '7 days');
SELECT add_retention_policy('readings', drop_after => INTERVAL '90 days');
```

### Anti-Patterns

- Wide string metadata duplicated in every row instead of a join table.
- High-cardinality column in `segmentby`.
- Unique constraints omitting the time column (will error).
- Tiny chunks for low-rate data (catalog/planning overhead).
- `timestamp` without time zone causing DST/UTC bugs.

### Key Takeaways

- Choose wide (fixed metrics), narrow (variable), or JSONB-augmented schemas deliberately.
- Keep metadata in relational join tables; keep the hypertable narrow and compressible.
- Use `TIMESTAMPTZ` and compact numeric types; include the time column in any unique key.
- Set `segmentby` to a moderate-cardinality filter column and `orderby` to `time DESC`.
- Design chunk interval and the full lifecycle (compress/CAGG/retain) up front.
