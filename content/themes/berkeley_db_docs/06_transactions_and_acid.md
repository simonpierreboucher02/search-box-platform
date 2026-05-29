# Berkeley DB
## 6. Transactions and ACID: Locking and Logging

Berkeley DB provides full **ACID** transactions: **Atomicity**, **Consistency**, **Isolation**, and **Durability**. This chapter explains how the **transaction**, **locking**, and **logging** subsystems cooperate to deliver these guarantees, how to write transactional code correctly, and how to handle **deadlocks** — the single most important thing transactional BDB code must get right.

### Enabling Transactions

Transactions require an environment opened with the transaction, locking, and logging subsystems:

```c
DB_ENV *env;
db_env_create(&env, 0);
env->open(env, "/var/lib/app/env",
          DB_CREATE | DB_INIT_MPOOL |
          DB_INIT_LOCK | DB_INIT_LOG | DB_INIT_TXN | DB_RECOVER,
          0664);

DB *dbp;
db_create(&dbp, env, 0);
dbp->open(dbp, NULL, "accounts.db", NULL, DB_BTREE,
          DB_CREATE | DB_AUTO_COMMIT, 0664);
```

### The Transaction Lifecycle

```c
DB_TXN *txn;
int ret;

env->txn_begin(env, NULL /* parent */, &txn, 0);

ret = dbp->put(dbp, txn, &key1, &data1, 0);
if (ret == 0)
    ret = dbp->put(dbp, txn, &key2, &data2, 0);

if (ret == 0)
    txn->commit(txn, 0);     /* make changes durable & visible */
else
    txn->abort(txn);         /* roll back ALL changes in txn   */
```

- **`txn_begin`** starts a transaction (returns a `DB_TXN *`).
- **`commit`** atomically applies every operation; **`abort`** rolls them all back.
- Every database operation that should be part of the transaction must be passed the `txn` handle.

### Atomicity and Consistency

All operations under a transaction either **all commit** or **all abort** — there is no partial state. If the process crashes mid-transaction, **recovery** (file 07) rolls the incomplete transaction back, restoring a consistent state.

### Isolation: Locking and Levels

Berkeley DB enforces isolation with **two-phase locking (2PL)** by default — a **multiple-reader / single-writer** model. The lock manager consults a **conflict matrix**: read locks share, write locks are exclusive. By default this yields **serializable** isolation (degree 3).

Supported isolation degrees (set per-transaction or per-cursor):

| Level | Flag | Guarantee |
|-------|------|-----------|
| **Serializable** (default) | (none) | Full isolation; held read locks until commit. |
| **Repeatable read** | — | (Serializable is the default upper bound.) |
| **Read committed** (degree 2) | `DB_READ_COMMITTED` | Cursor releases read locks as it moves; no non-repeatable-read protection. |
| **Read uncommitted** (degree 1) | `DB_READ_UNCOMMITTED` | "Dirty reads"; may see uncommitted data. Requires `DB_READ_UNCOMMITTED` on the DB open too. |
| **Snapshot (MVCC)** | `DB_TXN_SNAPSHOT` + `DB_MULTIVERSION` | Snapshot isolation via multi-version pages; readers never block writers. |

```c
/* Read-committed transaction */
env->txn_begin(env, NULL, &txn, DB_READ_COMMITTED);

/* Snapshot/MVCC: open the DB with DB_MULTIVERSION, begin with snapshot */
dbp->open(dbp, NULL, "accounts.db", NULL, DB_BTREE,
          DB_CREATE | DB_MULTIVERSION, 0664);
env->txn_begin(env, NULL, &txn, DB_TXN_SNAPSHOT);
```

**MVCC note:** snapshot isolation keeps **multiple versions** of pages in the cache. Because each long-running reader pins an old version, MVCC can substantially increase cache pressure — **size the cache generously** when enabling it.

### Durability: Write-Ahead Logging

Berkeley DB guarantees durability with **Write-Ahead Logging (WAL)**: before any modified ("dirty") database page is flushed to its data file, the **log record** describing the change is first forced to stable storage. Log records are **append-only** and addressed by **Log Sequence Numbers (LSNs)**.

