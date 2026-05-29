# Couchbase
## 5. SQL++ (N1QL) Query Language

**SQL++** (formerly **N1QL**, pronounced "nickel") is Couchbase's query language: ANSI-style SQL extended to operate on nested, schemaless JSON. It supports `SELECT`/`INSERT`/`UPDATE`/`DELETE`/`MERGE`, joins across documents, aggregation, **ACID multi-document transactions**, and **JavaScript user-defined functions**. This chapter is a practical tour.

### Keyspaces and Paths

A fully qualified **keyspace** is `bucket.scope.collection`. Backtick names containing hyphens.

```sql
SELECT name FROM `travel-sample`.inventory.airline LIMIT 3;
```

You can also set a query context so you only write the collection name.

### SELECT Basics

```sql
SELECT a.name, a.country, a.iata
FROM `travel-sample`.inventory.airline AS a
WHERE a.country = "France"
ORDER BY a.name
LIMIT 10
OFFSET 0;
```

Return the whole document or build new shapes:

```sql
-- Whole document
SELECT a.* FROM `travel-sample`.inventory.airline AS a LIMIT 1;

-- Projected/computed fields
SELECT a.name, UPPER(a.country) AS country_uc, META(a).id AS doc_key
FROM `travel-sample`.inventory.airline AS a
LIMIT 5;
```

`META()` exposes document metadata such as `id`, `cas`, and `expiration`.

### Working with Nested JSON: Arrays and Objects

SQL++ shines on nested data. Use **`UNNEST`** to flatten arrays into rows:

```sql
SELECT r.airline, s.day, s.flight
FROM `travel-sample`.inventory.route AS r
UNNEST r.schedule AS s
WHERE r.sourceairport = "LAX"
LIMIT 5;
```

**Array functions and comprehensions:**

```sql
-- Filter/transform arrays inline
SELECT r.airline,
       ARRAY s.flight FOR s IN r.schedule WHEN s.day = 1 END AS monday_flights
FROM `travel-sample`.inventory.route AS r
LIMIT 3;

-- Predicate over array elements
SELECT r.airline
FROM `travel-sample`.inventory.route AS r
WHERE ANY s IN r.schedule SATISFIES s.utc > "20:00:00" END
LIMIT 5;
```

### Joins

Couchbase supports **ANSI joins** across collections, keyed on any field:

```sql
SELECT r.airline, a.name AS airline_name, r.sourceairport, r.destinationairport
FROM `travel-sample`.inventory.route AS r
JOIN `travel-sample`.inventory.airline AS a
  ON r.airlineid = META(a).id
LIMIT 10;
```

**Index (lookup) joins** and **nest** are also available. `LEFT OUTER JOIN`, `RIGHT`, and `INNER` all work.

### Aggregation & Grouping

```sql
SELECT a.country, COUNT(*) AS airports, AVG(a.geo.alt) AS avg_alt
FROM `travel-sample`.inventory.airport AS a
GROUP BY a.country
HAVING COUNT(*) > 50
ORDER BY airports DESC;
```

Aggregate functions: `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, `ARRAY_AGG`, plus `COUNT(DISTINCT ...)`.

### Mutations: INSERT / UPSERT / UPDATE / DELETE

```sql
-- INSERT requires explicit keys via VALUES (key, value)
INSERT INTO `app_data`.tenant_acme.orders (KEY, VALUE)
VALUES ("order_1001", { "type": "order", "total": 25.0, "status": "new" });

-- UPSERT (insert or replace)
UPSERT INTO `app_data`.tenant_acme.orders (KEY, VALUE)
VALUES ("order_1001", { "type": "order", "total": 30.0, "status": "paid" });

-- UPDATE with SET / UNSET
UPDATE `app_data`.tenant_acme.orders
SET status = "shipped", shippedAt = NOW_STR()
WHERE type = "order" AND status = "paid";

-- DELETE
DELETE FROM `app_data`.tenant_acme.orders
WHERE status = "cancelled";
```

`USE KEYS` targets documents directly by key—fast and index-free:

```sql
SELECT * FROM `app_data`.tenant_acme.orders USE KEYS "order_1001";
```

### Subqueries, MERGE, and WITH

```sql
-- Common Table Expression
WITH big_countries AS (
  SELECT country FROM `travel-sample`.inventory.airport
  GROUP BY country HAVING COUNT(*) > 100
)
SELECT a.name FROM `travel-sample`.inventory.airport AS a
WHERE a.country IN (SELECT RAW country FROM big_countries);
```

`SELECT RAW` returns a flat array of values instead of objects—handy for `IN` lists.

### ACID Multi-Document Transactions

SQL++ supports transactions that span multiple documents and collections:

```sql
BEGIN TRANSACTION;

  UPDATE `app_data`.tenant_acme.accounts SET balance = balance - 100 WHERE META().id = "acct_A";
  UPDATE `app_data`.tenant_acme.accounts SET balance = balance + 100 WHERE META().id = "acct_B";

COMMIT TRANSACTION;
-- or ROLLBACK TRANSACTION;
```

SDKs offer transactional APIs as well:

```python
def txn_logic(ctx):
    a = ctx.get(collection, "acct_A")
    ctx.replace(a, {**a.content_as[dict], "balance": a.content_as[dict]["balance"] - 100})
    b = ctx.get(collection, "acct_B")
    ctx.replace(b, {**b.content_as[dict], "balance": b.content_as[dict]["balance"] + 100})

cluster.transactions.run(txn_logic)
```

### Running Queries from an SDK

```python
result = cluster.query(
    "SELECT a.name FROM `travel-sample`.inventory.airline AS a WHERE a.country = $country LIMIT $lim",
    country="France", lim=5
)
for row in result.rows():
    print(row["name"])
```

Always use **named or positional parameters** ( `$country`, `$1` ) to prevent injection and enable plan caching.

### User-Defined Functions (UDFs)

Couchbase supports **SQL++ UDFs** and **JavaScript UDFs**:

```sql
CREATE FUNCTION full_name(first, last) {
  (first || " " || last)
};

SELECT full_name("Ada", "Lovelace") AS name;
```

### Key Takeaways

- **SQL++** is ANSI-style SQL for JSON: `SELECT/INSERT/UPSERT/UPDATE/DELETE/MERGE`, joins, aggregation, and CTEs.
- Use **`UNNEST`**, array comprehensions, and `ANY ... SATISFIES` to query nested arrays/objects natively.
- **`USE KEYS`** fetches documents directly by key without an index; `META()` exposes id/cas/expiry.
- SQL++ supports **ACID multi-document transactions** (`BEGIN/COMMIT/ROLLBACK`) and **SQL++/JavaScript UDFs**.
- Always pass **query parameters** (`$name`/`$1`) for safety and plan reuse.
- `SELECT RAW` returns flat value arrays—ideal for subquery `IN` lists.
