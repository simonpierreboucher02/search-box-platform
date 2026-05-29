# Berkeley DB
## 9. The BDB SQL (SQLite-Compatible) Interface

Berkeley DB ships an optional **SQL interface** that layers the **SQL processing engine of SQLite** on top of the Berkeley DB **storage engine**. The result is a database you can drive with **standard SQL** and the **SQLite version 3 C/C++ API**, while gaining Berkeley DB's transactional storage, concurrency, and replication. This chapter covers building it, the `dbsql` shell, the SQLite-compatible C API, configuration, and key differences from stock SQLite.

### What BDB SQL Is

- The **SQLite SQL parser, planner, and virtual machine** sit on top of Berkeley DB's **Btree storage**, locking, logging, and transaction subsystems.
- It exposes:
  - the **`dbsql`** command-line shell — a functional equivalent of the `sqlite3` CLI;
  - the **SQLite 3 C/C++ API** (`sqlite3_open`, `sqlite3_exec`, `sqlite3_prepare_v2`, …) via `libdb_sql`;
  - third-party access through **JDBC** and **ODBC**.
- This lets existing SQLite applications run largely unchanged while benefiting from BDB features such as **fine-grained concurrency**, **hot backups**, and **replication**.

### Building BDB SQL

Add the SQL flag to the build (see file 03):

```bash
cd build_unix
../dist/configure --prefix=/opt/bdb --enable-sql
make -j"$(nproc)"
sudo make install
```

This produces **`libdb_sql`** and the **`dbsql`** utility.

Optional SQLite drop-in compatibility:

```bash
../dist/configure --prefix=/opt/bdb --enable-sql --enable-sql_compat
```

`--enable-sql_compat` additionally builds a thin wrapper **`libsqlite3`** and a **`sqlite3`** command-line tool that act as **drop-in replacements** for standard SQLite. **Warning:** this can break other applications that rely on the system's standard SQLite — this is especially true on **macOS**, where many default apps use stock SQLite. Use the compatibility option only if you fully understand the consequences.

### The `dbsql` Shell

`dbsql` behaves like `sqlite3`:

```bash
dbsql mydata.db
```

```sql
-- Inside the dbsql shell
CREATE TABLE users (
    id       INTEGER PRIMARY KEY,
    name     TEXT NOT NULL,
    email    TEXT UNIQUE,
    created  INTEGER DEFAULT (strftime('%s','now'))
);

CREATE INDEX idx_users_name ON users(name);

INSERT INTO users (name, email) VALUES ('Ada Lovelace', 'ada@example.com');
INSERT INTO users (name, email) VALUES ('Alan Turing',  'alan@example.com');

SELECT id, name FROM users WHERE name LIKE 'A%' ORDER BY name;

-- Transactions are standard SQL:
BEGIN;
UPDATE users SET email = 'ada.l@example.com' WHERE name = 'Ada Lovelace';
COMMIT;
```

Useful `dbsql` dot-commands (mirroring sqlite3):

```
.tables          -- list tables
.schema users    -- show a table's DDL
.headers on
.mode column
.dump            -- SQL text dump of the whole database
.quit
```

### Files on Disk

A BDB SQL database **is a Berkeley DB environment**. Opening `mydata.db` produces an associated environment directory **`mydata.db-journal/`** (the BDB environment home holding the data, logs, and region files). Back up the database file **and** its journal directory together.

### The SQLite C API (Drop-In)

Because BDB SQL implements the SQLite 3 API, application code uses the familiar functions — just link against `libdb_sql`:

