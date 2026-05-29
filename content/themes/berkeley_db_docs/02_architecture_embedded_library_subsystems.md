# Berkeley DB
## 2. Architecture: The Embedded Library and Its Subsystems

Berkeley DB is best understood as a **toolkit of cooperating subsystems** rather than a monolithic engine. Each subsystem can be used independently or combined. A pure read-only lookup application may use only the **access methods** and the **memory pool**; a fully transactional, recoverable application enables the **transaction**, **locking**, and **logging** subsystems as well.

### The Layered Model

```
        +-------------------------------------------+
        |             Application code              |
        +-------------------------------------------+
                 |                       |
                 v                       v
        +-----------------+     +-------------------+
        | Access Methods  |     |  Transaction      |
        | (Btree, Hash,   |     |  subsystem (txn)  |
        |  Queue, Recno)  |     +-------------------+
        +-----------------+         |    |     |
                 |                  |    |     |
                 v                  v    v     v
        +----------------------------------------------+
        | Memory   |   Locking    |     Logging        |
        | Pool     |  (mutexes,   |  (write-ahead log) |
        | (mpool)  |   lock mgr)  |                    |
        +----------------------------------------------+
                 |
                 v
        +----------------------------------------------+
        |   Shared region / file system / raw storage  |
        +----------------------------------------------+
```

The application calls the **access methods** and the **transaction subsystem**. Those, in turn, call into the **Memory Pool**, **Locking**, and **Logging** subsystems on the application's behalf.

### The Five Core Subsystems

#### 1. Access Methods (`DB`)
Provide general-purpose storage and retrieval of key/data pairs. Four methods are offered — **Btree**, **Hash**, **Queue**, **Recno** — covered in detail in file 04. The access method layer translates `put`/`get`/`del`/cursor operations into page reads and writes against the memory pool.

#### 2. Memory Pool (`DB_MPOOL`)
The **shared memory buffer cache**. All database pages are read into the memory pool, modified there, and written back ("flushed") later. Because the pool lives in a **shared memory region**, multiple processes and threads can share access to the same cached pages. The pool implements an LRU-style page replacement policy. The `db_stat -m` utility reports cache hit rates.

#### 3. Locking (`DB_LOCK`)
The **lock manager** provides multiple-reader / single-writer concurrency control using a **conflict matrix**. It performs **page-level** locking by default for Btree/Hash/Recno and **record-level** locking for Queue. It includes a **deadlock detector** (run periodically or on demand via `db_deadlock` or `DB_ENV->lock_detect`).

#### 4. Logging (`DB_LOG`)
Implements **write-ahead logging (WAL)**. Before a modified page is written to the database file, the log record describing the change is forced to stable storage. Log records are **append-only** and addressed by **Log Sequence Numbers (LSNs)**. The log is the foundation of both **recovery** and **replication**.

#### 5. Transaction (`DB_TXN`)
Groups operations into **ACID** units. It coordinates the locking and logging subsystems, supports **commit**, **abort**, **checkpoint**, **savepoints (nested transactions)**, and **two-phase commit (XA)** for distributed transactions.

### The Database Environment (`DB_ENV`)

The subsystems are bound together by a **database environment** — an encapsulation of one or more databases, log files, region files, and shared memory, all rooted in a single **environment home directory**. The environment is the unit at which subsystems are configured and enabled.

```c
DB_ENV *env;
int ret;

/* Create the environment handle. */
db_env_create(&env, 0);

/* Set the in-memory cache to 256 MB (gbytes, bytes, ncache). */
env->set_cachesize(env, 0, 256 * 1024 * 1024, 1);

/* Open the environment, enabling all subsystems. */
ret = env->open(env, "/var/lib/myapp/bdbenv",
        DB_CREATE     |   /* create files if needed        */
        DB_INIT_MPOOL |   /* memory pool (always required) */
        DB_INIT_LOCK  |   /* locking subsystem             */
        DB_INIT_LOG   |   /* logging subsystem             */
        DB_INIT_TXN   |   /* transaction subsystem         */
        DB_RECOVER,       /* run recovery on open          */
        0664);
```

The `DB_INIT_*` flags select which subsystems are active. A non-transactional, single-process application can open with only `DB_INIT_MPOOL` (or even `DB_PRIVATE` for a private, in-process region).

### Shared Memory Regions

Environment state lives in **regions** — chunks of shared memory backed by files in the environment home (e.g., `__db.001`, `__db.002`). Regions hold the lock tables, the buffer cache metadata, the transaction table, and the log internals. Multiple processes attach to the same regions to coordinate. Configuration choices:

- **Backed by files** (default) — regions survive process exit and allow multi-process sharing.
- **`DB_SYSTEM_MEM`** — regions in system shared memory (SysV `shmget`).
- **`DB_PRIVATE`** — regions in the heap of a single process (fastest, no sharing).

### The `DB_CONFIG` File

A text file named **`DB_CONFIG`** placed in the environment home overrides programmatic configuration, letting administrators tune deployed applications without recompiling:

```text
# DB_CONFIG  — one directive per line
set_cachesize   0 268435456 1
set_lk_max_locks    10000
set_lk_max_objects  10000
set_lg_max          10485760
set_lg_bsize        1048576
add_data_dir        /data/bdb
set_lg_dir          /logs/bdb
```

### On-Disk Files in an Environment

| File / pattern | Purpose |
|----------------|---------|
| `*.db` | Database files (one or more, holding the key/value data). |
| `log.0000000001`, … | Transaction log files (WAL). |
| `__db.001`, `__db.002`, … | Shared memory region files. |
| `DB_CONFIG` | Optional administrator configuration. |

### Error Handling Conventions

Every API call returns an **`int`**: `0` for success, a system `errno`, or a Berkeley DB constant (e.g., `DB_NOTFOUND`, `DB_LOCK_DEADLOCK`, `DB_RUNRECOVERY`). Use `db_strerror(ret)` for human-readable messages, and register a callback for verbose diagnostics:

```c
env->set_errpfx(env, "myapp");
env->set_errfile(env, stderr);
/* DB_RUNRECOVERY means the environment must be recovered before reuse. */
```

### Key Takeaways

- Berkeley DB is a **toolkit of subsystems**: access methods, memory pool, locking, logging, and transactions — each independently selectable.
- The **`DB_ENV`** environment ties subsystems together; **`DB_INIT_*`** flags choose which are active.
- The **memory pool** is the shared buffer cache; **WAL logging** plus the **lock manager** provide ACID semantics.
- Subsystem state lives in **shared memory regions** in the environment home, tunable via the **`DB_CONFIG`** file.
- Every API call returns an **integer status**; handle `DB_LOCK_DEADLOCK` and `DB_RUNRECOVERY` explicitly.
