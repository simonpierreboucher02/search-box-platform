# QuestDB
## 11. Indexing And Symbols

QuestDB's indexing story is centered on the **SYMBOL** type and **bitmap/posting indexes**. Used well, symbols deliver both storage savings and fast filtered lookups; misused, they cause memory and query problems.

### The SYMBOL Type

A `SYMBOL` is an **interned string**: each distinct value is stored once in a per-table dictionary, and rows store a compact integer key referencing it. This is ideal for **categorical, repeating** values: tickers, device IDs, regions, statuses, hostnames.

Benefits:

- **Storage**: a 12-byte string stored a billion times becomes a 4-byte int per row plus one dictionary entry.
- **Speed**: comparisons and grouping operate on integers.
- **Indexable**: symbols can carry a bitmap index for fast `WHERE symbol = 'X'`.

```sql
CREATE TABLE trades (
    symbol SYMBOL CAPACITY 1024 INDEX,
    price  DOUBLE,
    ts     TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL;
```

### Symbol Capacity

`CAPACITY n` pre-sizes the symbol dictionary's hash structures for the expected number of **distinct** values:

- Default capacity is small (256). If actual cardinality grows beyond it, QuestDB resizes—causing temporary ingestion slowdowns.
- For known high-cardinality symbols, set `CAPACITY` near the expected distinct count at table creation.
- From **9.1.0**, symbol capacity **auto-scales**, reducing the pain of under-sizing, but pre-sizing still avoids the rehash cost during heavy ingestion.

```sql
CREATE TABLE events (
    user_id SYMBOL CAPACITY 5000000,   -- millions of distinct users
    ts      TIMESTAMP
) TIMESTAMP(ts) PARTITION BY DAY WAL;
```

### When NOT To Use SYMBOL

Symbols are wrong for **high-cardinality, near-unique** free text (e.g., raw log messages, UUID-per-row). Each distinct value adds a dictionary entry; near-unique data bloats the dictionary and can degrade query performance. For such columns use **`VARCHAR`** instead. For unique identifiers, use **`UUID`** or **`LONG`**.

| Column nature | Recommended type |
|---------------|------------------|
| Low/medium cardinality categorical | `SYMBOL` |
| High-cardinality but bounded categorical | `SYMBOL` (large CAPACITY) |
| Near-unique free text | `VARCHAR` |
| Unique id | `UUID` / `LONG` |

### Indexes On Symbols

QuestDB builds a **bitmap index** for indexed symbols: for each distinct value it stores the row positions where it occurs, enabling fast filtered retrieval and `LATEST ON` acceleration.

```sql
-- Add or drop an index after creation
ALTER TABLE trades ALTER COLUMN symbol ADD INDEX;
ALTER TABLE trades ALTER COLUMN symbol DROP INDEX;
```

Recent QuestDB versions also introduced a **posting index** (an improved index structure that manages its own storage layout). Posting indexes do not use the legacy index-block capacity setting.

#### Index Capacity

The legacy **index block capacity** applies only to bitmap indexes. QuestDB strongly recommends relying on **defaults**—misconfiguring it can worsen performance and inflate disk usage. The older `CAPACITY` on index definitions is effectively obsolete; leave indexing tuning to the defaults unless you have a measured reason.

### Choosing To Index Or Not

Indexing a symbol speeds up **selective filters** but adds write overhead and disk usage. Heuristics:

- Index symbols you frequently filter on with high selectivity (few rows per value relative to the table).
- Do **not** index symbols you mostly aggregate/group by across the whole table—the index won't help and costs space.
- The designated timestamp already provides fast time-range access; you rarely "index" time explicitly.

### Symbol Functions

```sql
-- Inspect distinct symbol values and stats
SELECT count_distinct(symbol) FROM trades;

-- Filter efficiently with an indexed symbol
SELECT * FROM trades WHERE symbol = 'BTC-USD' AND ts IN '2026-05-29';
```

High-cardinality symbol queries can degrade if cardinality far exceeds expectations; monitor and re-evaluate capacity/typing if you see slowdowns.

### Key Takeaways

- **SYMBOL** interns repeating categorical strings: small storage, fast comparisons, optional index.
- Set **`CAPACITY`** for high-cardinality symbols; 9.1.0+ auto-scales but pre-sizing avoids rehash stalls.
- Use **`VARCHAR`** (not SYMBOL) for near-unique free text; **`UUID`/`LONG`** for unique ids.
- Add a **bitmap/posting index** to symbols you filter on selectively; rely on **default** index capacity.
- The designated timestamp handles time-range access; index symbols, not time.
