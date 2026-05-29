# Amazon Redshift
## 4. Schema Design, Distribution Styles, and Sort Keys

### Designing Schemas for Analytics

Redshift performs best on **denormalized** analytic models. The two dominant
patterns are:

- **Star schema** — a central **fact table** (events, sales, clicks)
  surrounded by **dimension tables** (customer, product, date).
- **Snowflake schema** — dimensions further normalized into sub-dimensions.

Favor wider, denormalized tables over deeply normalized ones; joins across
slices cost network and CPU. Choose the **narrowest correct data types**
(e.g. `SMALLINT` over `BIGINT`, bounded `VARCHAR` lengths) because oversized
columns waste memory in scans, sorts, and join hashes.

```sql
CREATE TABLE fact_sales (
    sale_id     BIGINT,
    date_key    INTEGER     NOT NULL,
    product_id  INTEGER     NOT NULL,
    customer_id BIGINT      NOT NULL,
    quantity    SMALLINT,
    amount      DECIMAL(12,2)
);
```

### Distribution Styles

The **distribution style** controls how rows are spread across **slices**.
Good distribution **colocates** rows that are joined together so the optimizer
can avoid redistributing or broadcasting data across the network.

| Style   | Behavior                                            | Use when                                      |
|---------|-----------------------------------------------------|-----------------------------------------------|
| `AUTO`  | Redshift picks/changes style as table grows         | Default; let ATO manage it                    |
| `KEY`   | Rows hashed on a chosen `DISTKEY` column            | Large fact↔dimension joins on a common column |
| `ALL`   | Full copy of table on every node                    | Small, slowly changing dimensions             |
| `EVEN`  | Round-robin across slices                            | No clear join/group key; load balancing       |

**AUTO behavior:** Redshift starts a small table as `ALL`, may switch to `KEY`
(using the primary key) as it grows, and falls back to `EVEN` if no column is a
good key. This is driven by **Automatic Table Optimization (ATO)**.

```sql
-- KEY distribution: colocate fact and dimension on the join column
CREATE TABLE fact_sales (...)
DISTSTYLE KEY DISTKEY (customer_id);

CREATE TABLE dim_customer (...)
DISTSTYLE KEY DISTKEY (customer_id);

-- ALL distribution for a small dimension
CREATE TABLE dim_date (...)
DISTSTYLE ALL;
```

#### Choosing a DISTKEY

- Pick a **high-cardinality** column used in the **largest/most frequent
  joins** so rows are colocated and evenly spread.
- Avoid columns that cause **data skew** (a few values owning most rows); skew
  overloads some slices and idles others.
- The same column is often a good **DISTKEY and SORTKEY** for a frequently
  joined table — this can enable a fast **sort-merge join** instead of a hash
  join.

```sql
-- Detect distribution skew (lower is better; aim < ~4)
SELECT "table", skew_rows, skew_sortkey1, diststyle
FROM svv_table_info
ORDER BY skew_rows DESC;
```

### Sort Keys and Zone Maps

A **sort key** physically orders rows within blocks. Redshift keeps **zone
maps** (min/max values per 1 MB block) and uses them to **skip blocks** that
cannot match a query's range predicate — dramatically reducing I/O.

| Sort key type    | Definition                                  | Best for                                  |
|------------------|---------------------------------------------|-------------------------------------------|
| `SORTKEY AUTO`   | Redshift chooses/maintains the sort order   | Default; recommended starting point       |
| Compound (default)| Sorted by columns in listed order          | Filters/joins that lead with first column |
| Interleaved      | Equal weight to each sort column            | Varied filters on multiple columns        |

```sql
-- Recommended default
CREATE TABLE events (...) SORTKEY AUTO;

-- Compound sort key: leading column is most selective filter
CREATE TABLE events (...)
COMPOUND SORTKEY (event_date, event_type);

-- Interleaved sort key (use sparingly; costlier VACUUM)
CREATE TABLE web_logs (...)
INTERLEAVED SORTKEY (country, device, url);
```

**Guidance:**

- If you filter on **recent time ranges**, make the **timestamp/date the
  leading sort column** so block skipping is effective.
- Use a **compound** key when queries consistently filter the **leading**
  columns. Interleaved keys help when filter columns vary, but they make
  `VACUUM REINDEX` and writes more expensive.
- Prefer `SORTKEY AUTO` unless you have measured a specific pattern.

```sql
-- Range query benefits from a leading date sort key (zone-map skipping)
SELECT product_id, SUM(amount)
FROM fact_sales
WHERE date_key BETWEEN 20260101 AND 20260131
GROUP BY product_id;
```

### Column Compression (Encodings)

Each column can use a **compression encoding** to shrink storage and I/O.
`COPY` can auto-apply optimal encodings on first load. **AZ64** is a strong
default for numeric/date/timestamp types; **ZSTD** suits long/variable text.

```sql
CREATE TABLE fact_sales (
    sale_id    BIGINT      ENCODE az64,
    event_type VARCHAR(64) ENCODE zstd,
    amount     DECIMAL(12,2) ENCODE az64
);

-- Get encoding recommendations for an existing table
ANALYZE COMPRESSION fact_sales;
```

> Do **not** compress the leading column of a compound sort key (use
> `ENCODE RAW`) so zone-map range scans stay efficient.

### Constraints in Redshift

Redshift supports `PRIMARY KEY`, `UNIQUE`, and `FOREIGN KEY` declarations, but
they are **informational only** — they are **not enforced**. The optimizer can
still use them to produce better plans, so declare accurate keys.

```sql
CREATE TABLE dim_customer (
    customer_id BIGINT PRIMARY KEY,   -- not enforced, but aids planning
    name        VARCHAR(120)
);
```

### Automatic Table Optimization (ATO)

**ATO** monitors query patterns and can automatically apply **distribution
keys, sort keys, and encodings** to tables created with `AUTO`. Keep tables on
`AUTO` to benefit; check what ATO has applied:

```sql
SELECT * FROM svv_alter_table_recommendations;
SELECT * FROM svl_auto_worker_action;   -- actions ATO performed
```

### A Worked Star-Schema Example

```sql
-- Large fact table: KEY-distributed and date-sorted
CREATE TABLE fact_orders (
    order_id    BIGINT,
    date_key    INTEGER NOT NULL ENCODE raw,
    customer_id BIGINT  NOT NULL ENCODE az64,
    amount      DECIMAL(12,2)    ENCODE az64
)
DISTSTYLE KEY DISTKEY (customer_id)
COMPOUND SORTKEY (date_key);

-- Small dimensions: replicated to every node
CREATE TABLE dim_customer (customer_id BIGINT PRIMARY KEY, segment VARCHAR(40))
DISTSTYLE ALL;

CREATE TABLE dim_date (date_key INTEGER PRIMARY KEY, d DATE, month SMALLINT)
DISTSTYLE ALL;
```

### Key Takeaways

- Model analytics as **star/snowflake** schemas, denormalized, with the
  **narrowest correct data types**.
- **Distribution style** (`KEY`, `ALL`, `EVEN`, `AUTO`) controls slice
  placement; colocate join keys to avoid redistribution and watch for **skew**.
- **Sort keys** drive **zone-map block skipping**; lead with the column you
  filter on most (often a timestamp). Prefer `SORTKEY AUTO`.
- Use **column encodings** (AZ64/ZSTD) for compression; leave leading
  sort-key columns `RAW`.
- Start tables with **`AUTO`** and let **Automatic Table Optimization** tune
  distribution, sort, and encoding from real query patterns.
