# Berkeley DB
## 4. Database Environments and Access Methods

This chapter covers two foundational concepts: the **database environment** that hosts databases and subsystems, and the four **access methods** that determine how key/data pairs are physically organized — **Btree**, **Hash**, **Queue**, and **Recno**.

### Database Environments Recap

A **`DB_ENV`** groups databases, the buffer cache, logs, and locks under one **home directory**. Standalone databases (file 01's `demo.db`) can be opened with a `NULL` environment, but **any application needing transactions, locking, or replication must use an explicit environment**.

```c
DB_ENV *env;
db_env_create(&env, 0);
env->set_cachesize(env, 0, 64 * 1024 * 1024, 1);   /* 64 MB cache */
env->open(env, "/var/lib/app/env",
          DB_CREATE | DB_INIT_MPOOL | DB_INIT_LOCK |
          DB_INIT_LOG | DB_INIT_TXN, 0664);

/* Databases are created within the environment: */
DB *dbp;
db_create(&dbp, env, 0);
```

A single environment can hold **multiple named databases inside one physical file** (the "subdatabase" feature) — pass both a filename and a database name to `open`:

```c
/* file "catalog.db" contains sub-databases "products" and "orders" */
dbp->open(dbp, txn, "catalog.db", "products", DB_BTREE, DB_CREATE, 0664);
```

### Overview of the Four Access Methods

| Method | Key type | Structure | Locking | Best for |
|--------|----------|-----------|---------|----------|
| **Btree** | arbitrary bytes, sorted | balanced sorted tree | page-level | range scans, ordered keys, locality |
| **Hash** | arbitrary bytes | extended linear hashing | page-level | huge datasets, equality lookups |
| **Queue** | logical record number | fixed-length records | **record-level** | FIFO queues, high concurrency |
| **Recno** | logical record number | variable-length records | page-level | ordered/numbered records, flat-text backing |

The method is fixed at **database creation time** via the `type` argument to `DB->open` (`DB_BTREE`, `DB_HASH`, `DB_QUEUE`, `DB_RECNO`). Use `DB_UNKNOWN` when opening an existing database to auto-detect.

### Btree

The **Btree** access method is a **sorted, balanced tree**. Search, insert, and delete are **O(log_b N)** where *b* is the average number of keys per page. Keys are kept in **sorted order**, which makes Btree ideal for **range queries** and **ordered cursor traversal**, and it benefits from **locality of reference** — keys close in value are stored on nearby pages.

```c
db_create(&dbp, env, 0);
dbp->open(dbp, NULL, "people.db", NULL, DB_BTREE, DB_CREATE, 0664);
```

A custom sort order can be supplied:

```c
int compare_int(DB *db, const DBT *a, const DBT *b, size_t *locp) {
    int ai, bi;
    memcpy(&ai, a->data, sizeof(int));
    memcpy(&bi, b->data, sizeof(int));
    return (ai > bi) - (ai < bi);
}
dbp->set_bt_compare(dbp, compare_int);
```

Btree also supports **`DB_DUPSORT`** (sorted duplicates) and **`DB_RECNUM`** (retrieve records by logical number while keeping Btree semantics).

### Hash

The **Hash** access method implements **Extended Linear Hashing**. It does **not** keep keys in order, so it offers no efficient range scans — but for **equality lookups on datasets far larger than the cache**, its access pattern can outperform Btree because it touches fewer pages per lookup on average.

```c
db_create(&dbp, env, 0);
dbp->set_h_ffactor(dbp, 20);    /* desired keys per bucket   */
dbp->set_h_nelem(dbp, 1000000); /* estimated number of elems */
dbp->open(dbp, NULL, "index.db", NULL, DB_HASH, DB_CREATE, 0664);
```

**Rule of thumb:** for small datasets, Btree or Hash both work well; for datasets larger than cache, prefer **Btree** generally, and consider **Hash** only when the working set is *truly* large and access is purely by exact key.

### Queue

The **Queue** access method stores **fixed-length records** keyed by **logical record numbers** (an unsigned 32-bit `db_recno_t`). Its standout property is **record-level locking**, giving it **significantly higher concurrency** than Recno. It is designed for **FIFO message-queue** workloads where producers append and consumers pop from the head.

```c
db_create(&dbp, env, 0);
dbp->set_re_len(dbp, 64);   /* every record is exactly 64 bytes */
dbp->open(dbp, NULL, "jobs.db", NULL, DB_QUEUE, DB_CREATE, 0664);

/* Append a record; the assigned recno is returned in key. */
db_recno_t recno;
DBT key, data;
memset(&key, 0, sizeof key); memset(&data, 0, sizeof data);
key.data = &recno; key.ulen = sizeof recno; key.flags = DB_DBT_USERMEM;
char buf[64] = "process-file:/tmp/x";
data.data = buf; data.size = sizeof buf;
dbp->put(dbp, NULL, &key, &data, DB_APPEND);

/* Consume the head record atomically. */
dbp->get(dbp, NULL, &key, &data, DB_CONSUME_WAIT);
```

`DB_CONSUME` / `DB_CONSUME_WAIT` make Queue a natural, transactional work queue.

### Recno

The **Recno** access method also uses **logical record numbers** as keys, but supports **variable-length records** and additional features Queue lacks — notably the ability to **back a flat-text file** so each line becomes a record. It uses page-level locking (lower concurrency than Queue).

```c
db_create(&dbp, env, 0);
dbp->set_re_source(dbp, "data.txt");   /* back a flat-text file */
dbp->set_re_delim(dbp, '\n');          /* one record per line   */
dbp->open(dbp, NULL, "lines.db", NULL, DB_RECNO, DB_CREATE, 0664);
```

### Choosing an Access Method — Decision Guide

1. **Do you access data by a logical record number / position?**
   - Yes, fixed-length, high concurrency → **Queue**.
   - Yes, variable-length or flat-text backing → **Recno**.
2. **Do you need ordered keys, range scans, or cursors in sort order?** → **Btree**.
3. **Is the dataset enormous, accessed only by exact key, with no ordering need?** → **Hash**.
4. **Unsure / general purpose?** → **Btree** (the most common default).

### Common Open Flags

| Flag | Meaning |
|------|---------|
| `DB_CREATE` | Create the database if it does not exist. |
| `DB_EXCL` | Fail if the database already exists (with `DB_CREATE`). |
| `DB_RDONLY` | Open read-only. |
| `DB_THREAD` | Handle is free-threaded (safe for use by multiple threads). |
| `DB_AUTO_COMMIT` | Wrap the open itself in a transaction. |
| `DB_TRUNCATE` | Empty the database on open. |

### Inspecting a Database

```bash
db_stat -d people.db        # page counts, tree depth, etc.
db_verify people.db         # structural integrity check
db_dump -p people.db        # printable dump of all pairs
```

### Key Takeaways

- The **environment** hosts databases and subsystems; transactional apps must use an explicit `DB_ENV`. One file can hold multiple **named sub-databases**.
- **Btree** = sorted, balanced tree — best general choice, supports range scans and custom comparators.
- **Hash** = extended linear hashing — for very large, exact-match-only datasets.
- **Queue** = fixed-length records with **record-level locking** — best concurrency, ideal for FIFO queues (`DB_CONSUME`).
- **Recno** = record-number keys with **variable-length** records and **flat-text backing**.
- The access method is chosen at **create time**; pick based on access pattern, ordering needs, and concurrency.