```c
#include <dbsql.h>     /* or sqlite3.h with the compat build */
#include <stdio.h>

int main(void) {
    sqlite3 *db;
    char *errmsg = NULL;

    if (sqlite3_open("mydata.db", &db) != SQLITE_OK) {
        fprintf(stderr, "open: %s\n", sqlite3_errmsg(db));
        return 1;
    }

    sqlite3_exec(db,
        "CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT);",
        NULL, NULL, &errmsg);

    /* Prepared statement with bound parameters. */
    sqlite3_stmt *stmt;
    sqlite3_prepare_v2(db,
        "INSERT OR REPLACE INTO kv(k,v) VALUES(?,?);", -1, &stmt, NULL);
    sqlite3_bind_text(stmt, 1, "fruit", -1, SQLITE_STATIC);
    sqlite3_bind_text(stmt, 2, "apple", -1, SQLITE_STATIC);
    sqlite3_step(stmt);
    sqlite3_finalize(stmt);

    /* Query. */
    sqlite3_prepare_v2(db, "SELECT v FROM kv WHERE k=?;", -1, &stmt, NULL);
    sqlite3_bind_text(stmt, 1, "fruit", -1, SQLITE_STATIC);
    if (sqlite3_step(stmt) == SQLITE_ROW)
        printf("%s\n", sqlite3_column_text(stmt, 0));   /* apple */
    sqlite3_finalize(stmt);

    sqlite3_close(db);
    return 0;
}
```

Compile:

```bash
cc app.c -I/opt/bdb/include -L/opt/bdb/lib -ldb_sql-18.1 -o app
```

### Configuring with `DB_CONFIG`

Because the database is a BDB environment, you can tune the underlying engine with a **`DB_CONFIG`** file placed in the environment (journal) directory — the same directives as the native library:

```text
# mydata.db-journal/DB_CONFIG
set_cachesize   0 268435456 1
set_lk_max_locks    20000
set_lk_max_objects  20000
set_flags       DB_TXN_NOSYNC      # relax durability for speed (if acceptable)
```

This is a major advantage over stock SQLite: you can size the **cache**, raise **lock limits**, and adjust **durability** without touching SQL.

### PRAGMAs and BDB-Specific Tuning

BDB SQL honors many SQLite **PRAGMAs** and adds engine-specific behavior:

```sql
PRAGMA journal_mode;          -- BDB uses its own WAL-style logging
PRAGMA cache_size = 200000;   -- pages of cache (also settable via DB_CONFIG)
PRAGMA page_size = 8192;      -- B-tree page size (set before first table)
PRAGMA synchronous = NORMAL;  -- maps onto BDB durability behavior
PRAGMA multiversion = ON;     -- enable MVCC/snapshot isolation
```

### Concurrency: A Key Advantage

Stock SQLite serializes writers at the **database level** (or, with WAL mode, allows one writer + many readers). BDB SQL uses Berkeley DB's **page-level locking** and **MVCC**, allowing **finer-grained concurrency** — multiple writers touching different pages can proceed in parallel, which can substantially improve multi-threaded/multi-process write throughput.

### Differences from Stock SQLite

| Aspect | Stock SQLite | BDB SQL |
|--------|--------------|---------|
| Storage engine | SQLite Btree | Berkeley DB Btree |
| Concurrency | DB-level writer lock (1 writer) | Page-level locking + MVCC (multiple writers) |
| On-disk layout | single file | DB file + `*-journal/` environment directory |
| Replication | none built-in | Berkeley DB **HA** replication available |
| Engine tuning | PRAGMAs only | PRAGMAs **+ `DB_CONFIG`** |
| Hot backup | file copy / backup API | `db_hotbackup` + SQLite backup API |
| License | public domain | **AGPLv3** (or commercial) |

### Key Takeaways

- BDB SQL layers the **SQLite 3 SQL engine** over Berkeley DB storage; build it with **`--enable-sql`** to get **`libdb_sql`** and the **`dbsql`** shell.
- It is **API-compatible** with SQLite 3 (`sqlite3_open`, prepared statements, PRAGMAs); **`--enable-sql_compat`** adds a drop-in `libsqlite3`/`sqlite3` — risky on systems that use stock SQLite (e.g., macOS).
- A BDB SQL database is a **Berkeley DB environment** (note the `*-journal/` directory); back both up together and tune via **`DB_CONFIG`**.
- Its main edge over stock SQLite is **finer-grained concurrency** (page-level locking + MVCC) and access to **BDB replication and hot backup**.
- It is governed by the **AGPLv3** license like the rest of Berkeley DB.
