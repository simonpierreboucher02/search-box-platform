# Berkeley DB
## 1. Introduction and Fundamentals

Oracle **Berkeley DB** (often abbreviated **BDB**) is an **embedded, key-value database library**. Unlike client/server database systems such as Oracle Database, MySQL, or PostgreSQL, Berkeley DB has **no separate server process**: the database engine is compiled and linked directly into your application as a library. Database operations are **ordinary function calls** in the address space of the calling process — there is no network round trip, no SQL parser (in the classic API), and no separate daemon to administer.

This makes Berkeley DB one of the most widely deployed databases in the world. It is shipped inside operating systems, LDAP directories (OpenLDAP), mail servers, application servers, routers, set-top boxes, and countless embedded devices.

### What Berkeley DB Is

- An **Open Source** library providing **scalable, high-performance, transaction-protected** data management.
- A **key/value store**: data is stored as opaque **key → data** pairs (`DBT` byte arrays). Berkeley DB does not interpret the contents of keys or values — your application defines the meaning.
- **Compact**: the library text is under ~300 KB on common architectures, yet it can manage databases up to **256 TB** in size.
- **Concurrent**: thousands of users can operate on the same database simultaneously.
- Available in three editions:
  - **Berkeley DB (C edition / "DB")** — the original C library covered by this knowledge base.
  - **Berkeley DB Java Edition (JE)** — a pure-Java rewrite, separate codebase.
  - **Berkeley DB XML** — an XML/XQuery layer built on top of DB.

### What Berkeley DB Is NOT

- It is **not** a relational database in the classic API — there are no tables, rows, columns, or SQL (unless you use the optional **BDB SQL** interface, covered in file 09).
- It is **not** a network database server. There is no listening socket for queries; replication is the only built-in network feature.
- It does **not** provide a query optimizer or joins in the base library (secondary indexes and a `DB->join` method exist, but no SQL planner).

### A Brief History

| Period | Milestone |
|--------|-----------|
| Early 1990s | Created at **UC Berkeley** by Margo Seltzer and Keith Bostic as part of BSD Unix `hash` and `btree` libraries. |
| 1996 | **Sleepycat Software** founded to commercialize and develop Berkeley DB. |
| February 2006 | **Oracle Corporation** acquires Sleepycat Software. |
| 2013 | License changed to **GNU AGPL v3** starting with release **6.0.21** (Oracle 12c). |
| May 2020 | **Berkeley DB 18.1.40** released — the current stable version. |

### Licensing — Read This Carefully

Since the **6.0.21** release, all Berkeley DB products are licensed under the **GNU Affero General Public License v3 (AGPLv3)**. The AGPL's network clause means that if you distribute software using BDB — or even offer it as a network service — you may be required to release your own source code under a compatible license. Organizations that cannot comply with the AGPL must obtain a **commercial license from Oracle**.

Many open-source projects (e.g., some Linux distributions, OpenLDAP packagers) deliberately stay on the older **5.3.x** line, which was released under the more permissible **Sleepycat License** (a BSD-style copyleft), to avoid the AGPL terms. Always confirm the version and license that fits your distribution model.

### Language Bindings

Berkeley DB is written in **C**. Bindings and wrappers exist for many languages:

- **C** — the native API (`db.h`).
- **C++** — `db_cxx.h`, the `Db` / `DbEnv` classes.
- **Java** — JNI bindings (distinct from Java Edition).
- **Python** — the `berkeleydb` / `bsddb3` package (PyPI), wrapping the C library.
- **Tcl, Perl, PHP, Go, Rust** — community bindings.
- **SQL** — via the BDB SQL interface (SQLite C API and the `dbsql` shell).

### A Minimal C Example

```c
#include <db.h>
#include <string.h>
#include <stdio.h>

int main(void) {
    DB *dbp;            /* database handle */
    DBT key, data;      /* key/data pair   */
    int ret;

    /* Create the database handle. */
    if ((ret = db_create(&dbp, NULL, 0)) != 0) {
        fprintf(stderr, "db_create: %s\n", db_strerror(ret));
        return 1;
    }

    /* Open a standalone Btree database in a single file. */
    ret = dbp->open(dbp, NULL, "demo.db", NULL, DB_BTREE,
                    DB_CREATE, 0664);
    if (ret != 0) {
        dbp->err(dbp, ret, "open");
        return 1;
    }

    /* Always zero the DBTs before use. */
    memset(&key,  0, sizeof(DBT));
    memset(&data, 0, sizeof(DBT));

    key.data  = "fruit";   key.size  = 5;
    data.data = "apple";   data.size = 5;

    /* Store the pair (no-overwrite would use DB_NOOVERWRITE). */
    if ((ret = dbp->put(dbp, NULL, &key, &data, 0)) != 0)
        dbp->err(dbp, ret, "put");

    /* Retrieve it back. */
    memset(&data, 0, sizeof(DBT));
    if ((ret = dbp->get(dbp, NULL, &key, &data, 0)) == 0)
        printf("fruit -> %.*s\n", (int)data.size, (char *)data.data);

    dbp->close(dbp, 0);
    return 0;
}
```

Compile and run:

```bash
cc demo.c -ldb -o demo && ./demo
# fruit -> apple
```

### The Same Idea in Python

```python
from berkeleydb import db

dbp = db.DB()
dbp.open("demo.db", dbtype=db.DB_BTREE, flags=db.DB_CREATE)

dbp.put(b"fruit", b"apple")
print(dbp.get(b"fruit"))   # b'apple'

dbp.close()
```

### When to Choose Berkeley DB

**Good fits:**
- Embedded systems and appliances where running a separate database server is impractical.
- Applications needing **microsecond-latency** key-value lookups with **ACID transactions**.
- Local persistent caches, metadata stores, message queues, and indexes inside a larger application.
- Single-master **high-availability** clusters needing built-in replication.

**Poor fits:**
- Ad-hoc reporting / analytics requiring rich SQL (unless BDB SQL suffices).
- Multi-writer distributed systems (BDB HA is single-master).
- Projects unable to comply with the AGPL and unwilling to buy a commercial license.

### Key Takeaways

- Berkeley DB is an **embedded key/value library** linked into your process — no server, no network protocol (except replication).
- Data is stored as opaque **key/value byte pairs** via a simple **function-call API**.
- It is **compact** (~300 KB) yet scales to **256 TB** with full **ACID** transactions and high concurrency.
- The current stable release is **18.1.40 (May 2020)**; since **6.0.21** the license is **AGPLv3**, with a commercial option from Oracle.
- Choose the right version line for your **licensing** obligations before adopting it.
