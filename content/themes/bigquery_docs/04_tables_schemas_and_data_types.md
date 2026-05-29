# Google BigQuery
## 4. Tables, Schemas & Data Types

### Table Types in BigQuery

BigQuery supports several kinds of tables, each suited to a different purpose:

| Type | Description |
|------|-------------|
| **Native (standard) table** | Data stored in BigQuery's managed Capacitor format |
| **External table** | Data stays in Cloud Storage / Drive / Bigtable; queried in place |
| **Partitioned table** | A native table divided into time/range segments for pruning |
| **Clustered table** | A native table physically sorted by columns for faster filtering |
| **View** | A saved SQL query; computed on read |
| **Materialized view** | A precomputed, auto-refreshed view stored for speed |
| **Table snapshot** | A point-in-time, read-only copy of a table |
| **Table clone** | A lightweight, writable copy sharing storage with the source |

### GoogleSQL Data Types

BigQuery's GoogleSQL provides a rich type system:

| Type | Notes / Example |
|------|-----------------|
| `INT64` (alias `INTEGER`) | 64-bit signed integer |
| `FLOAT64` (alias `FLOAT`) | Double-precision floating point |
| `NUMERIC` | Exact decimal, 38 digits / 9 fractional — use for **money** |
| `BIGNUMERIC` | Even higher precision decimal |
| `STRING` | Variable-length UTF-8 text |
| `BYTES` | Variable-length binary data |
| `BOOL` (alias `BOOLEAN`) | `TRUE` / `FALSE` |
| `DATE` | Calendar date, e.g. `2026-05-29` |
| `TIME` | Time of day, e.g. `13:45:30` |
| `DATETIME` | Date + time, **no** timezone |
| `TIMESTAMP` | Absolute point in time (UTC-based, microsecond precision) |
| `GEOGRAPHY` | Points/lines/polygons for spatial analysis |
| `JSON` | Native semi-structured JSON values |
| `INTERVAL` | A span of time (years/months/days/hours...) |
| `ARRAY<T>` | An ordered list of values of type `T` |
| `STRUCT<...>` | An ordered set of named, typed fields (a record) |

> **Tip:** Use `NUMERIC` (not `FLOAT64`) for currency to avoid floating-point rounding errors. Use `TIMESTAMP` (not `DATETIME`) when you care about absolute, timezone-aware instants.

### Defining a Schema

A schema is the list of columns with names, types, and **modes**. The three modes are:

- `NULLABLE` (default) — value may be NULL
- `REQUIRED` — value must always be present
- `REPEATED` — the column is an **array** of values

#### Schema as JSON

BigQuery schemas are commonly expressed as a JSON array, used with `bq load`/`bq mk`:

```json
[
  { "name": "order_id",   "type": "INTEGER",   "mode": "REQUIRED" },
  { "name": "customer",   "type": "STRING",    "mode": "NULLABLE" },
  { "name": "amount",     "type": "NUMERIC",   "mode": "REQUIRED" },
  { "name": "order_date", "type": "DATE",      "mode": "REQUIRED" },
  { "name": "tags",       "type": "STRING",    "mode": "REPEATED" }
]
```

Create the table from a schema file:

```bash
bq mk --table my-analytics-prod:sales.orders ./schema.json
```

#### Schema as SQL DDL

```sql
CREATE TABLE `my-analytics-prod.sales.orders` (
  order_id   INT64    NOT NULL,
  customer   STRING,
  amount     NUMERIC  NOT NULL,
  order_date DATE     NOT NULL,
  tags       ARRAY<STRING>
);
```

### Nested and Repeated Fields: The BigQuery Way

Unlike traditional relational warehouses where you'd normalize into many tables and join, BigQuery encourages **denormalization** using **STRUCT** (nested) and **ARRAY** (repeated) fields. Because storage is columnar, unused nested fields cost nothing to scan, and embedding related data avoids expensive joins.

- **Nested data** → `STRUCT` (a container of ordered named fields)
- **Repeated data** → `ARRAY` (an ordered list)
- A `REPEATED RECORD`/`REPEATED STRUCT` is an **array of structs** — the workhorse pattern

> An array **cannot directly contain another array**; wrap the inner array in a struct. Schemas allow up to **15 levels** of nested records, though 3–4 levels is typical in practice.

#### Example: orders with nested line items

```sql
CREATE TABLE `my-analytics-prod.sales.orders_nested` (
  order_id   INT64,
  customer   STRUCT<
    id    INT64,
    name  STRING,
    email STRING
  >,
  line_items ARRAY<STRUCT<
    sku      STRING,
    quantity INT64,
    price    NUMERIC
  >>
);
```

Insert a row with nested/repeated data:

```sql
INSERT INTO `my-analytics-prod.sales.orders_nested`
VALUES (
  1001,
  STRUCT(42, 'Ada Lovelace', 'ada@example.com'),
  [STRUCT('SKU-1', 2, 9.99), STRUCT('SKU-2', 1, 19.95)]
);
```

#### Querying nested/repeated data with UNNEST

`UNNEST` flattens an array into rows. A row whose array has 2 items produces 2 output rows:

```sql
SELECT
  o.order_id,
  o.customer.name,
  item.sku,
  item.quantity * item.price AS line_total
FROM `my-analytics-prod.sales.orders_nested` AS o,
     UNNEST(o.line_items) AS item;
```

Note that `o.customer.name` accesses a nested struct field directly with dot notation — no join needed.

### Schema Modification

BigQuery allows certain schema changes without recreating the table:

```sql
-- Add a new nullable column
ALTER TABLE `my-analytics-prod.sales.orders`
ADD COLUMN region STRING;

-- Relax a REQUIRED column to NULLABLE
ALTER TABLE `my-analytics-prod.sales.orders`
ALTER COLUMN customer DROP NOT NULL;

-- Drop a column
ALTER TABLE `my-analytics-prod.sales.orders`
DROP COLUMN region;
```

Allowed without rewrite: adding columns, relaxing `REQUIRED`→`NULLABLE`. Disallowed in place: changing a column's data type or renaming (use a `SELECT ... AS` rewrite or `ALTER TABLE ... RENAME COLUMN` where supported).

### Default Values and Constraints

```sql
CREATE TABLE `my-analytics-prod.sales.events` (
  event_id   STRING DEFAULT GENERATE_UUID(),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP(),
  status     STRING DEFAULT 'new'
);
```

BigQuery supports `PRIMARY KEY` and `FOREIGN KEY` constraints, but they are **not enforced** — they are informational and used by the optimizer (`NOT ENFORCED` is required syntax).

### Key Takeaways

- BigQuery offers many table types: **native, external, partitioned, clustered, views, materialized views, snapshots, and clones**.
- Use **`NUMERIC` for money** and **`TIMESTAMP` for absolute time**; prefer precise types over `FLOAT64`.
- Column **modes** are `NULLABLE`, `REQUIRED`, and `REPEATED` (arrays).
- **Denormalize** with **STRUCT** and **ARRAY** instead of joining — columnar storage makes unused nested fields free to skip.
- Use **`UNNEST`** to flatten arrays into rows and **dot notation** to read struct fields.
- Schema changes like adding columns and relaxing constraints are allowed in place; type changes are not.
