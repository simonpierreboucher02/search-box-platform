# QuestDB
## 24. Real World Use Cases Finance And IoT

QuestDB's design—designated timestamp, columnar storage, ASOF joins, fast ingestion—maps directly onto two flagship domains: **capital markets / finance** and **industrial IoT / sensors**. This section presents concrete schemas and queries for each.

### Finance: Tick Data, Trades, And Quotes

Financial workloads ingest enormous streams of trades and quotes and need temporal joins, OHLC candles, and time-weighted statistics.

#### Schemas

```sql
CREATE TABLE trades (
    symbol SYMBOL CAPACITY 4096 INDEX,
    side   SYMBOL,
    price  DOUBLE,
    amount DOUBLE,
    ts     TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL
  DEDUP UPSERT KEYS(ts, symbol, side);

CREATE TABLE quotes (
    symbol SYMBOL CAPACITY 4096 INDEX,
    bid    DOUBLE,
    ask    DOUBLE,
    ts     TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL;
```

#### Enriching Trades With Prevailing Quotes (ASOF JOIN)

```sql
SELECT t.ts, t.symbol, t.price,
       q.bid, q.ask,
       t.price - (q.bid + q.ask) / 2 AS dist_to_mid
FROM trades t
ASOF JOIN quotes q ON (symbol)
TOLERANCE 1s;
```

Each trade is matched to the most recent quote at or before it, bounded to within 1 second.

#### OHLC Candlesticks

```sql
SELECT ts, symbol,
       first(price) AS open, max(price) AS high,
       min(price)  AS low,  last(price) AS close,
       sum(amount) AS volume
FROM trades
WHERE ts IN '2026-05-29' AND symbol = 'BTC-USD'
SAMPLE BY 1m;
```

#### Time-Weighted Average Price (TWAP)

```sql
SELECT ts, symbol, twap(price) AS twap_1h
FROM trades
SAMPLE BY 1h;
```

#### Latest Price Per Symbol

```sql
SELECT * FROM trades LATEST ON ts PARTITION BY symbol;
```

#### Markout Analysis (HORIZON JOIN)

Recent QuestDB versions add `HORIZON JOIN` for markout analysis—comparing a trade's price to a future reference price at a fixed horizon, a standard transaction-cost metric in trading.

### IoT: Sensor Telemetry And Predictive Maintenance

IoT workloads ingest high-frequency, often out-of-order telemetry from many devices and need downsampling, current-state lookups, and anomaly detection.

#### Schema

```sql
CREATE TABLE sensor_readings (
    device_id SYMBOL CAPACITY 1000000 INDEX,
    site      SYMBOL,
    metric    SYMBOL,
    value     DOUBLE,
    status    SYMBOL,
    ts        TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL
  DEDUP UPSERT KEYS(ts, device_id, metric)
  TTL 90 DAYS;
```

#### Current State Of Every Device

```sql
SELECT device_id, metric, value, status, ts
FROM sensor_readings
WHERE site = 'plant-a'
LATEST ON ts PARTITION BY device_id, metric;
```

#### Downsampled Trends With Gap Filling

```sql
SELECT ts, device_id, avg(value) AS avg_value
FROM sensor_readings
WHERE metric = 'temperature' AND ts > dateadd('d', -7, now())
SAMPLE BY 15m
FILL(LINEAR);
```

#### Anomaly Detection With Window Functions

```sql
SELECT ts, device_id, value,
       avg(value)   OVER w AS mean,
       stddev_samp(value) OVER w AS sd
FROM sensor_readings
WHERE metric = 'vibration'
WINDOW w AS (PARTITION BY device_id ORDER BY ts
             ROWS BETWEEN 100 PRECEDING AND CURRENT ROW);
-- flag rows where |value - mean| > 3 * sd downstream
```

#### Geospatial Telemetry (Geohash)

```sql
CREATE TABLE vehicle_pos (
    vehicle SYMBOL,
    pos GEOHASH(8c),
    speed DOUBLE,
    ts TIMESTAMP
) TIMESTAMP(ts) PARTITION BY HOUR WAL;
```

### Other Domains

- **Application/infra metrics**: Telegraf → QuestDB as a Prometheus long-term store.
- **Connected vehicles / logistics**: geohash + ASOF joins to correlate position with events.
- **Energy/utilities**: smart-meter time series with TTL-driven retention and materialized-view rollups.

### Why QuestDB Fits These Domains

| Need | QuestDB feature |
|------|-----------------|
| Massive ingest | ILP high-throughput path |
| Trade/quote enrichment | `ASOF JOIN` (+ `TOLERANCE`) |
| Candles / rollups | `SAMPLE BY`, materialized views |
| Current state | `LATEST ON` |
| Out-of-order data | O3 merge on apply |
| Retention | TTL + partition drop / Parquet |
| Idempotent pipelines | `DEDUP` |

### Key Takeaways

- **Finance**: model `trades`/`quotes`, enrich with **ASOF JOIN + TOLERANCE**, build **OHLC** with `first/max/min/last`, use **twap()** and **HORIZON JOIN** for trading analytics.
- **IoT**: high-cardinality device symbols, **DEDUP** + **TTL**, **LATEST ON** for current state, **SAMPLE BY ... FILL** for trends, and **window functions** for anomaly detection.
- **Geohash** types support geospatial telemetry; the same patterns extend to metrics, energy, and logistics.
