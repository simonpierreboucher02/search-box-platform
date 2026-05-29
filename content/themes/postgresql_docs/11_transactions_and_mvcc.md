# PostgreSQL
## Transactions and MVCC

PostgreSQL achieves transaction isolation and high concurrency through **Multi-Version Concurrency Control (MVCC)** [1] [2]. Unlike traditional database systems that use locking to prevent concurrent access, MVCC allows multiple transactions to read and write the same data concurrently without blocking each other [1] [2]. The fundamental rule of MVCC is: **readers do not block writers, and writers do not block readers** [1] [2].

### Multi-Version Concurrency Control (MVCC) Mechanics

Instead of overwriting a row in place when it is updated or deleted, PostgreSQL creates a new physical version of the row, called a **tuple**, in the table's heap [1] [2]. The database uses specific system columns embedded in every tuple's header to determine which version of a row is visible to a given transaction [1] [2]:

* **`xmin`:** The Transaction ID (XID) of the transaction that inserted the tuple [1] [2].
* **`xmax`:** The Transaction ID of the transaction that deleted or updated the tuple [1] [2]. If the tuple has not been deleted or updated, `xmax` is set to `0` [1] [2].

```
Transaction 101: INSERTs a row
+-------------------------------------------------------+
| Tuple A (xmin: 101, xmax: 0)                          |  <- Visible to all Tx > 101
+-------------------------------------------------------+

Transaction 102: UPDATEs the row (creates a new version)
+-------------------------------------------------------+
| Tuple A (xmin: 101, xmax: 102)                        |  <- Old version (Invisible to Tx > 102)
+-------------------------------------------------------+
| Tuple B (xmin: 102, xmax: 0)                          |  <- New version (Visible to Tx > 102)
+-------------------------------------------------------+
```

When an `UPDATE` occurs, the database marks the old tuple's `xmax` with the current Transaction ID, and inserts a completely new tuple with its `xmin` set to the current Transaction ID [1] [2]. A `DELETE` simply sets the `xmax` of the target tuple to the current Transaction ID [1] [2].

### Transaction Snapshots and Visibility Rules

To determine visibility, each transaction obtains a **Transaction Snapshot** at a specific point in time, depending on its isolation level [3]. A snapshot is represented as `xmin:xmax:active_list` (e.g., `100:105:102,103`) [4]:

* **`xmin` (Snapshot):** The lowest Transaction ID that is still active [4]. All transactions below this ID are committed and their changes are visible [4].
* **`xmax` (Snapshot):** The highest Transaction ID assigned so far [4]. Any transaction at or above this ID is uncommitted and its changes are invisible [4].
* **`active_list`:** A list of Transaction IDs that were active (running but not yet committed) at the time the snapshot was taken [4]. Changes made by these transactions are invisible [4].

Using this snapshot, PostgreSQL applies strict visibility rules for every tuple on a page, checking the status of `xmin` and `xmax` in the **Commit Log (clog)** to determine whether they have committed, aborted, or are still running.

### Transaction Isolation Levels

PostgreSQL supports four transaction isolation levels defined by the SQL standard, though internally they map to three distinct behaviors [3] [5]:

| Isolation Level | Dirty Read | Non-Repeatable Read | Phantom Read | Serialization Anomaly |
| :--- | :--- | :--- | :--- | :--- |
| **Read Uncommitted** | No (behaves as Read Committed) | Yes | Yes | Yes |
| **Read Committed** | No | Yes | Yes | Yes |
| **Repeatable Read** | No | No | No | Yes |
| **Serializable** | No | No | No | No |

#### 1. Read Committed (Default)
In this level, each statement inside a transaction obtains a **new snapshot** at the moment the statement begins [3]. This means that if a concurrent transaction commits changes midway through your transaction, subsequent queries within your transaction *will* see those changes (resulting in non-repeatable reads).

#### 2. Repeatable Read
A single snapshot is obtained when the **first query** in the transaction begins, and this same snapshot is reused for all subsequent queries within the transaction [3]. This prevents both non-repeatable reads and phantom reads. If a concurrent transaction commits changes, your transaction will not see them.
* **Serialization Failures:** If your transaction attempts to update a row that has been modified and committed by a concurrent transaction since your snapshot was taken, PostgreSQL will raise a serialization failure error: `ERROR: could not serialize access due to concurrent update`. The application must catch this error and retry the transaction.

#### 3. Serializable
The strictest level of isolation, implemented using **Serializable Snapshot Isolation (SSI)** [2] [5]. It tracks read-write dependencies between transactions in shared memory (using "SIREAD" locks) to detect dependency cycles [2] [5]. If a cycle is detected that could lead to a non-serializable anomaly, one of the transactions is aborted with a serialization failure [2] [5].

### The Commit Log (clog / pg_xact)

The status of every transaction (whether it is in-progress, committed, or aborted) is stored in the **Commit Log** (historically called `clog`, physically stored in `pg_xact/`) [2]. To ensure rapid access, the active portion of the commit log is cached in shared memory [2].

---

### References

* [1] [Inside PostgreSQL: MVCC Internals, Page Bloat, Autovacuum, and Vacuum Full Mechanics - Medium](https://medium.com/@ariyanwaliya/inside-postgresql-mvcc-internals-page-bloat-autovacuum-and-vacuum-full-mechanics-b63a81dcb4c9)
* [2] [PostgreSQL Concurrency Control - Hironobu SUZUKI @ InterDB](https://www.interdb.jp/pg/pgsql05.html)
* [3] [PostgreSQL MVCC Internals: From xmin/xmax to Isolation Levels - Dev.to](https://dev.to/headf1rst/postgresql-mvcc-internals-from-xminxmax-to-isolation-levels-2g6h)
* [4] [About the Visibility Rules of Postgres MVCC - Stack Overflow](https://stackoverflow.com/questions/78895209/about-the-visibility-rules-of-postgres-mvcc)
* [5] [PostgreSQL: Documentation: Transaction Isolation](https://www.postgresql.org/docs/current/transaction-iso.html)
