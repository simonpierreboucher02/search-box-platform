# InfluxDB
## 7. Querying with SQL

### Native SQL in InfluxDB 3

A landmark feature of **InfluxDB 3** is **native SQL** support, powered by **Apache DataFusion**. This provides a full-featured, standards-aligned SQL engine extended with time-series-specific functions. SQL is the recommended query language for new InfluxDB 3 applications.

> SQL is available in InfluxDB 3 (Core, Enterprise, Cloud Serverless/Dedicated/Clustered). It is **not** available in InfluxDB 1.x or 2.x, which use InfluxQL and/or Flux.

### Tables and Columns

In SQL terms, each **measurement is a table**, each **tag and field is a column**, and there is always a `time` column. A point is a row.

```sql
-- Inspect available tables
SHOW TABLES;

-- See the columns of a table
SELECT * FROM home LIMIT 1;
```

### Basic Selection and Filtering

```sql
SELECT time, room, temp, hum
FROM home
WHERE time >= now() - INTERVAL '6 hours'
  AND room = 'kitchen'
ORDER BY time DESC
LIMIT 100;
```

Note the time predicate uses standard SQL `INTERVAL` syntax and the `now()` function. **Always include a time bound** — it lets DataFusion prune Parquet files and dramatically reduces scan cost.

### Aggregations

```sql
SELECT
  room,
  mean(temp)  AS avg_temp,
  max(temp)   AS max_temp,
  min(temp)   AS min_temp,
  count(temp) AS n
FROM home
WHERE time >= now() - INTERVAL '1 day'
GROUP BY room;
```

### Time Bucketing with date_bin

For downsampling and time-windowed aggregation, use **`date_bin`**, which groups rows into fixed-width time buckets:

```sql
SELECT
  date_bin(INTERVAL '5 minutes', time) AS bucket,
  room,
  mean(temp) AS avg_temp
FROM home
WHERE time >= now() - INTERVAL '3 hours'
GROUP BY bucket, room
ORDER BY bucket;
```

`date_bin(stride, source [, origin])` is the InfluxDB 3 equivalent of InfluxQL's `GROUP BY time()`.

### Selector and Time-Series Functions

InfluxDB extends DataFusion with time-series helpers:

```sql
-- Most recent value per series
SELECT room, selector_last(temp, time)['value'] AS latest_temp
FROM home
WHERE time >= now() - INTERVAL '1 hour'
GROUP BY room;
```

Common selectors include `selector_first`, `selector_last`, `selector_min`, `selector_max`, each returning a struct with `value` and `time`.

### Window Functions

Because it is real SQL, InfluxDB 3 supports window functions for moving averages, ranking, and cumulative calculations:

```sql
SELECT
  time,
  room,
  temp,
  avg(temp) OVER (
    PARTITION BY room
    ORDER BY time
    ROWS BETWEEN 4 PRECEDING AND CURRENT ROW
  ) AS moving_avg_5
FROM home
WHERE time >= now() - INTERVAL '1 hour';
```

### Joins and Unions

```sql
-- Join two measurements on time and a tag
SELECT t.time, t.room, t.temp, h.hum
FROM temperature t
JOIN humidity h
  ON t.time = h.time AND t.room = h.room
WHERE t.time >= now() - INTERVAL '1 hour';
```

### Querying via the CLI

```bash
influxdb3 query \
  --database sensors \
  --language sql \
  "SELECT mean(temp) FROM home WHERE time >= now() - INTERVAL '1 hour'"
```

The `--language` flag defaults to `sql`; use `influxql` to switch.

### Querying via the HTTP API

```bash
curl "http://localhost:8181/api/v3/query_sql" \
  -H "Authorization: Bearer $INFLUXDB3_AUTH_TOKEN" \
  --data-urlencode "db=sensors" \
  --data-urlencode "q=SELECT mean(temp) FROM home WHERE time >= now() - INTERVAL '1 hour'" \
  --data-urlencode "format=json"
```

Supported output formats include `json`, `jsonl`, `csv`, `pretty`, and `parquet`.

### Querying via the Python Client (Arrow)

```python
from influxdb_client_3 import InfluxDBClient3

client = InfluxDBClient3(host="http://localhost:8181",
                         token="apiv3_token", database="sensors")

# Returns a pyarrow Table; convert to pandas easily
table = client.query("SELECT * FROM home WHERE time >= now() - INTERVAL '1 hour'")
df = table.to_pandas()
print(df.head())
```

Results stream as **Apache Arrow** over **Flight (gRPC)**, making conversion to pandas/Polars zero-copy-friendly and fast.

### Performance Tips for SQL

- **Always bound time** in `WHERE` to enable file pruning.
- **Project only needed columns** (`SELECT col1, col2`, not `SELECT *`).
- **Push predicates on tags** to skip irrelevant partitions.
- Prefer `date_bin` for windowing rather than client-side bucketing.

### Key Takeaways

- InfluxDB 3 offers **native SQL via DataFusion**, including joins, unions, and window functions.
- Use **`date_bin`** for time bucketing and **selector** functions for first/last values.
- Query through CLI (`--language sql`), the `/api/v3/query_sql` endpoint, or Arrow Flight clients.
- Bound time and project columns to let the engine prune Parquet files for speed.
