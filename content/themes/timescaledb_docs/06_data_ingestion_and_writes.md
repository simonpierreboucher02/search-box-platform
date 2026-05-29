# TimescaleDB
## 6. Data Ingestion and Writes

### Inserts Look Like Normal SQL

Because a hypertable behaves like a table, ingestion uses ordinary `INSERT`. TimescaleDB routes each row to the correct chunk (creating chunks as needed) transparently.

```sql
INSERT INTO conditions (time, device_id, temperature, humidity)
VALUES (now(), 'sensor-01', 21.4, 45.2);
```

### Batch Inserts (Multi-Row)

Single-row inserts are slow due to per-statement overhead. **Batch many rows per statement** for dramatically higher throughput.

```sql
INSERT INTO conditions (time, device_id, temperature, humidity) VALUES
  ('2026-05-29 10:00', 'sensor-01', 21.4, 45.2),
  ('2026-05-29 10:00', 'sensor-02', 19.8, 48.0),
  ('2026-05-29 10:01', 'sensor-01', 21.5, 45.1);
```

Typical sweet spot: **1,000–10,000 rows per batch**, wrapped in a transaction.

### COPY for Bulk Loading

For large historical loads, `COPY` is the fastest path, an order of magnitude faster than individual inserts.

```sql
COPY conditions (time, device_id, temperature, humidity)
FROM '/data/conditions.csv' WITH (FORMAT csv, HEADER true);
```

From the client:

```bash
psql -c "\COPY conditions FROM 'conditions.csv' WITH (FORMAT csv, HEADER true)"
```

For parallel bulk loading, the **`timescaledb-parallel-copy`** tool splits a CSV across workers:

```bash
timescaledb-parallel-copy \
  --connection "host=localhost user=postgres dbname=tsdb" \
  --table conditions --file conditions.csv \
  --workers 8 --batch-size 5000 --copy-options "CSV HEADER"
```

### Upserts (ON CONFLICT)

Deduplication is handled with `ON CONFLICT`, but a unique index (including the time column) is required.

```sql
INSERT INTO conditions (time, device_id, temperature)
VALUES (now(), 'sensor-01', 22.0)
ON CONFLICT (device_id, time) DO UPDATE
  SET temperature = EXCLUDED.temperature;
```

### Writing to Compressed Chunks

Modern TimescaleDB supports **INSERT, UPDATE, and DELETE directly on compressed (columnstore) chunks**; the engine handles decompression of affected batches automatically. Recent releases added **Direct Compress**, which compresses data on the ingest path for very fast bulk loading into the columnstore. Still, prefer writing recent data (which lands in the rowstore) and let compression policies handle older chunks.

### Out-of-Order and Backfilled Data

Late-arriving data is fully supported; rows route to whatever chunk matches their timestamp, including old chunks. If those chunks are already compressed, the write transparently decompresses the relevant batches. Heavy backfilling into compressed chunks is best done in maintenance windows.

### Throughput Tips

| Lever | Recommendation |
|-------|----------------|
| Batch size | 1k–10k rows per INSERT/COPY |
| Transactions | Group batches; avoid one txn per row |
| Indexes | Fewer indexes = faster writes; add only what queries need |
| Chunk interval | Smaller chunks for very high concurrent ingest |
| Connection pooling | Use PgBouncer to bound connections |
| WAL | Tune `wal_buffers`, `max_wal_size` for write bursts |

### Ingesting From Streams

Common pipelines push data via Kafka, MQTT, or Telegraf. Use a sink/connector that batches rows, e.g., the PostgreSQL/Timescale output plugin in Telegraf, or a Kafka Connect JDBC sink configured with batched inserts.

```toml
# telegraf.conf
[[outputs.postgresql]]
  connection = "host=localhost user=telegraf dbname=metrics sslmode=disable"
  schema = "public"
```

### Key Takeaways

- Ingestion is plain `INSERT`; routing to chunks is automatic.
- Batch rows (1k–10k) and use transactions; use `COPY` / `timescaledb-parallel-copy` for bulk loads.
- Upserts need a unique index that includes the time column.
- Inserts/updates/deletes work on compressed chunks; Direct Compress speeds bulk ingest.
- Out-of-order and backfill data are supported but heavy backfill belongs in maintenance windows.
