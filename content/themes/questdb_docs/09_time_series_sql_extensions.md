# QuestDB
## 9. Time-Series SQL Extensions

QuestDB's signature feature is its set of **time-series SQL extensions**: operators that make temporal analytics concise and fast. The three most important are **SAMPLE BY**, **LATEST ON**, and the time-series joins **ASOF / LT / SPLICE**.

### SAMPLE BY: Time-Bucket Aggregation

`SAMPLE BY` downsamples a time series into fixed-width buckets along the designated timestamp:

```sql
SELECT ts, symbol,
       avg(price) AS avg_price,
       max(price) AS high,
       min(price) AS low
FROM trades
WHERE ts IN '2026-05-29'
SAMPLE BY 1h;
```

Supported bucket units: `T` (ms), `s`, `m`, `h`, `d`, `M`, `y` — e.g. `15m`, `1h`, `1d`.

#### FILL: Handling Empty Buckets

By default, empty intervals are skipped. `FILL` controls what happens when a bucket has no data:

```sql
SELECT ts, symbol, avg(price)
FROM trades
SAMPLE BY 1h
FILL(NULL);        -- or LINEAR, PREV, 0, or a constant
```

| FILL mode | Behavior |
|-----------|----------|
| `NONE` | Skip empty buckets (default) |
| `NULL` | Emit NULL for the measure |
| `PREV` | Carry forward the previous value |
| `LINEAR` | Interpolate linearly between neighbors |
| `<const>` | Use a constant (e.g. `FILL(0)`) |

#### ALIGN TO And Time Zones

```sql
SELECT ts, avg(price)
FROM trades
SAMPLE BY 1d
ALIGN TO CALENDAR TIME ZONE 'America/New_York';
```

`ALIGN TO CALENDAR` snaps buckets to calendar boundaries (and respects DST in the given time zone). `ALIGN TO FIRST OBSERVATION` aligns to the first row's timestamp.

#### FROM-TO

Bound the sampled range and generate buckets even before/after data exists:

```sql
SELECT ts, avg(price) FROM trades
SAMPLE BY 1h FROM '2026-05-29' TO '2026-05-30' FILL(NULL);
```

### LATEST ON: Current State Per Key

`LATEST ON ... PARTITION BY` returns the most recent row for each key—ideal for "current value per device/symbol" without an expensive `GROUP BY`:

```sql
SELECT * FROM trades
LATEST ON ts PARTITION BY symbol;
```

This yields the newest trade for every symbol. Because QuestDB stores data in time order, it scans backward from the latest partition and stops early, making `LATEST ON` very efficient. Combine with filters:

```sql
SELECT * FROM sensors
WHERE site = 'plant-a'
LATEST ON reading_ts PARTITION BY sensor_id;
```

### ASOF JOIN: Temporal Join On Nearest Prior Timestamp

`ASOF JOIN` matches each left row with the **most recent right row at or before** the left row's timestamp. The classic use is attaching the prevailing quote to each trade:

```sql
SELECT t.ts, t.symbol, t.price, q.bid, q.ask
FROM trades t
ASOF JOIN quotes q ON (symbol);
```

For each trade, QuestDB finds the latest quote for the same `symbol` whose timestamp ≤ the trade's timestamp.

#### TOLERANCE

`TOLERANCE` bounds how far back a match may be, allowing early scan termination and avoiding stale matches:

```sql
SELECT t.ts, t.price, q.bid, q.ask
FROM trades t
ASOF JOIN quotes q ON (symbol)
TOLERANCE 2s;
```

If no quote exists within 2 seconds before a trade, the right-side columns are NULL.

### LT JOIN: Strictly Earlier

`LT JOIN` is like ASOF but requires the right timestamp be **strictly less than** the left (useful to avoid same-timestamp self-matching):

```sql
SELECT a.ts, a.price, b.price AS prev_price
FROM trades a
LT JOIN trades b ON (symbol);
```

### SPLICE JOIN

`SPLICE JOIN` is a full temporal outer join: it produces a row whenever either side changes, carrying forward the last known value of the other side—useful to reconstruct combined state timelines.

### Combining Extensions

```sql
SELECT ts, symbol, avg(price) AS vwap_proxy
FROM (
    SELECT t.ts, t.symbol, t.price
    FROM trades t
    ASOF JOIN quotes q ON (symbol)
)
SAMPLE BY 5m;
```

### Key Takeaways

- **SAMPLE BY** buckets time series; combine with `FILL`, `ALIGN TO CALENDAR`, time zones, and `FROM-TO`.
- **LATEST ON ... PARTITION BY** returns the current row per key with an efficient backward scan.
- **ASOF JOIN** matches the nearest prior timestamp (use `TOLERANCE` to bound matches); **LT JOIN** requires strictly earlier; **SPLICE JOIN** builds combined state timelines.
- These operators rely on the designated timestamp and time-ordered storage for performance.
