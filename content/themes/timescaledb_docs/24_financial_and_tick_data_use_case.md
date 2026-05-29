# TimescaleDB
## 24. Financial and Tick Data Use Case

### Why Finance Loves TimescaleDB

Market data, trades, quotes, and ticks, is high-frequency time-series with strict ordering and heavy analytical querying (OHLCV candles, VWAP, returns). TimescaleDB provides fast ingest, candlestick aggregation via continuous aggregates, and excellent compression for historical tick archives, all in SQL.

### Tick Schema

```sql
CREATE TABLE ticks (
    time     TIMESTAMPTZ      NOT NULL,
    symbol   TEXT             NOT NULL,
    price    DOUBLE PRECISION NOT NULL,
    volume   DOUBLE PRECISION NOT NULL
);

SELECT create_hypertable('ticks', by_range('time', INTERVAL '1 day'));
CREATE INDEX ON ticks (symbol, time DESC);
```

### Building OHLCV Candles

The classic open/high/low/close/volume candle uses `first()` and `last()` with `time_bucket`. Make it a continuous aggregate for instant chart loads.

```sql
CREATE MATERIALIZED VIEW candle_1m
WITH (timescaledb.continuous) AS
SELECT time_bucket('1 minute', time) AS bucket,
       symbol,
       first(price, time) AS open,
       max(price)         AS high,
       min(price)         AS low,
       last(price, time)  AS close,
       sum(volume)        AS volume
FROM ticks
GROUP BY bucket, symbol
WITH NO DATA;

SELECT add_continuous_aggregate_policy('candle_1m',
    start_offset => INTERVAL '10 minutes',
    end_offset   => INTERVAL '1 minute',
    schedule_interval => INTERVAL '1 minute');
```

### Hierarchical Candles

Build higher timeframes from the 1-minute candle to avoid rescanning raw ticks.

```sql
CREATE MATERIALIZED VIEW candle_1h
WITH (timescaledb.continuous) AS
SELECT time_bucket('1 hour', bucket) AS hour,
       symbol,
       first(open, bucket) AS open,
       max(high)           AS high,
       min(low)            AS low,
       last(close, bucket) AS close,
       sum(volume)         AS volume
FROM candle_1m
GROUP BY hour, symbol
WITH NO DATA;
```

### VWAP and Returns

```sql
-- Volume-weighted average price per 5-minute bucket
SELECT time_bucket('5 minutes', time) AS bucket, symbol,
       sum(price * volume) / nullif(sum(volume),0) AS vwap
FROM ticks
WHERE time > now() - INTERVAL '1 day'
GROUP BY bucket, symbol;

-- Simple returns using window functions
SELECT time, symbol, close,
       close / lag(close) OVER (PARTITION BY symbol ORDER BY time) - 1 AS ret
FROM candle_1m
WHERE symbol = 'AAPL' AND bucket > now() - INTERVAL '1 day';
```

### Gap Filling Illiquid Symbols

```sql
SELECT time_bucket_gapfill('1 minute', time) AS bucket, symbol,
       locf(last(price, time)) AS price
FROM ticks
WHERE time >= now() - INTERVAL '1 hour' AND time < now()
  AND symbol = 'XYZ'
GROUP BY bucket, symbol;
```

### Compression for Tick Archives

Tick data compresses extremely well, ideal for cheap multi-year archives.

```sql
ALTER TABLE ticks SET (
  timescaledb.compress,
  timescaledb.compress_segmentby = 'symbol',
  timescaledb.compress_orderby   = 'time DESC');

SELECT add_columnstore_policy('ticks', after => INTERVAL '2 days');
SELECT add_retention_policy('ticks', drop_after => INTERVAL '5 years');
```

### Correctness Notes

- Use `TIMESTAMPTZ` and a consistent timezone; align candle buckets to exchange sessions if needed (`time_bucket` with offset/origin).
- For exact ordering of same-millisecond ticks, include a sequence/tiebreaker column.
- `first`/`last` are the correct aggregates for open/close, not `min`/`max` of time.

### Key Takeaways

- Model ticks as a hypertable indexed by `(symbol, time DESC)`.
- Build OHLCV candles with `first`/`last` + `time_bucket` as continuous aggregates; stack timeframes hierarchically.
- Compute VWAP and returns with SQL aggregates and window functions.
- Compress aggressively for cheap multi-year tick archives.
- Use `TIMESTAMPTZ`, session-aligned buckets, and tiebreakers for correctness.
