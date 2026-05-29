# QuestDB
## 21. Grafana And Visualization

QuestDB integrates cleanly with **Grafana** and other BI tools through its **PostgreSQL wire protocol**, making it straightforward to build real-time time-series dashboards backed by QuestDB's fast SQL.

### Connecting Grafana To QuestDB

Grafana's **PostgreSQL data source** connects directly to QuestDB on port **8812**:

| Setting | Value |
|---------|-------|
| Host | `questdb-host:8812` |
| Database | `qdb` |
| User | `admin` (or a read-only/service account) |
| Password | your password |
| TLS/SSL | enable in production |
| Version | a recent Postgres version |

Once connected, write SQL queries in panels using QuestDB's time-series extensions.

### Dashboard-Friendly Queries

#### Time-Bucketed Series With SAMPLE BY

```sql
SELECT ts AS time,
       symbol,
       avg(price) AS value
FROM trades
WHERE $__timeFilter(ts)
SAMPLE BY $__interval
FILL(NULL);
```

- `$__timeFilter(ts)` injects Grafana's selected time range into the `WHERE` clause (enables partition pruning).
- `$__interval` adapts the `SAMPLE BY` bucket to the panel width/zoom.

#### OHLC Candles For Finance Panels

```sql
SELECT ts AS time,
       first(price) AS open,
       max(price)   AS high,
       min(price)   AS low,
       last(price)  AS close
FROM trades
WHERE $__timeFilter(ts) AND symbol = '$symbol'
SAMPLE BY $__interval;
```

#### Current State With LATEST ON (Stat / Table Panels)

```sql
SELECT sensor_id, temp_c, reading_ts
FROM sensors
LATEST ON reading_ts PARTITION BY sensor_id;
```

### Grafana Macros And Variables

| Macro | Expands to |
|-------|-----------|
| `$__timeFilter(col)` | `col BETWEEN <from> AND <to>` |
| `$__timeFrom()` / `$__timeTo()` | range bounds |
| `$__interval` | auto bucket width |
| `$variable` | dashboard template variable |

Template variables let users pick a `symbol`, `device`, or `site`:

```sql
-- Variable query to populate a dropdown
SELECT DISTINCT symbol FROM trades;
```

### Performance Tips For Dashboards

- Always include `$__timeFilter(ts)` so panels prune partitions instead of scanning everything.
- Use `SAMPLE BY $__interval` so the number of points scales with screen width, not data volume.
- Back heavy dashboards with **materialized views** (pre-aggregated rollups) so panels read small, pre-computed tables.
- Point dashboards at **read replicas** (Enterprise) to isolate query load from ingestion.
- Avoid `SELECT *`; project only the columns the panel needs.

### Example: Materialized View For A Dashboard

```sql
CREATE MATERIALIZED VIEW trades_1m AS (
    SELECT ts, symbol,
           first(price) o, max(price) h, min(price) l, last(price) c,
           sum(amount) vol
    FROM trades
    SAMPLE BY 1m
) PARTITION BY DAY;
```

Grafana then queries `trades_1m` (already aggregated) for snappy candlestick charts.

### Other Visualization And BI Tools

Because QuestDB speaks PGWire and exposes REST/CSV, it works with:

- **Superset**, **Metabase**, **Redash** (via Postgres connector).
- **Jupyter / pandas** (psycopg2 / SQLAlchemy, or read Parquet partitions directly).
- **Tableau / Power BI** (Postgres connector).
- Custom dashboards via the REST `/exec` (JSON) and `/exp` (CSV) endpoints.

### The Built-In Web Console

For ad-hoc exploration, the **Web Console** at `http://localhost:9000` offers a SQL editor with charting, schema browser, and import wizard—no external tool needed.

### Key Takeaways

- Connect Grafana via the **PostgreSQL data source** on port 8812.
- Use **`$__timeFilter(ts)`** and **`SAMPLE BY $__interval`** for pruned, screen-adaptive panels.
- Build **OHLC** with `first/max/min/last`, and current-state panels with **LATEST ON**.
- Back dashboards with **materialized views** and **read replicas** for performance.
- QuestDB also works with Superset, Metabase, Tableau, Power BI, and pandas; the **Web Console** covers ad-hoc needs.
