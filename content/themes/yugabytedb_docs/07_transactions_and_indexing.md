# YugabyteDB
## 7. Transactions & Indexing

YugabyteDB provides full **distributed ACID transactions** spanning multiple rows, tablets, and nodes, and **strongly consistent global secondary indexes**. This chapter covers isolation levels, the distributed transaction protocol, indexing patterns, and the colocation optimization.

### Distributed ACID Transactions

A transaction may modify rows in **multiple shards on multiple nodes** and still be atomic, consistent, isolated, and durable. YugabyteDB implements this with a 2-phase protocol coordinated through DocDB:

1. **Provisional (intent) records** are written to the tablets involved, tagged with the transaction id.
2. A **transaction status tablet** tracks the transaction's state (pending → committed/aborted).
3. On **commit**, the status flips atomically and intents are asynchronously applied as regular records.
4. **HybridTime** assigns a commit timestamp providing a globally consistent order.

This single mechanism powers multi-row writes **and** strongly consistent secondary indexes (an index update is part of the same transaction as the base-row write).

### Isolation Levels (YSQL)

YSQL supports three isolation levels:

| Level             | Detects                            | Notes                                       |
|-------------------|------------------------------------|---------------------------------------------|
| **Serializable**  | read-write **and** write-write conflicts | Strictest; emulates serial execution; writes provisional records for reads too |
| **Snapshot** (Repeatable Read) | write-write conflicts | Sees only data committed before the txn began |
| **Read Committed**| per-statement snapshot             | Each statement sees the latest committed data; retries internally |

```sql
-- Serializable: safest for correctness-critical logic
BEGIN ISOLATION LEVEL SERIALIZABLE;
  SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;
  UPDATE accounts SET balance = balance - 100 WHERE id = 1;
  UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;
```

```sql
-- Snapshot (PostgreSQL "REPEATABLE READ" maps to Snapshot isolation)
BEGIN ISOLATION LEVEL REPEATABLE READ;
  ...
COMMIT;
```

```sql
-- Read Committed (enable cluster flag yb_enable_read_committed_isolation)
BEGIN ISOLATION LEVEL READ COMMITTED;
  ...
COMMIT;
```

### Isolation Levels (YCQL)

YCQL supports **Snapshot** isolation via `BEGIN TRANSACTION ... END TRANSACTION`, plus single-row **lightweight transactions** (`IF`) for compare-and-set.

```sql
BEGIN TRANSACTION
  UPDATE bank.accounts SET balance = balance - 50 WHERE id = 1;
  UPDATE bank.accounts SET balance = balance + 50 WHERE id = 2;
END TRANSACTION;
```

### Handling Conflicts & Retries

Under Serializable/Snapshot, concurrent conflicting transactions may abort with a serialization error (SQLSTATE `40001`). Applications should **retry** such transactions. YugabyteDB also performs internal retries for many cases (especially Read Committed). Use **explicit locking** (`SELECT ... FOR UPDATE` / `FOR SHARE`) to control contention.

```sql
-- Pessimistic row lock to serialize hot-row updates
SELECT * FROM inventory WHERE sku = 'A1' FOR UPDATE;
```

### Indexing

Secondary indexes in YugabyteDB are **global** (distributed across the cluster, sharded independently of the base table) and **strongly consistent** (maintained transactionally).

#### Basic & Covering Indexes

```sql
CREATE INDEX idx_orders_customer
  ON orders (customer_id HASH);

-- Covering index: satisfy the query entirely from the index (no base-table lookup)
CREATE INDEX idx_orders_status
  ON orders (status HASH) INCLUDE (total, created_at);
```

When all selected and filtered columns are in the index (key + `INCLUDE`), the query is **index-only**, avoiding a second read of the base tablet.

#### Range, Partial & Expression Indexes (YSQL)

```sql
-- Range index for ordered lookups
CREATE INDEX idx_orders_created ON orders (created_at ASC);

-- Partial index: smaller, faster for a hot subset
CREATE INDEX idx_pending ON orders (created_at) WHERE status = 'pending';

-- Expression index
CREATE INDEX idx_lower_email ON users (lower(email));
```

#### Unique Indexes

```sql
CREATE UNIQUE INDEX uq_users_email ON users (email HASH);
```

#### JSONB & Vector Indexing (YSQL)

```sql
-- Index a JSONB field
CREATE INDEX idx_payload_ok ON events ((payload->>'ok'));

-- Vector index for similarity search (pgvector / HNSW)
CREATE INDEX idx_embedding ON docs
  USING ybhnsw (embedding vector_cosine_ops);
```

### Verifying Index Usage

Use `EXPLAIN (ANALYZE, DIST)` to confirm the planner uses an index and to inspect distributed read/write requests.

```sql
EXPLAIN (ANALYZE, DIST, VERBOSE)
SELECT total FROM orders WHERE customer_id = 42;
```

Look for `Index Scan` / `Index Only Scan` rather than `Seq Scan`, and minimal `Storage Read Requests`.

### Colocation Optimization

For databases with **many small tables** (microservices, multi-tenant reference data), one tablet per table wastes resources. **Colocation** stores multiple small tables together on a single tablet, eliminating cross-node hops for joins among them.

```sql
-- Create a colocated database; tables go on a shared tablet by default
CREATE DATABASE app WITH COLOCATION = true;
\c app

CREATE TABLE country (code TEXT PRIMARY KEY, name TEXT);   -- colocated
CREATE TABLE currency (code TEXT PRIMARY KEY, symbol TEXT);-- colocated

-- Opt a large, hot table OUT of colocation so it shards normally
CREATE TABLE events (id BIGINT PRIMARY KEY, payload JSONB)
  WITH (colocation = false) SPLIT INTO 24 TABLETS;
```

Colocation dramatically reduces latency for small-table joins and lowers tablet overhead, at the cost of those tables sharing one tablet's capacity.

### Best Practices

- Choose the **primary key** for your main access pattern; rows are stored in the primary-key LSM tree.
- Add **covering indexes** for read-heavy secondary access paths.
- Prefer **partial indexes** for skewed predicates to keep indexes small.
- Use **Serializable** for correctness-critical money/inventory logic; **Read Committed** for simpler app retry semantics.
- **Colocate** many small tables; **shard/pre-split** large hot tables.
- Always **retry** `40001` serialization failures in application code.

### Key Takeaways

- YugabyteDB offers **distributed ACID transactions** via provisional intents + a transaction status tablet + HybridTime commit timestamps.
- **YSQL** supports **Serializable, Snapshot (Repeatable Read), and Read Committed**; **YCQL** supports **Snapshot** transactions and `IF`-based **LWT**.
- Secondary indexes are **global and strongly consistent**; use `INCLUDE` covering indexes, plus partial, expression, JSONB, and **vector (HNSW)** indexes.
- Verify plans with `EXPLAIN (ANALYZE, DIST)` and aim for **Index (Only) Scan** with few storage requests.
- Use **colocation** for many small tables and retry **serialization conflicts (40001)** in the application.
