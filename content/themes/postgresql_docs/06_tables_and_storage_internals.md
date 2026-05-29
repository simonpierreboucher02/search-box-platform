# PostgreSQL
## Tables and Storage Internals

Understanding how tables are physically stored and structured on disk is essential for effective performance tuning, vacuum management, and space optimization. PostgreSQL stores all data in fixed-size blocks, utilizing specific page and tuple header layouts to manage concurrency and storage efficiency [1] [2].

### Physical File Layout and the Heap

In PostgreSQL, a table is physically represented as a **Heap File** [1] [2]. The term "heap" indicates that the rows (tuples) are stored in no particular physical order; they are inserted wherever there is available free space within the table's physical pages [1] [2].

A table is identified internally by its `relfilenode` OID [1] [2]. The data files are stored in the database's subdirectory under `$PGDATA/base/[database_oid]/[relfilenode]` [1] [2]. If a table exceeds 1GB in size, PostgreSQL automatically splits it into multiple 1GB segment files (e.g., `relfilenode`, `relfilenode.1`, `relfilenode.2`) to avoid filesystem file-size limitations [1] [2].

### Page Layout (8KB Blocks)

All data files are divided into physical pages of a fixed size, which is **8KB** (8192 bytes) by default [1] [2]. This page size is set at compilation time. The internal layout of an 8KB page is structured as follows:

```
+-----------------------------------------------------------------------+
|  PageHeaderData (24 bytes)                                            |
|  Contains LSN, checksum, flags, and pointers to free space            |
+-----------------------------------------------------------------------+
|  ItemId Array (Line Pointers / Pointers to Tuples)                    |
|  [ ItemId 1 ] [ ItemId 2 ] [ ItemId 3 ] ...                           |
|  (Grows downward)                                                     |
+-----------------------------------------------------------------------+
|                                                                       |
|                     ... FREE SPACE ...                                |
|                                                                       |
+-----------------------------------------------------------------------+
|  Tuples (Actual Row Data)                                             |
|  ... [ Tuple 3 ] [ Tuple 2 ] [ Tuple 1 ]                              |
|  (Grows upward)                                                       |
+-----------------------------------------------------------------------+
|  Special Space (Index-specific data, e.g., B-tree right links)        |
+-----------------------------------------------------------------------+
```

#### 1. PageHeaderData (24 bytes)
Contains critical metadata about the page:
* **`pd_lsn`:** The Log Sequence Number (LSN) of the last WAL record that modified this page [1] [2]. This is used for Write-Ahead Logging and crash recovery.
* **`pd_checksum`:** Page checksum (if enabled during cluster initialization) [1] [2].
* **`pd_lower`:** Byte offset pointing to the start of free space (end of the ItemId array) [1] [2].
* **`pd_upper`:** Byte offset pointing to the end of free space (start of the youngest tuple) [1] [2].

#### 2. ItemId Array (Line Pointers)
An array of 4-byte pointers (`ItemIdData`) that point to the actual physical location of tuples within the page [1] [2]. The ItemId array grows downward from the top of the page, while the actual tuples grow upward from the bottom [1] [2]. A tuple's logical address (the `ctid`) consists of the page number and the index of its ItemId (e.g., `(0, 1)` represents the first line pointer on page 0) [1] [2].

### Tuple Header and Row Layout

Each row (tuple) in a heap page consists of a **Tuple Header** followed by the actual user data columns [1] [2]. The tuple header (`HeapTupleHeaderData`) is 23 bytes minimum and contains vital metadata used for Multi-Version Concurrency Control (MVCC) and null tracking [1] [2].

```
+-----------------------------------------------------------------------+
|  HeapTupleHeaderData                                                  |
|  t_xmin (4B) | t_xmax (4B) | t_cid (4B) | t_ctid (6B) | t_infomask(2B)|
+-----------------------------------------------------------------------+
|  Null Bitmap (Optional, variable size based on column count)          |
+-----------------------------------------------------------------------+
|  User Data Columns (Data values aligned to CPU boundaries)            |
+-----------------------------------------------------------------------+
```

* **`t_xmin`:** The Transaction ID (XID) of the transaction that inserted this tuple [1] [2].
* **`t_xmax`:** The Transaction ID of the transaction that deleted or updated this tuple [1] [2]. For active, non-deleted tuples, `t_xmax` is set to `0` [1] [2].
* **`t_cid`:** Command Identifier, tracking which statement within a single transaction performed the insert or delete.
* **`t_ctid`:** Physical pointer to the current version of the tuple [1] [2]. If the row is updated, `t_ctid` of the old tuple points to the new version of the tuple (which may reside on a different page), forming an update chain [1] [2].
* **`t_infomask`:** Bit flags describing the status of the tuple (e.g., whether xmin/xmax have been committed or aborted, whether a null bitmap is present).

### TOAST (The Oversized-Attribute Storage Technique)

Because PostgreSQL pages are a fixed 8KB, and tuples cannot span across multiple pages, the maximum size of a single tuple is limited to slightly less than 8KB [1] [2]. To store large values (such as long text, JSON documents, or binary blobs) without violating this page boundary, PostgreSQL uses **TOAST** [1] [2].

When a tuple exceeds the threshold (typically **2KB**), PostgreSQL triggers TOAST processing for variable-length columns [1] [2]:
1. **Compression:** The database attempts to compress the large value using LZ4 or pglz compression [1] [2].
2. **Out-of-Line Storage:** If the compressed value still exceeds the threshold, it is split into chunks (usually 2KB each) and stored in a separate, dedicated physical table called the **TOAST Table** [1] [2].
3. **Pointer Insertion:** The original column in the main table is replaced with a 18-byte **TOAST Pointer** containing the OID of the TOAST table and the chunk identifiers [1] [2].

This out-of-line storage mechanism ensures that the main heap pages remain compact, keeping query scans fast for queries that do not access the large TOASTed columns.

---

### References

* [1] [PostgreSQL Architecture - Bright DBA](https://www.br8dba.com/postgresql-architecture/)
* [2] [Understanding the PostgreSQL Architecture - Severalnines](https://severalnines.com/blog/understanding-postgresql-architecture/)
