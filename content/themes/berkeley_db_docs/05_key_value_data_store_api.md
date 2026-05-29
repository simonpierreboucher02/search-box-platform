# Berkeley DB
## 5. The Key-Value Data Store API: CRUD and Cursors

This chapter is the practical core: how to **create, read, update, and delete** key/value pairs, how to use **cursors** for iteration and range queries, how **duplicates** and **secondary indexes** work, and the central role of the **`DBT`** structure.

### The `DBT` — Berkeley DB's Data Container

Every key and every value is passed through a **`DBT`** ("Data Base Thang") structure. A `DBT` is a length-prefixed byte buffer; Berkeley DB never interprets its contents.

```c
typedef struct {
    void    *data;   /* pointer to the bytes        */
    u_int32_t size;  /* length of the data in bytes */
    u_int32_t ulen;  /* user buffer length (for DB_DBT_USERMEM) */
    u_int32_t flags; /* DB_DBT_MALLOC, DB_DBT_USERMEM, ...      */
    /* ... other fields ... */
} DBT;
```

**Always `memset` a `DBT` to zero before use.** Common memory-management flags:

| Flag | Behavior on `get` |
|------|-------------------|
| (none) | Data points into Berkeley DB-owned memory; valid until the next call on the handle. |
| `DB_DBT_MALLOC` | Berkeley DB allocates a buffer with `malloc`; **you must `free` it**. |
| `DB_DBT_REALLOC` | Like MALLOC but reuses/grows your buffer across calls. |
| `DB_DBT_USERMEM` | You supply `data` and `ulen`; Berkeley DB fills it (errors with `DB_BUFFER_SMALL` if too small). |

### Create / Update — `DB->put`

```c
DBT key, data;
memset(&key, 0, sizeof key);
memset(&data, 0, sizeof data);

key.data  = "user:42";  key.size  = 7;
data.data = "Ada";      data.size = 3;

int ret = dbp->put(dbp, txn, &key, &data, 0);   /* overwrite if exists */
```

Useful `put` flags:

| Flag | Effect |
|------|--------|
| `0` | Insert or **overwrite** the existing value. |
| `DB_NOOVERWRITE` | Insert only if key absent; returns `DB_KEYEXIST` otherwise. |
| `DB_APPEND` | (Queue/Recno) append and return the new record number. |
| `DB_OVERWRITE_DUP` | Allow re-putting an identical duplicate without error. |

### Read — `DB->get`

```c
memset(&data, 0, sizeof data);
data.flags = DB_DBT_MALLOC;

ret = dbp->get(dbp, txn, &key, &data, 0);
if (ret == 0) {
    printf("%.*s\n", (int)data.size, (char *)data.data);
    free(data.data);                 /* because of DB_DBT_MALLOC */
} else if (ret == DB_NOTFOUND) {
    printf("no such key\n");
}
```

### Delete — `DB->del`

```c
ret = dbp->del(dbp, txn, &key, 0);
if (ret == DB_NOTFOUND) printf("key was not present\n");
```

### Existence test and bulk — `DB->exists`

```c
ret = dbp->exists(dbp, txn, &key, 0);   /* 0 = present, DB_NOTFOUND = absent */
```

### Cursors — Iteration and Range Queries

A **cursor** maintains a position within a database, enabling sequential traversal, range scans, and duplicate navigation.

```c
DBC *cursorp;
dbp->cursor(dbp, txn, &cursorp, 0);

DBT k, v;
memset(&k, 0, sizeof k);
memset(&v, 0, sizeof v);

/* Iterate all records in (Btree) sorted order. */
while ((ret = cursorp->get(cursorp, &k, &v, DB_NEXT)) == 0) {
    printf("%.*s = %.*s\n",
           (int)k.size, (char *)k.data,
           (int)v.size, (char *)v.data);
}
if (ret != DB_NOTFOUND)
    dbp->err(dbp, ret, "cursor scan");

cursorp->close(cursorp);
```

Key cursor **positioning flags** (`DBC->get`):

