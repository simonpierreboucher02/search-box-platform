# PostgreSQL
## PostgreSQL Architecture

PostgreSQL utilizes a multi-process, client-server architecture built around a shared memory model [1] [2]. This design ensures high reliability, process isolation, and efficient resource utilization. Unlike multi-threaded database engines, PostgreSQL spawns a dedicated operating system process for each client connection, preventing a failure in one connection from destabilizing the entire database cluster [1].

### Process Model

The PostgreSQL process model consists of a master supervisor process, dedicated backend processes, and auxiliary background worker processes.

```
                  +-----------------------------------+
                  |        Postmaster (postgres)      |
                  +-----------------------------------+
                                    |
            +-----------------------+-----------------------+
            | (forks)                                       | (forks)
            v                                               v
+-----------------------+                       +-----------------------+
|  Backend Process #1   |                       |  Background Workers   |
| (Per-client session)  |                       | (Checkpointer, WAL    |
+-----------------------+                       |  Writer, Autovacuum)  |
            |                                   +-----------------------+
            +-----------------------+-----------------------+
                                    |
                                    v
                  +-----------------------------------+
                  |           Shared Memory           |
                  | (Shared Buffers, WAL Buffers,...) |
                  +-----------------------------------+
```

#### 1. Postmaster (postgres)
The parent process of the entire PostgreSQL cluster is the `postmaster` (binary named `postgres`) [1]. It listens on a designated TCP port (default `5432`) for incoming client connection requests. Upon receiving a connection, the `postmaster` performs client authentication (via `pg_hba.conf`), and then calls the operating system `fork()` system call to spawn a dedicated **Backend Process** [1]. The `postmaster` also monitors the health of all child processes and coordinates cluster recovery if a process crashes.

#### 2. Backend Processes
Each active client session is served by a dedicated backend process [1]. This process is responsible for parsing, planning, optimizing, and executing SQL statements received from the client, and returning the results. It has private memory (local memory) but also has access to the cluster's shared memory.

#### 3. Background Workers
Auxiliary processes perform essential maintenance and background operations:
* **Checkpointer:** Flushes dirty data pages from shared buffers to disk at regular intervals to reduce crash recovery time [1].
* **Background Writer (bgwriter):** Continuously writes small batches of dirty buffers to disk to ensure a steady supply of clean buffers for backend processes [1].
* **WAL Writer:** Periodically flushes WAL buffers to durable storage [1].
* **Autovacuum Launcher & Workers:** Automate the reclamation of storage by cleaning up dead tuples (bloat) and updating table statistics [1].
* **Archiver:** Copies completed WAL segments to a secure archive location when continuous archiving is enabled [1].
* **Stats Collector:** Gathers runtime statistics (e.g., table access counts, index usage) and exposes them via system views [1].

### Memory Architecture

PostgreSQL memory is strictly divided into **Shared Memory** (accessible by all processes) and **Local Memory** (private to each backend process) [1].

```
+-------------------------------------------------------------------------+
|                              SYSTEM RAM                                 |
+-------------------------------------------------------------------------+
|  SHARED MEMORY (All Processes)                                          |
|  +------------------+  +------------------+  +-----------------------+  |
|  |  Shared Buffers  |  |   WAL Buffers    |  |      Lock Table       |  |
|  |   (Data Cache)   |  |   (Redo Cache)   |  | (Concurrency Control) |  |
|  +------------------+  +------------------+  +-----------------------+  |
+-------------------------------------------------------------------------+
|  LOCAL MEMORY (Per-Backend Process)                                     |
|  +------------------+  +------------------+  +-----------------------+  |
|  |     work_mem     |  |maintenance_wk_mem|  |     temp_buffers      |  |
|  |  (Sorts & Joins) |  | (Vacuum & Index) |  | (Temporary Tables)    |  |
|  +------------------+  +------------------+  +-----------------------+  |
+-------------------------------------------------------------------------+
```

#### Shared Memory Area
* **Shared Buffers:** The primary data cache of the database. It caches 8KB data pages read from tables and indexes. Proper sizing of `shared_buffers` (typically 25% of system RAM) is critical for performance [1].
* **WAL Buffers:** Temporary storage for Write-Ahead Log (WAL) records before they are flushed to disk. It is automatically sized via `wal_buffers` [1].
* **Lock Space:** A shared hash table tracking all active locks (table, row, page, transaction) to detect conflicts and deadlocks [1].

#### Local Memory Area
* **work_mem:** The memory allocated for internal sort operations and hash tables (e.g., `ORDER BY`, `DISTINCT`, hash joins) [1]. It is allocated *per operation*, meaning a single query executing multiple joins and sorts can allocate several times `work_mem` concurrently [1].
* **maintenance_work_mem:** Memory used for database maintenance operations such as `VACUUM`, `CREATE INDEX`, and `ALTER TABLE` [1].
* **temp_buffers:** Memory used to cache temporary tables created within a session [1].

### Storage Architecture

PostgreSQL organizes data on disk in a structured directory hierarchy under the `$PGDATA` path [1].

| Directory/File | Description |
| :--- | :--- |
| `base/` | Subdirectories for each database, named after the database OID, containing table and index heap files [1]. |
| `global/` | Shared system catalog tables (e.g., `pg_database`, `pg_authid`) [1]. |
| `pg_wal/` | Write-Ahead Log (WAL) segment files (typically 16MB each) [1]. |
| `pg_tblspc/` | Symbolic links to user-defined tablespaces located outside `$PGDATA` [1]. |
| `postgresql.conf` | The primary server configuration file [1]. |
| `pg_hba.conf` | Client authentication configuration file [1]. |

All tables and indexes are split into physical files named after their `relfilenode` [1]. To prevent filesystem file-size limitations, PostgreSQL splits relation files into 1GB segments [1]. The data inside these files is organized into fixed-size **8KB pages** (blocks) [1].

---

### References

* [1] [PostgreSQL Architecture - Bright DBA](https://www.br8dba.com/postgresql-architecture/)
* [2] [Understanding the PostgreSQL Architecture - Severalnines](https://severalnines.com/blog/understanding-postgresql-architecture/)
