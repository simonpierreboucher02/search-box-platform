# TiDB
## 5. SQL and Transactions

TiDB provides full **distributed ACID transactions** while speaking standard MySQL SQL. Understanding its transaction models, isolation levels, and quirks is essential for writing correct, performant applications at scale.

### Transaction Basics

Transactions use familiar MySQL syntax:

```sql
BEGIN;                       -- or START TRANSACTION
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;                      -- or ROLLBACK
```

By default, sessions run in **autocommit** mode (`autocommit = 1`); each standalone statement is its own transaction. Multi-statement transactions begin with `BEGIN`/`START TRANSACTION`.

Under the hood, every TiDB transaction is implemented as a **two-phase commit (2PC)** over TiKV Regions, using globally ordered timestamps (TSO) from **PD** and **MVCC**. The TiDB server that received the transaction acts as the 2PC coordinator.

### Two Transaction Models

TiDB supports two concurrency-control models. **Pessimistic** is the default since v3.0.8 (matching MySQL behavior).

**Pessimistic transactions** acquire locks as statements execute (like MySQL/InnoDB). This reduces commit-time conflicts and gives more MySQL-like semantics:

```sql
SET tidb_txn_mode = 'pessimistic';   -- session-level (default cluster-wide)
BEGIN PESSIMISTIC;
SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;  -- takes a lock now
UPDATE accounts SET balance = balance - 50 WHERE id = 1;
COMMIT;
```

A pessimistic transaction adds an **Acquire Pessimistic Lock** phase before the standard 2PC.

**Optimistic transactions** buffer all changes locally and only check for conflicts at **commit** time. They are faster under low contention but may fail with **write-write conflict** errors under heavy contention, requiring retries:

```sql
SET tidb_txn_mode = 'optimistic';
BEGIN OPTIMISTIC;
UPDATE accounts SET balance = balance - 50 WHERE id = 1;
COMMIT;     -- conflict detection happens HERE; may error if another txn won
```

| Aspect | Pessimistic (default) | Optimistic |
|--------|-----------------------|------------|
| Lock timing | During execution | At commit |
| Conflict failure | At statement (lock wait) | At commit (rollback) |
| Best for | High contention, MySQL parity | Low contention, high throughput |
| Retry burden | Lower | App must handle commit retries |

### Isolation Levels

TiDB's default isolation is **REPEATABLE READ**, implemented as **snapshot isolation (SI)**. All reads in a transaction see a consistent snapshot taken at the transaction's start timestamp.

```sql
SELECT @@tx_isolation;        -- 'REPEATABLE-READ'
SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED;
```

Important nuances vs. MySQL:

- TiDB's `REPEATABLE READ` does **not** use gap locks, so it does not prevent **phantoms** the same way InnoDB does; it provides snapshot isolation instead.
- In **optimistic** mode, an update that conflicts with a concurrent committed change is rolled back and (optionally) retried, whereas MySQL and TiDB **pessimistic** mode would block then succeed.
- TiDB also supports **READ COMMITTED**, useful for some migration workloads that depend on RC semantics.

### Handling Conflicts and Retries

In optimistic mode, applications should catch and retry on conflict (`ERROR 9007: Write conflict`). TiDB can auto-retry some statements, but auto-retry can break correctness for read-modify-write patterns, so it is **off by default** for explicit transactions. Prefer pessimistic mode or application-level retry loops:

```sql
SET tidb_disable_txn_auto_retry = ON;   -- default; do retries in the app
```

### Transaction Size Limits

A single transaction has a size cap (`txn-total-size-limit`, default ~100 MiB, configurable up to ~10 GiB). For very large writes, batch the work:

```sql
-- Delete in chunks rather than one giant transaction
DELETE FROM events WHERE created_at < '2025-01-01' LIMIT 10000;
-- repeat until 0 rows affected
```

TiDB also supports **non-transactional DML** to split a big statement into batches automatically:

```sql
BATCH ON id LIMIT 1000 DELETE FROM events WHERE created_at < '2025-01-01';
```

### Common SQL Features

TiDB supports modern analytical SQL:

```sql
-- Window functions
SELECT id, amount,
       SUM(amount) OVER (PARTITION BY customer_id ORDER BY ts) AS running_total
FROM orders;

-- Common Table Expressions (recursive supported)
WITH RECURSIVE nums(n) AS (
  SELECT 1 UNION ALL SELECT n + 1 FROM nums WHERE n < 5
)
SELECT * FROM nums;

-- Upsert
INSERT INTO inventory (sku, qty) VALUES ('A1', 10)
ON DUPLICATE KEY UPDATE qty = qty + VALUES(qty);
```

### Stale Reads for Lower Latency

TiDB can read a slightly old snapshot to reduce latency and offload the leader (reads can be served by followers):

```sql
-- Read data as of 5 seconds ago
SELECT * FROM orders AS OF TIMESTAMP NOW() - INTERVAL 5 SECOND WHERE id = 1;

-- Session-level stale read tolerance
SET @@tidb_read_staleness = -5;   -- up to 5s stale
```

Stale reads trade absolute freshness for performance and are ideal for dashboards and reporting that tolerate small lag.

### Inspecting Locks and Transactions

```sql
SELECT * FROM information_schema.tidb_trx;          -- active transactions
SELECT * FROM information_schema.data_lock_waits;   -- lock wait chains
SELECT * FROM information_schema.deadlocks;         -- recent deadlocks
```

### Key Takeaways

- TiDB provides **distributed ACID** transactions via **2PC + MVCC + PD timestamps**.
- **Pessimistic mode is the default** (MySQL-like, locks during execution); **optimistic mode** defers conflict checks to commit and needs app-level retries.
- Default isolation is **REPEATABLE READ as snapshot isolation**; it differs from InnoDB on gap locks/phantoms. **READ COMMITTED** is also available.
- Respect the **transaction size limit**; batch large DML or use **`BATCH ON ... LIMIT`** non-transactional DML.
- Use **stale reads** (`AS OF TIMESTAMP`) to cut latency for freshness-tolerant queries.
- Inspect concurrency via `information_schema.tidb_trx`, `data_lock_waits`, and `deadlocks`.
