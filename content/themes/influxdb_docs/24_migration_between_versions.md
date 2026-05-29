# InfluxDB
## 24. Migration Between Versions

### Why Migration Is Nontrivial

Moving between InfluxDB major versions is not a simple upgrade — the **storage engines, query languages, and APIs differ fundamentally**:

| From → To | Storage change | Language change |
|-----------|---------------|-----------------|
| 1.x → 2.x | TSM → TSM | InfluxQL → +Flux |
| 2.x → 3.x | TSM → IOx (Parquet) | Flux → SQL/InfluxQL (**Flux dropped**) |
| 1.x → 3.x | TSM → IOx | InfluxQL retained; +SQL |

The biggest discontinuity is **2.x → 3.x**: a new engine and the **removal of Flux**.

### General Migration Strategy

The safest, most portable approach for any version jump is **export → transform → import** via **line protocol**, run as a **dual-write/backfill** so you can validate before cutover.

```
1. Stand up the new instance alongside the old.
2. Dual-write new incoming data to both (Telegraf/app).
3. Backfill historical data via export → import.
4. Validate query parity on the new instance.
5. Cut reads over to the new instance.
6. Decommission the old instance.
```

### Migrating 1.x → 2.x

InfluxDB 2.x includes an in-place upgrade path for 1.x:

```bash
# Upgrade a 1.x data directory and config to 2.x
influxd upgrade \
  --v1-dir /var/lib/influxdb \
  --bolt-path ~/.influxdbv2/influxd.bolt \
  --engine-path ~/.influxdbv2/engine
```

This maps v1 databases/retention policies to v2 buckets and migrates users to tokens. v1 InfluxQL clients can keep working through v2's **1.x compatibility API** (`/query`, `/write`).

### Migrating 2.x → 3.x

There is **no in-place engine upgrade** from TSM to IOx — the formats are incompatible. Migrate by re-ingesting data:

**Step 1 — Export from v2** (as line protocol or CSV):

```bash
# Export a v2 bucket's data; query to line protocol or annotated CSV
influx query 'from(bucket:"metrics") |> range(start: 2025-01-01T00:00:00Z)' \
  --raw > metrics.csv
```

Or export from the underlying engine via `influxd inspect export-lp` (v2) to produce line protocol.

**Step 2 — Import into v3:**

```bash
influxdb3 write --database metrics --file metrics.lp
```

**Step 3 — Rewrite queries.** Convert **Flux to SQL/InfluxQL**. There is no automatic Flux-to-SQL translator — plan to reimplement Tasks and Flux queries:

```flux
# OLD (Flux, v2)
from(bucket:"metrics") |> range(start:-1h)
  |> filter(fn:(r)=> r._measurement=="cpu" and r._field=="usage")
  |> aggregateWindow(every:5m, fn:mean)
```

```sql
-- NEW (SQL, v3)
SELECT date_bin(INTERVAL '5 minutes', time) AS t, mean(usage) AS usage
FROM cpu
WHERE time >= now() - INTERVAL '1 hour'
GROUP BY t ORDER BY t;
```

**Step 4 — Reimplement Tasks/CQs** as v3 **Processing Engine** plugins (scheduled triggers) or the **Downsampler plugin**.

### Migrating 1.x → 3.x

Since v3 still supports **InfluxQL**, query migration is lighter, but the engine still requires re-ingestion:

```bash
# Export line protocol from v1
influx_inspect export -database telegraf -out telegraf.lp -lponly

# Import into v3
influxdb3 write --database telegraf --file telegraf.lp
```

Most InfluxQL dashboards work against v3 with minor adjustments; replace Continuous Queries with the Processing Engine.

### Schema Simplification Opportunity

When migrating to v3, revisit schemas designed around TSM's **cardinality limits**. Identifiers previously kept out of tags (to avoid cardinality blowup) can be **promoted back into tag values** — v3 handles high cardinality natively. Just keep the **column count** in check.

### Compatibility APIs Ease Transition

- **v2** offers a **1.x-compatible** `/write` and `/query` API.
- **v3** offers a **v2-compatible** `/api/v2/write` endpoint and accepts InfluxQL.

These let existing write clients and InfluxQL dashboards keep working during a phased migration.

### Validation Checklist

| Check | How |
|-------|-----|
| Point counts match | Compare `count()` per measurement/time range |
| Aggregate parity | Compare key dashboard query results |
| Schema mapping | Confirm tags/fields/types carried over |
| Timestamps preserved | Spot-check earliest/latest points |
| Performance acceptable | Run representative queries with `EXPLAIN` |

### Key Takeaways

- Engine changes mean migration is **export → import (line protocol)**, not in-place — especially **2.x → 3.x**.
- **1.x → 2.x** has an in-place `influxd upgrade`; **2.x → 3.x** requires re-ingestion and **rewriting Flux to SQL/InfluxQL**.
- Reimplement **Tasks/CQs** as v3 **Processing Engine** plugins; use compatibility APIs for phased cutover.
- Migrating to v3 lets you **simplify schemas** that were contorted to avoid TSM cardinality limits.
