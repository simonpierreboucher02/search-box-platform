# InfluxDB
## 10. Databases, Buckets, and Retention

### Containers Across Versions

The top-level container for time series data has different names per version:

| Version | Container | Retention model |
|---------|-----------|-----------------|
| 1.x | Database + Retention Policy (RP) | RP per database |
| 2.x | Bucket | Retention period on the bucket |
| 3.x | Database | Retention period on the database |

In **InfluxDB 3**, the **database** is the unit of organization and retention. (Some v3 tooling and the v2-compatible API treat "bucket" as a synonym for database.)

### Creating and Managing Databases (InfluxDB 3)

```bash
# Create a database
influxdb3 create database sensors

# Create with a retention period
influxdb3 create database sensors --retention-period 90d

# List databases
influxdb3 show databases

# Update retention
influxdb3 update database sensors --retention-period 30d

# Delete a database (irreversible)
influxdb3 delete database sensors
```

Retention durations accept units like `d` (days), `w` (weeks), `h` (hours). A database with **no retention period retains data indefinitely** (subject to product limits — Core constrains the historical query window).

### How Retention Works in InfluxDB 3

InfluxDB 3 enforces retention by **expiring whole partitions** (typically day-aligned Parquet files) once they age beyond the retention period. Because data is partitioned by time, expiring old data is efficient — the engine drops entire files and updates the Catalog rather than deleting individual rows.

- **Core** focuses on recent data and limits how far back queries can reach (recent-data window).
- **Enterprise** removes the historical query-window limit, enabling long retention and full historical querying.

### Buckets in InfluxDB 2.x

In v2, a **bucket** combines storage and retention. Every write targets a bucket within an **organization**.

```bash
# Create a bucket with 30-day retention
influx bucket create --name metrics --org my-org --retention 30d

# List buckets
influx bucket list --org my-org

# Update retention
influx bucket update --name metrics --retention 7d --org my-org
```

In v2, retention is enforced by deleting **shards** whose time range falls entirely outside the retention period.

### Databases and Retention Policies in InfluxDB 1.x

v1 separates the **database** from one or more **retention policies (RPs)**. Each RP defines a duration and replication factor and owns a set of shards.

```sql
CREATE DATABASE telegraf
CREATE RETENTION POLICY "one_year" ON "telegraf"
  DURATION 52w REPLICATION 1 DEFAULT
SHOW RETENTION POLICIES ON "telegraf"
ALTER RETENTION POLICY "one_year" ON "telegraf" DURATION 26w
```

In v1, a fully-qualified measurement is `"database"."retention_policy"."measurement"`. The classic v1 downsampling pattern combines a short-retention RP for raw data with a long-retention RP for aggregates fed by a **Continuous Query**.

### Choosing a Retention Strategy

| Goal | Strategy |
|------|----------|
| Keep raw high-resolution data short-term | Short retention on the raw database/bucket |
| Keep aggregates long-term | Separate database/bucket with long retention + downsampling task |
| Compliance / archive | Long or infinite retention on object storage (Enterprise/Cloud) |
| Edge / limited storage | Short retention, replicate important data upstream |

A common multi-tier layout:

```
raw_metrics      → retention 7d   (full resolution)
metrics_5m       → retention 90d  (5-minute downsample)
metrics_1h       → retention 2y   (1-hour downsample)
```

### Naming and Organization Tips

- Use clear, environment-scoped names (`prod_app_metrics`, `staging_iot`).
- Avoid putting unrelated workloads with very different retention in one container.
- Separate **raw** and **downsampled** data into different databases/buckets so retention can differ.

### Listing and Inspecting

```bash
# v3
influxdb3 show databases

# v2
influx bucket list --org my-org

# v1
SHOW DATABASES
SHOW RETENTION POLICIES ON telegraf
```

### Key Takeaways

- The container is a **database** in v1/v3 and a **bucket** in v2; v1 adds **retention policies** within a database.
- In InfluxDB 3, retention is set per **database** and enforced by **expiring time-partitioned Parquet files** efficiently.
- Use **multi-tier retention** (short raw + long downsampled) to balance resolution against storage cost.
- Core limits the historical window; **Enterprise/Cloud** support long retention and full historical queries.
