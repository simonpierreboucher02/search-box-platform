# CockroachDB
## 5. Querying & Transactions (Serializable Isolation)

CockroachDB combines full SQL querying with **strong, distributed ACID transactions**. Its default isolation level is **SERIALIZABLE** — the strongest ANSI level — meaning concurrent transactions behave as if they ran one at a time. This chapter covers querying, transactions, isolation levels, locking, and the retry pattern you must understand to build correct apps.

### Querying with Standard SQL

CockroachDB supports the SQL you'd expect: joins, aggregates, subqueries, CTEs, and window functions.

```sql
-- Joins and aggregation
SELECT c.name, COUNT(*) AS num_orders, SUM(o.quantity) AS total_items
FROM customers c
JOIN orders o ON o.customer_id = c.id
WHERE o.status = 'paid'
GROUP BY c.name
HAVING COUNT(*) > 5
ORDER BY total_items DESC
LIMIT 10;

-- Common Table Expressions
WITH recent AS (
    SELECT * FROM orders WHERE created_at > now() - INTERVAL '7 days'
)
SELECT status, count(*) FROM recent GROUP BY status;

-- Window functions
SELECT
    customer_id,
    amount,
    sum(amount) OVER (PARTITION BY customer_id ORDER BY created_at) AS running_total
FROM payments;

-- UPSERT (insert-or-replace by primary key)
UPSERT INTO inventory (sku, qty) VALUES ('A1', 100);

-- INSERT ... ON CONFLICT
INSERT INTO inventory (sku, qty) VALUES ('A1', 5)
ON CONFLICT (sku) DO UPDATE SET qty = inventory.qty + excluded.qty;
```

### Transactions

A transaction groups statements into an atomic, all-or-nothing unit:

```sql
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 'alice';
UPDATE accounts SET balance = balance + 100 WHERE id = 'bob';
COMMIT;
```

These updates may touch different ranges on different nodes, yet CockroachDB guarantees they commit **atomically and consistently** across the cluster using a distributed transaction protocol with write intents and a transaction record.

### Isolation Levels

CockroachDB supports two isolation levels:

| Level | Guarantee | Notes |
|-------|-----------|-------|
| **SERIALIZABLE** (default) | No concurrency anomalies at all | Strongest ANSI level; may require transaction retries |
| **READ COMMITTED** | Prevents dirty reads; allows some concurrency anomalies | Stronger than PostgreSQL's READ COMMITTED; no client-side retries needed |

```sql
-- Per-transaction
BEGIN TRANSACTION ISOLATION LEVEL READ COMMITTED;
-- ...
COMMIT;

-- Per-session
SET default_transaction_isolation = 'read committed';
```

**SERIALIZABLE** prevents write skew and all other anomalies but means some transactions may be **aborted with a retry error** when they conflict — the application must retry them.

**READ COMMITTED** in CockroachDB is notably **stronger than PostgreSQL's**: it prevents anomalies within a single statement and, importantly, **never requires client-side retry handling** for serialization errors. This makes it attractive for migrating apps that weren't built to handle retries, at the cost of weaker cross-statement guarantees (write skew, lost updates across statements become possible — use explicit locking to guard against them).

### Transaction Retries (Critical Pattern)

Under SERIALIZABLE, a transaction can fail with the **`40001` serialization failure** error (`restart transaction`). This is normal and expected under contention. Your application must catch it and retry the whole transaction.

```python
import psycopg
from psycopg.errors import SerializationFailure

def run_transfer(conn):
    for attempt in range(5):
        try:
            with conn.transaction():
                with conn.cursor() as cur:
                    cur.execute(
                        "UPDATE accounts SET balance = balance - 100 WHERE id = %s",
                        ("alice",))
                    cur.execute(
                        "UPDATE accounts SET balance = balance + 100 WHERE id = %s",
                        ("bob",))
            return  # success
        except SerializationFailure:
            if attempt == 4:
                raise
            # exponential backoff then retry
            continue
```

CockroachDB also offers **savepoints** with the special `cockroach_restart` savepoint, and many official drivers/ORMs include built-in retry helpers. Always design write transactions to be **idempotent and retryable**.

### Explicit Locking

To prevent two transactions from racing on the same rows, use **`SELECT ... FOR UPDATE`** (or `FOR SHARE`). This acquires locks so concurrent transactions wait rather than conflict-and-retry, which can reduce retry churn on hot rows.

```sql
BEGIN;
SELECT balance FROM accounts WHERE id = 'alice' FOR UPDATE;
-- ... compute new balance ...
UPDATE accounts SET balance = 0 WHERE id = 'alice';
COMMIT;
```

Notes:
- `SELECT FOR UPDATE` / `FOR SHARE` lock matching **existing** rows but do **not** prevent insertion of new matching rows (phantom reads), matching PostgreSQL behavior.
- Under READ COMMITTED, locking reads typically perform an extra lookup join per locked table compared to SERIALIZABLE.

### Time Travel Queries

CockroachDB can read historical data with **`AS OF SYSTEM TIME`**, which reads a consistent snapshot from the past. This is excellent for low-contention reads, reporting, and backups because it never blocks writers.

```sql
-- Read data as it was 30 seconds ago (no contention with writers)
SELECT * FROM orders AS OF SYSTEM TIME '-30s' WHERE status = 'paid';

-- Or follower reads for the freshest possible stale read served locally
SELECT * FROM orders AS OF SYSTEM TIME follower_read_timestamp();
```

**Follower reads** let any nearby replica (not just the leaseholder) serve a slightly stale read locally, dramatically reducing read latency in multi-region setups.

### Inspecting and Tuning Queries

```sql
-- Plan only
EXPLAIN SELECT * FROM orders WHERE status = 'paid';

-- Run and collect real statistics
EXPLAIN ANALYZE SELECT * FROM orders WHERE status = 'paid';
```

### Best Practices

1. **Expect and handle `40001` retries** under SERIALIZABLE — or use READ COMMITTED to avoid them.
2. **Keep transactions short** to reduce contention.
3. **Use `SELECT ... FOR UPDATE`** to serialize access to hot rows predictably.
4. **Batch related writes** into one transaction instead of many round-trips.
5. **Use `AS OF SYSTEM TIME` / follower reads** for read-heavy, latency-sensitive queries.

### Key Takeaways

- CockroachDB defaults to **SERIALIZABLE** isolation — the strongest ANSI level, with no concurrency anomalies.
- Under SERIALIZABLE, apps must **retry `40001` serialization errors**; design transactions to be idempotent.
- **READ COMMITTED** is available, is **stronger than PostgreSQL's**, and **needs no client retries** — at the cost of weaker cross-statement guarantees.
- Use **`SELECT ... FOR UPDATE`** for explicit locking on contended rows.
- **`AS OF SYSTEM TIME`** and **follower reads** provide fast, non-blocking historical/stale reads.
- Keep transactions **short and batched**, and use `EXPLAIN ANALYZE` to tune.