| Flag | Position |
|------|----------|
| `DB_FIRST` / `DB_LAST` | First / last record. |
| `DB_NEXT` / `DB_PREV` | Next / previous record. |
| `DB_SET` | Exact key match. |
| `DB_SET_RANGE` | First key **>=** the supplied key (range start). |
| `DB_GET_BOTH` | Exact key **and** data match (for duplicates). |
| `DB_NEXT_DUP` | Next duplicate of the current key. |
| `DB_NEXT_NODUP` | Next distinct key, skipping duplicates. |

#### Range Scan Example (Btree)

```c
/* Scan keys from "user:100" up to "user:200". */
k.data = "user:100"; k.size = 8;
ret = cursorp->get(cursorp, &k, &v, DB_SET_RANGE);   /* first >= start */
while (ret == 0) {
    if (memcmp(k.data, "user:200", 8) > 0) break;    /* past the end   */
    /* ... process k/v ... */
    ret = cursorp->get(cursorp, &k, &v, DB_NEXT);
}
```

#### Cursor Put and Delete

```c
cursorp->put(cursorp, &k, &v, DB_CURRENT);  /* update record at cursor   */
cursorp->del(cursorp, 0);                   /* delete record at cursor   */
cursorp->put(cursorp, &k, &v, DB_KEYFIRST); /* insert before duplicates  */
```

### Duplicate Keys

Btree and Hash support multiple data items per key:

- **`DB_DUP`** — allow unsorted duplicates.
- **`DB_DUPSORT`** — allow **sorted** duplicates (also enables `DB_GET_BOTH`).

```c
dbp->set_flags(dbp, DB_DUP | DB_DUPSORT);   /* set BEFORE open */
dbp->open(dbp, NULL, "tags.db", NULL, DB_BTREE, DB_CREATE, 0664);

/* Count duplicates at the current cursor position. */
db_recno_t count;
cursorp->count(cursorp, &count, 0);
```

### Secondary Indexes

Berkeley DB can maintain a **secondary database** as an index into a **primary** one. You supply a callback that extracts the secondary key from a primary record; the library keeps the index in sync automatically.

```c
/* Extract a secondary key (e.g., last name) from the primary data. */
int getname(DB *sec, const DBT *pkey, const DBT *pdata, DBT *skey) {
    memset(skey, 0, sizeof(DBT));
    skey->data = /* point into pdata at the name field */;
    skey->size = /* length of the name field */;
    return 0;   /* return DB_DONOTINDEX to skip this record */
}

dbp->associate(primary, txn, secondary, getname, DB_CREATE);

/* A pget on the secondary returns the PRIMARY key + data. */
DBT skey, pkey, pdata;
secondary->pget(secondary, txn, &skey, &pkey, &pdata, 0);
```

### The Same Operations in Python

```python
from berkeleydb import db

dbp = db.DB()
dbp.open("kv.db", dbtype=db.DB_BTREE, flags=db.DB_CREATE)

dbp.put(b"user:42", b"Ada")          # create / update
print(dbp.get(b"user:42"))           # b'Ada'   (read)
dbp.delete(b"user:42")               # delete

# Cursor iteration
cur = dbp.cursor()
rec = cur.first()
while rec:
    key, value = rec
    print(key, value)
    rec = cur.next()
cur.close()
dbp.close()
```

### Bulk Operations

For throughput, Berkeley DB supports **bulk get** (`DB_MULTIPLE` / `DB_MULTIPLE_KEY`) which returns many pairs in one call using the `DB_MULTIPLE_*` iteration macros, dramatically reducing per-record API overhead during large scans.

### Key Takeaways

- Keys and values are **`DBT`** byte buffers — **zero them before use** and choose the right memory flag (`DB_DBT_MALLOC`, `DB_DBT_USERMEM`).
- CRUD maps to **`put`** (with `DB_NOOVERWRITE` for insert-only), **`get`**, **`del`**, and **`exists`**; absence is signaled by **`DB_NOTFOUND`**.
- **Cursors** drive iteration, range scans (**`DB_SET_RANGE`**), in-place updates (`DB_CURRENT`), and duplicate navigation (`DB_NEXT_DUP`).
- **Duplicates** require `DB_DUP`/`DB_DUPSORT` set **before** open; **secondary indexes** are kept current via **`associate`** + a key-extractor callback and queried with **`pget`**.
- Use **bulk** retrieval (`DB_MULTIPLE`) to cut API overhead on large scans.
