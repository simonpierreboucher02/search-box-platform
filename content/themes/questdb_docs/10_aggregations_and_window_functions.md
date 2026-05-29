# QuestDB
## 10. Aggregations And Window Functions

Beyond `SAMPLE BY`, QuestDB offers a full suite of **aggregate functions** and **SQL-standard window functions** for analytical queries—computing running totals, moving averages, rankings, and time-weighted statistics over ordered data.

### Aggregate Functions

| Function | Purpose |
|----------|---------|
| `count()`, `count(col)` | Row / non-null counts |
| `sum()`, `avg()`, `min()`, `max()` | Basic reductions |
| `first()`, `last()` | First/last value by timestamp order |
| `stddev_samp()`, `stddev_pop()`, `variance()` | Dispersion |
| `ksum()`, `nsum()` | Kahan / Neumaier high-precision sums |
| `haversine_dist_deg()` | Great-circle distance |
| `twap()` | Time-weighted average price |
| `approx_count_distinct()` | HyperLogLog cardinality estimate |
| `approx_percentile()` | Approximate percentile |

Example:

```sql
SELECT symbol,
       count()                  AS n,
       avg(price)               AS mean,
       stddev_samp(price)       AS sd,
       approx_percentile(price, 0.95) AS p95
FROM trades
WHERE ts IN '2026-05-29'
GROUP BY symbol;
```

### first() / last() With SAMPLE BY (OHLC)

A classic financial pattern—open/high/low/close candles—combines aggregates with `SAMPLE BY`:

```sql
SELECT ts, symbol,
       first(price) AS open,
       max(price)   AS high,
       min(price)   AS low,
       last(price)  AS close,
       sum(amount)  AS volume
FROM trades
WHERE ts IN '2026-05-29'
SAMPLE BY 1m;
```

### Window Functions

Window functions compute values across a set of rows related to the current row, without collapsing them. Syntax uses `OVER`:

```sql
SELECT ts, symbol, price,
       avg(price) OVER (
           PARTITION BY symbol
           ORDER BY ts
           RANGE BETWEEN '1' HOUR PRECEDING AND CURRENT ROW
       ) AS moving_avg_1h
FROM trades;
```

#### Supported Window Functions

| Function | Purpose |
|----------|---------|
| `row_number()` | Sequential row index within partition |
| `rank()`, `dense_rank()` | Ranking |
| `avg()`, `sum()`, `min()`, `max()`, `count()` | Windowed aggregates |
| `first_value()`, `last_value()`, `nth_value()` | Positional values |
| `lag()`, `lead()` | Previous / next row values |
| Statistical window functions | e.g. windowed stddev / variance |

#### Frame Specifications

QuestDB supports both **ROWS** and **RANGE** frames:

```sql
-- Row-count frame: last 20 rows
SELECT ts, price,
  avg(price) OVER (ORDER BY ts ROWS BETWEEN 19 PRECEDING AND CURRENT ROW) ma20
FROM trades;

-- Time-range frame: last 5 minutes
SELECT ts, price,
  sum(amount) OVER (ORDER BY ts RANGE BETWEEN '5' MINUTE PRECEDING AND CURRENT ROW) vol5m
FROM trades;
```

`RANGE` frames use the ordering column's values (here, timestamps with duration literals), which is especially natural for time series.

### Named WINDOW Definitions

QuestDB supports SQL-standard named windows to avoid repetition:

```sql
SELECT ts, symbol, price,
       avg(price) OVER w  AS ma,
       max(price) OVER w  AS hi
FROM trades
WINDOW w AS (PARTITION BY symbol ORDER BY ts
             ROWS BETWEEN 100 PRECEDING AND CURRENT ROW);
```

### lag() / lead() For Deltas

```sql
SELECT ts, symbol, price,
       price - lag(price) OVER (PARTITION BY symbol ORDER BY ts) AS price_change
FROM trades;
```

### Combining With SAMPLE BY

A common pipeline: downsample first, then apply window analytics on the buckets.

```sql
WITH bars AS (
    SELECT ts, symbol, last(price) AS close
    FROM trades SAMPLE BY 1m
)
SELECT ts, symbol, close,
       avg(close) OVER (PARTITION BY symbol ORDER BY ts
                        ROWS BETWEEN 19 PRECEDING AND CURRENT ROW) AS sma20
FROM bars;
```

### Performance Notes

- Window functions require an ordering; provide a sensible `PARTITION BY`/`ORDER BY` to keep memory bounded.
- Approximate aggregates (`approx_count_distinct`, `approx_percentile`) trade exactness for speed and low memory on high-cardinality data.
- Push time filters into the `WHERE` clause so partition pruning happens before windowing.

### Key Takeaways

- Rich aggregates include `first()`/`last()` (great for OHLC), `twap()`, and approximate functions for scale.
- **Window functions** (`OVER`) compute running/moving metrics with `ROWS` or time-based `RANGE` frames.
- Named `WINDOW` clauses reduce repetition; `lag()`/`lead()` compute deltas.
- Filter by time first to prune partitions before aggregating or windowing.
