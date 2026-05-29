# QuestDB
## 8. SQL Fundamentals

QuestDB speaks a familiar, ANSI-flavored SQL with PostgreSQL wire-protocol compatibility, plus time-series extensions covered later. This section covers the everyday SQL you'll use for filtering, projecting, and combining data.

### SELECT Basics

```sql
SELECT symbol, price, amount, ts
FROM trades
WHERE symbol = 'BTC-USD'
ORDER BY ts DESC
LIMIT 100;
```

QuestDB supports an **implicit SELECT**: in the Web Console you can type just a table name to preview it (`trades` ≡ `SELECT * FROM trades`).

### WHERE And Time Filters

QuestDB has powerful, concise **time interval** syntax on the designated timestamp:

```sql
-- Whole day
SELECT * FROM trades WHERE ts IN '2026-05-29';

-- Whole month
SELECT * FROM trades WHERE ts IN '2026-05';

-- Explicit range
SELECT * FROM trades
WHERE ts BETWEEN '2026-05-29T09:00:00Z' AND '2026-05-29T17:00:00Z';

-- Relative: last 24 hours
SELECT * FROM trades WHERE ts > dateadd('d', -1, now());
```

The `IN` partial-timestamp form is both ergonomic and triggers efficient **partition pruning**.

### LIMIT With Negative Offsets

QuestDB extends `LIMIT` to support tail selection:

```sql
SELECT * FROM trades LIMIT 10;       -- first 10
SELECT * FROM trades LIMIT -10;      -- last 10 rows
SELECT * FROM trades LIMIT 20, 30;   -- rows 20..30
```

### DISTINCT, CASE, And Expressions

```sql
SELECT DISTINCT symbol FROM trades;

SELECT symbol,
       CASE WHEN price > 60000 THEN 'high' ELSE 'low' END AS band
FROM trades;
```

### Common Functions

| Category | Examples |
|----------|----------|
| Time | `now()`, `dateadd('h', 2, ts)`, `date_trunc('hour', ts)`, `datediff('m', a, b)`, `to_timezone(ts, 'Europe/Paris')` |
| Numeric | `round()`, `abs()`, `ceil()`, `floor()`, `power()`, `sqrt()` |
| String | `concat()`, `length()`, `upper()`, `lower()`, `substring()`, `replace()` |
| Type | `cast(x AS DOUBLE)`, `x::double` |
| Conditional | `coalesce()`, `nullif()`, `case` |

### Aggregations And GROUP BY

```sql
SELECT symbol,
       count() AS trades,
       avg(price) AS avg_price,
       max(amount) AS max_amt
FROM trades
WHERE ts IN '2026-05-29'
GROUP BY symbol;
```

QuestDB can often **infer GROUP BY** from the non-aggregated columns, so the `GROUP BY symbol` is optional in many queries—but writing it explicitly is clear and portable.

### Joins (Standard)

QuestDB supports `INNER`, `LEFT`, `CROSS` joins on keys, plus time-series joins (`ASOF`, `LT`, `SPLICE`) covered separately:

```sql
SELECT t.symbol, t.price, r.name
FROM trades t
JOIN ref_symbols r ON t.symbol = r.symbol;
```

### Subqueries And CTEs

```sql
WITH recent AS (
    SELECT * FROM trades WHERE ts > dateadd('d', -1, now())
)
SELECT symbol, avg(price) FROM recent GROUP BY symbol;
```

### UNION, EXCEPT, INTERSECT

```sql
SELECT symbol FROM trades_us
UNION
SELECT symbol FROM trades_eu;
```

### Casting And Type Conversion

```sql
SELECT cast(price AS LONG) AS price_int,
       amount::double      AS amt
FROM trades;
```

### UPDATE And DELETE

WAL tables support `UPDATE`:

```sql
UPDATE trades SET side = 'BUY' WHERE side = 'buy';
```

Row-level `DELETE` is limited; the time-series-idiomatic way to remove old data is **dropping partitions** or using **TTL** rather than deleting individual rows.

### Inspecting Plans

Use `EXPLAIN` to see how a query executes (scan type, partition pruning, JIT filter):

```sql
EXPLAIN SELECT count() FROM trades WHERE symbol = 'BTC-USD';
```

### Key Takeaways

- QuestDB SQL is ANSI-flavored and PGWire-compatible, with concise **time interval** filters (`ts IN '2026-05'`).
- `LIMIT` supports negative/tail and range offsets; `GROUP BY` is often inferable.
- Standard joins, CTEs, subqueries, set operations, casting, and `UPDATE` are supported.
- Prefer **partition drop / TTL** over row-level `DELETE` for data removal.
- Use `EXPLAIN` to verify pruning and JIT filtering.
