# PostgreSQL
## Locking and Concurrency Control

While Multi-Version Concurrency Control (MVCC) minimizes lock contention by preventing readers and writers from blocking each other, PostgreSQL still requires locks to manage concurrent schema changes, coordinate row-level updates, and handle application-specific concurrency requirements [1] [2].

### Table-Level Lock Modes

PostgreSQL supports eight distinct table-level lock modes [1]. These are acquired automatically by SQL commands, or can be requested explicitly via the `LOCK TABLE` statement [1].

| Lock Mode | Acquired By | Conflicting Lock Modes |
| :--- | :--- | :--- |
| **`AccessShareLock`** | `SELECT` [1] | `AccessExclusiveLock` [1] |
| **`RowShareLock`** | `SELECT FOR UPDATE / SHARE` [1] | `ExclusiveLock`, `AccessExclusiveLock` [1] |
| **`RowExclusiveLock`** | `INSERT`, `UPDATE`, `DELETE`, `MERGE` [1] | `ShareLock`, `ShareRowExclusiveLock`, `ExclusiveLock`, `AccessExclusiveLock` [1] |
| **`ShareUpdateExclusiveLock`** | `VACUUM` (without `FULL`), `ANALYZE`, `CREATE INDEX CONCURRENTLY` [1] | `ShareUpdateExclusiveLock`, `ShareLock`, `ShareRowExclusiveLock`, `ExclusiveLock`, `AccessExclusiveLock` [1] |
| **`ShareLock`** | `CREATE INDEX` (without `CONCURRENTLY`) [1] | `RowExclusiveLock`, `ShareUpdateExclusiveLock`, `ShareRowExclusiveLock`, `ExclusiveLock`, `AccessExclusiveLock` [1] |
| **`ShareRowExclusiveLock`** | `CREATE TRIGGER`, some `ALTER TABLE` variants [1] | `RowExclusiveLock`, `ShareUpdateExclusiveLock`, `ShareLock`, `ShareRowExclusiveLock`, `ExclusiveLock`, `AccessExclusiveLock` [1] |
| **`ExclusiveLock`** | `REFRESH MATERIALIZED VIEW CONCURRENTLY` [1] | `RowShareLock`, `RowExclusiveLock`, `ShareUpdateExclusiveLock`, `ShareLock`, `ShareRowExclusiveLock`, `ExclusiveLock`, `AccessExclusiveLock` [1] |
| **`AccessExclusiveLock`** | `DROP TABLE`, `TRUNCATE`, `VACUUM FULL`, `ALTER TABLE` [1] | All lock modes (completely blocks all access, including reads) [1] |

* **Key Insight:** Only an `AccessExclusiveLock` blocks a plain `SELECT` statement [1]. This means that readers can continue to read a table while it is being updated, indexed, or vacuumed concurrently [1].

### Row-Level Lock Modes

Row-level locks do not block readers; they block only *writers and lockers* to the same row [1]. Unlike some databases, PostgreSQL does not store row-level locks in shared memory [1]. Instead, row locks are written directly into the tuple's header on the data page (`t_infomask` flags) [1]. Consequently, there is **no limit** on the number of rows a transaction can lock concurrently [1].

* **`FOR UPDATE`:** Locks the retrieved rows as if they were being updated [1]. Prevents other transactions from modifying, deleting, or locking them [1].
* **`FOR NO KEY UPDATE`:** A weaker lock mode acquired automatically by `UPDATE` statements that do not modify key columns (e.g., columns with unique indexes used in foreign keys) [1]. It allows concurrent `FOR KEY SHARE` locks [1].
* **`FOR SHARE`:** A shared lock that blocks other transactions from modifying or deleting the rows, but allows them to acquire concurrent `FOR SHARE` or `FOR KEY SHARE` locks [1].
* **`FOR KEY SHARE`:** The weakest row-level lock, blocking only `DELETE` and updates to key columns [1].

### Deadlocks and Detection

A deadlock occurs when two or more transactions hold locks that the other transactions want, creating a dependency cycle where no transaction can proceed [1].

PostgreSQL has an automatic **Deadlock Detector** [1]. When a transaction is blocked waiting for a lock, it waits for `deadlock_timeout` (default `1 second`) [1]. If the lock is still not acquired, the background engine runs a cycle-detection algorithm [1]. If a deadlock cycle is detected, PostgreSQL aborts one of the involved transactions, releasing its locks and allowing the other transactions to complete [1].

### Advisory Locks

Advisory locks are application-defined locks that have no physical meaning to the PostgreSQL storage engine [1]. They are useful for coordinating application-level concurrency logic inside the database [1].

```sql
-- Acquire a session-level exclusive advisory lock (blocks until acquired)
SELECT pg_advisory_lock(42);

-- Perform application logic...

-- Release the lock
SELECT pg_advisory_unlock(42);

-- Attempt to acquire a transaction-level lock (returns false immediately if blocked)
SELECT pg_try_advisory_xact_lock(100);
```

---

### References

* [1] [PostgreSQL: Documentation: Explicit Locking](https://www.postgresql.org/docs/current/explicit-locking.html)
* [2] [Postgres Locks — A Deep Dive - Medium](https://medium.com/@hnasr/postgres-locks-a-deep-dive-9fc158a5641c)
