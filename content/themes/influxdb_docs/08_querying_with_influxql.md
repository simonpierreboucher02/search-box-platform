# InfluxDB
## 8. Querying with InfluxQL

### What Is InfluxQL?

**InfluxQL** is InfluxDB's original, SQL-like query language, introduced in v1.x. It is purpose-built for time series and remains supported across **1.x, 2.x, and InfluxDB 3** (Core, Enterprise, Cloud). It is the most familiar language for users migrating from older InfluxDB versions and is widely used by Grafana dashboards.

### InfluxQL vs. SQL in InfluxDB 3

InfluxDB 3 supports both languages. InfluxQL is convenient for existing dashboards and simple time-series patterns; native SQL is more powerful for joins, window functions, and complex analytics. Internally, InfluxDB 3 translates InfluxQL into the DataFusion execution engine.

### Basic Queries

```sql
-- Select fields from a measurement
SELECT "temp", "hum" FROM "home" WHERE time > now() - 6h

-- Filter by a tag
SELECT "temp" FROM "home" WHERE "room" = 'kitchen' AND time > now() - 1h
```

Identifiers (measurements, tags, fields) are typically **double-quoted**; string literals use **single quotes**.

### Aggregations and GROUP BY time()

The signature InfluxQL feature is **`GROUP BY time()`** for time-windowed aggregation:

```sql
SELECT mean("temp") AS avg_temp
FROM "home"
WHERE time > now() - 24h
GROUP BY time(5m), "room"
```

This buckets data into 5-minute windows per room. Combine with `fill()` to handle empty windows:

```sql
SELECT mean("temp")
FROM "home"
WHERE time > now() - 3h
GROUP BY time(10m)
FILL(null)     -- options: null, none, previous, linear, or a literal value
```

### Common InfluxQL Functions

| Category | Functions |
|----------|-----------|
| Aggregate | `mean`, `sum`, `count`, `median`, `mode`, `stddev`, `spread` |
| Selector | `first`, `last`, `min`, `max`, `top`, `bottom`, `percentile` |
| Transform | `derivative`, `difference`, `moving_average`, `cumulative_sum`, `non_negative_derivative` |

```sql
-- Rate of change per minute
SELECT derivative(mean("bytes"), 1m)
FROM "net"
WHERE time > now() - 1h
GROUP BY time(1m)
```

### Selectors and Math

```sql
-- Top 3 hottest readings
SELECT top("temp", 3) FROM "home" WHERE time > now() - 1d

-- Arithmetic on fields
SELECT ("usage_user" + "usage_system") AS busy FROM "cpu" WHERE time > now() - 1h
```

### Subqueries

```sql
SELECT max("avg_temp")
FROM (
  SELECT mean("temp") AS avg_temp
  FROM "home"
  WHERE time > now() - 1d
  GROUP BY time(1h), "room"
)
GROUP BY "room"
```

### Schema Exploration Commands

InfluxQL includes meta queries (most useful in 1.x/2.x; some are mapped or limited in v3):

```sql
SHOW MEASUREMENTS
SHOW TAG KEYS FROM "home"
SHOW TAG VALUES FROM "home" WITH KEY = "room"
SHOW FIELD KEYS FROM "home"
SHOW DATABASES
```

### Running InfluxQL in InfluxDB 3

```bash
# CLI
influxdb3 query --database sensors --language influxql \
  'SELECT mean("temp") FROM "home" WHERE time > now() - 1h GROUP BY time(5m)'
```

```bash
# HTTP API
curl "http://localhost:8181/api/v3/query_influxql" \
  -H "Authorization: Bearer $INFLUXDB3_AUTH_TOKEN" \
  --data-urlencode "db=sensors" \
  --data-urlencode "q=SELECT mean(\"temp\") FROM \"home\" WHERE time > now() - 1h GROUP BY time(5m)"
```

### InfluxQL in InfluxDB 1.x

In v1.x, InfluxQL was the primary language and supported additional DDL/DML:

```sql
CREATE DATABASE telegraf
CREATE RETENTION POLICY "one_year" ON "telegraf" DURATION 52w REPLICATION 1
SELECT * INTO "downsampled"."autogen"."cpu_5m" FROM "cpu" GROUP BY time(5m)
DROP MEASUREMENT "old_data"
```

### Mapping InfluxQL Concepts Across Versions

| Concept | v1.x | v3 |
|---------|------|-----|
| Container | database + retention policy | database |
| Windowing | `GROUP BY time()` | supported (also `date_bin` in SQL) |
| DDL (CREATE DATABASE) | InfluxQL | `influxdb3 create database` CLI |
| `SELECT INTO` | supported | use Processing Engine / tasks instead |

### Limitations to Be Aware Of in v3

- Some legacy InfluxQL meta-queries and DML (like `SELECT INTO`, certain `SHOW` variants) behave differently or are unsupported in InfluxDB 3 — use SQL or the Processing Engine for those workflows.
- For complex analytics (joins across measurements, window functions), prefer **native SQL**.

### Key Takeaways

- **InfluxQL** is the SQL-like, time-series-native language supported across 1.x, 2.x, and v3.
- Its hallmark is **`GROUP BY time()`** windowing with `fill()` and rich selector/transform functions.
- In InfluxDB 3, run it via `--language influxql` or `/api/v3/query_influxql`; it is translated to DataFusion.
- For joins and window functions, prefer **native SQL**; reserve InfluxQL for familiar dashboards and simple patterns.
