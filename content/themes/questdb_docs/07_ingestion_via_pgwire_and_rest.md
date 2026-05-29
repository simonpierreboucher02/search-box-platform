# QuestDB
## 7. Ingestion Via PGWire And REST

Besides ILP, QuestDB accepts data through the **PostgreSQL wire protocol (PGWire)** and the **HTTP REST API**. These paths suit lower-volume inserts, transactional control, and CSV bulk imports.

### PGWire INSERT

QuestDB implements the PostgreSQL wire protocol on **port 8812**, so any Postgres client works:

```bash
psql -h localhost -p 8812 -U admin -d qdb
```

```sql
INSERT INTO trades (symbol, side, price, amount, ts)
VALUES ('BTC-USD', 'buy', 64250.5, 0.12, now());
```

Multi-row and parameterized inserts:

```sql
INSERT INTO trades VALUES
  ('ETH-USD','buy', 3200.0, 1.5, '2026-05-29T10:00:00.000000Z'),
  ('ETH-USD','sell',3201.0, 0.8, '2026-05-29T10:00:01.000000Z');
```

```python
import psycopg2
conn = psycopg2.connect(
    host="localhost", port=8812, user="admin",
    password="quest", dbname="qdb")
cur = conn.cursor()
cur.execute(
    "INSERT INTO trades (symbol, price, amount, ts) VALUES (%s,%s,%s,%s)",
    ("BTC-USD", 64250.5, 0.12, "2026-05-29T10:00:00.000000Z"))
conn.commit()
```

**Important**: PGWire `INSERT` is for **low-to-moderate volume**. For high-throughput ingestion, use ILP via the official clients—PGWire inserts have protocol overhead and won't match ILP throughput.

### INSERT ... SELECT

You can move/transform data between tables transactionally:

```sql
INSERT INTO trades_archive
SELECT * FROM trades WHERE ts < dateadd('M', -3, now());
```

### REST API: /exec

The `/exec` endpoint runs SQL (DDL, DML, queries) and returns JSON:

```bash
# Run a DDL statement
curl -G "http://localhost:9000/exec" \
  --data-urlencode "query=CREATE TABLE t (a INT, ts TIMESTAMP) TIMESTAMP(ts) PARTITION BY DAY WAL"

# Run an INSERT
curl -G "http://localhost:9000/exec" \
  --data-urlencode "query=INSERT INTO t VALUES(1, now())"

# Query and get JSON
curl -G "http://localhost:9000/exec" \
  --data-urlencode "query=SELECT count() FROM t"
```

### REST API: /exp (CSV export)

`/exp` returns query results as **CSV**, ideal for spreadsheets and downstream tools:

```bash
curl -G "http://localhost:9000/exp" \
  --data-urlencode "query=SELECT * FROM trades WHERE ts IN '2026-05-29'" \
  -o trades.csv
```

### REST API: /imp (CSV bulk import)

The `/imp` endpoint streams tabular text (CSV, TSV, pipe-delimited) directly into a table, auto-detecting schema:

```bash
curl -F data=@trades.csv \
  "http://localhost:9000/imp?name=trades&partitionBy=DAY&timestamp=ts"
```

Useful query parameters:

| Param | Meaning |
|-------|---------|
| `name` | Target table name |
| `partitionBy` | `DAY`, `HOUR`, `MONTH`, etc. |
| `timestamp` | Designated timestamp column |
| `overwrite` | `true` to replace existing table |
| `forceHeader` | Treat first row as header |

You can also supply an explicit **schema** as JSON to override auto-detection of column types and timestamp format.

### CSV Import Best Practices

- For repeated small imports into the same table, ensure batches cover **distinct, non-overlapping time periods** (separate days/weeks). Overlapping periods trigger O3 merges and slow the import.
- Pre-create the table with correct types and partitioning when auto-detection is unreliable.
- For very large files, the import wizard in the **Web Console** (`http://localhost:9000`) streams uploads with progress and schema editing.

### Querying With PGWire

PGWire is the **recommended query path** (not just ingestion). Standard Postgres drivers, BI tools, and ORMs connect directly:

```sql
SELECT symbol, avg(price) FROM trades
WHERE ts IN '2026-05-29' SAMPLE BY 1h;
```

### Choosing The Right Path

| Need | Use |
|------|-----|
| High-throughput streaming ingest | ILP (clients) |
| Occasional / transactional inserts | PGWire `INSERT` |
| Bulk file load | REST `/imp` or Web Console |
| Programmatic queries | PGWire (preferred) or REST `/exec` |
| CSV export | REST `/exp` |

### Key Takeaways

- **PGWire (8812)** handles low-volume inserts and is the preferred **query** path via standard Postgres clients.
- **REST `/exec`** runs any SQL and returns JSON; **`/exp`** exports CSV; **`/imp`** bulk-loads CSV with schema auto-detection.
- For CSV imports, keep batches in **non-overlapping time ranges** to avoid O3 slowdowns.
- For high-throughput ingestion always prefer **ILP**, not PGWire inserts.
