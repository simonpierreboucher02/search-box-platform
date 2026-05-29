# TimescaleDB
## 22. IoT and Sensor Data Use Case

### Why TimescaleDB Fits IoT

IoT/sensor workloads are the archetypal TimescaleDB use case: huge numbers of devices emit frequent, time-ordered readings; recent data drives dashboards and alerts; old data is summarized and archived. Hypertables, compression, continuous aggregates, and retention map directly onto these needs.

### Schema Design

Keep a narrow, append-friendly readings table plus a relational devices table for metadata.

```sql
CREATE TABLE devices (
    id        INTEGER PRIMARY KEY,
    name      TEXT,
    location  TEXT,
    model     TEXT
);

CREATE TABLE readings (
    time        TIMESTAMPTZ      NOT NULL,
    device_id   INTEGER          NOT NULL REFERENCES devices(id),
    temperature DOUBLE PRECISION,
    humidity    DOUBLE PRECISION,
    battery     DOUBLE PRECISION
);

SELECT create_hypertable('readings', by_range('time', INTERVAL '1 day'));
CREATE INDEX ON readings (device_id, time DESC);
```

For very many concurrent devices, add a space dimension:

```sql
SELECT add_dimension('readings', by_hash('device_id', 4));
```

### High-Volume Ingestion

Batch readings from gateways. Telegraf or a custom collector can push thousands of rows per `COPY`/batch.

```sql
INSERT INTO readings (time, device_id, temperature, humidity, battery) VALUES
  ('2026-05-29 10:00', 1, 21.4, 45.2, 0.92),
  ('2026-05-29 10:00', 2, 19.8, 48.0, 0.88);
```

### Rollups With Continuous Aggregates

Dashboards rarely need per-second raw data; serve them from a CAGG.

```sql
CREATE MATERIALIZED VIEW readings_5m
WITH (timescaledb.continuous) AS
SELECT time_bucket('5 minutes', time) AS bucket,
       device_id,
       avg(temperature) AS avg_temp,
       max(temperature) AS max_temp,
       min(battery)     AS min_battery
FROM readings
GROUP BY bucket, device_id
WITH NO DATA;

SELECT add_continuous_aggregate_policy('readings_5m',
    start_offset => INTERVAL '1 hour',
    end_offset   => INTERVAL '5 minutes',
    schedule_interval => INTERVAL '5 minutes');
```

### Gap Filling for Offline Devices

Devices go offline; fill gaps for clean charts.

```sql
SELECT time_bucket_gapfill('5 minutes', time) AS bucket,
       device_id,
       locf(avg(temperature)) AS temp
FROM readings
WHERE time >= now() - INTERVAL '3 hours' AND time < now()
GROUP BY bucket, device_id
ORDER BY bucket;
```

### Lifecycle: Compress and Retain

```sql
ALTER TABLE readings SET (
  timescaledb.compress,
  timescaledb.compress_segmentby = 'device_id',
  timescaledb.compress_orderby   = 'time DESC');

SELECT add_columnstore_policy('readings', after => INTERVAL '7 days');
SELECT add_retention_policy('readings', drop_after => INTERVAL '90 days');
SELECT add_retention_policy('readings_5m', drop_after => INTERVAL '2 years');
```

### Alerting on Latest State

```sql
-- Latest reading per device, flag low battery
SELECT device_id,
       last(temperature, time) AS temp,
       last(battery, time)     AS battery
FROM readings
WHERE time > now() - INTERVAL '10 minutes'
GROUP BY device_id
HAVING last(battery, time) < 0.15;
```

### Geospatial IoT

Combine with **PostGIS** for location-aware sensors, store a `geometry` column and index it with GiST; both extensions coexist in one database.

### Reference Architecture

```
Devices → MQTT/HTTP gateway → Telegraf/collector (batched)
        → TimescaleDB hypertable (rowstore hot)
        → compress @7d → CAGG rollups → Grafana dashboards
        → retention @90d raw, 2y rollups → (Cloud) tier to S3
```

### Key Takeaways

- Model narrow readings hypertable + relational devices table; index `(device_id, time DESC)`.
- Batch ingest; add a space dimension for very many concurrent devices.
- Serve dashboards from continuous aggregates and gap-fill offline devices with `locf`.
- Compress after a week, retain raw for months and rollups for years; tier on Cloud.
- Use `last()` for current state/alerts and PostGIS for geospatial sensors.