Durability vs. performance trade-offs at commit:

| Flag (on `commit` or env) | Behavior |
|---------------------------|----------|
| (default) | Log flushed to disk synchronously on commit — fully durable. |
| `DB_TXN_NOSYNC` | Commit does **not** flush the log; faster but may lose recently committed txns on crash. |
| `DB_TXN_WRITE_NOSYNC` | Log written to the OS but not fsync'd — survives process crash, not OS crash. |
| `DB_TXN_NOWAIT` | Return `DB_LOCK_DEADLOCK` immediately instead of blocking on a lock. |

```c
env->set_flags(env, DB_TXN_NOSYNC, 1);   /* trade durability for speed */
```

### Deadlock Handling — Mandatory

With 2PL, concurrent transactions can **deadlock**. Berkeley DB **detects** deadlocks and aborts one transaction, returning **`DB_LOCK_DEADLOCK`**. **Your code must retry the entire transaction on this error.** This is the canonical transactional loop:

```c
#define MAX_RETRY 10
int attempt;
for (attempt = 0; attempt < MAX_RETRY; attempt++) {
    DB_TXN *txn;
    env->txn_begin(env, NULL, &txn, 0);

    ret = dbp->put(dbp, txn, &key, &data, 0);

    if (ret == DB_LOCK_DEADLOCK) {
        txn->abort(txn);
        continue;             /* RETRY the whole transaction */
    }
    if (ret != 0) {
        txn->abort(txn);
        break;                /* a real error */
    }
    if ((ret = txn->commit(txn, 0)) == DB_LOCK_DEADLOCK)
        continue;
    break;                    /* success */
}
```

Run the **deadlock detector** automatically:

```c
/* Detect on every conflict, evicting the youngest transaction. */
env->set_lk_detect(env, DB_LOCK_YOUNGEST);
```

Or externally via the `db_deadlock` utility:

```bash
db_deadlock -h /var/lib/app/env -a y -t 1   # check every 1s, abort youngest
```

### Nested Transactions and Savepoints

Pass a **parent** to `txn_begin` to create a **nested (child) transaction**. A child can abort independently; its commit is provisional until the parent commits.

```c
DB_TXN *parent, *child;
env->txn_begin(env, NULL, &parent, 0);
env->txn_begin(env, parent, &child, 0);
/* child aborts without rolling back parent's earlier work */
child->abort(child);
parent->commit(parent, 0);
```

### Two-Phase Commit (Distributed/XA)

Berkeley DB supports **distributed transactions** via two-phase commit using `txn->prepare` and a **global ID (GID)**, allowing a transaction manager to coordinate BDB with other resource managers.

```c
u_int8_t gid[DB_GID_SIZE];   /* fill with a globally unique id */
txn->prepare(txn, gid);      /* phase 1: prepare               */
/* ... coordinate with other resource managers ... */
txn->commit(txn, 0);         /* phase 2: commit (or abort)     */
```

### Auto-Commit

`DB_AUTO_COMMIT` wraps a single operation in its own transaction without an explicit `DB_TXN`:

```c
dbp->put(dbp, NULL, &key, &data, DB_AUTO_COMMIT);
```

### Key Takeaways

- Transactions require an environment with **`DB_INIT_TXN | DB_INIT_LOCK | DB_INIT_LOG`**; operations join a transaction by receiving its **`DB_TXN`** handle.
- **Atomicity** = all-or-nothing commit/abort; **Isolation** defaults to **serializable** via **two-phase locking**, with **read-committed**, **read-uncommitted**, and **snapshot (MVCC)** as options.
- **Durability** comes from **write-ahead logging**; tune it with **`DB_TXN_NOSYNC`** / **`DB_TXN_WRITE_NOSYNC`** to trade safety for speed.
- **Deadlocks are normal** — always wrap transactions in a **retry loop on `DB_LOCK_DEADLOCK`** and run a deadlock detector.
- Berkeley DB also supports **nested transactions** and **two-phase commit (XA)** for distributed coordination.
