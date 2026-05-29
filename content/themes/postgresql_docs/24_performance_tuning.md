# PostgreSQL
## Performance Tuning

Optimizing PostgreSQL performance involves a combination of memory allocation, Write-Ahead Log (WAL) tuning, and query optimization [1]. This document outlines key parameters and strategies for tuning PostgreSQL for high-throughput production workloads.

### Memory Allocation Tuning

PostgreSQL allocates memory for both global caching and individual query execution [1]. Tuning these values based on system RAM is critical [1].

```ini
# Primary data cache (typically 25% of system RAM)
shared_buffers = 16GB

# Local memory for sorts and joins (per-operation, start conservative)
work_mem = 64MB

# Memory for maintenance tasks like VACUUM and CREATE INDEX
maintenance_work_mem = 2GB

# Estimated size of the OS file cache (used by the planner, typically 50-75% of RAM)
effective_cache_size = 48GB
```

#### Tuning `work_mem` Safely:
Because `work_mem` is allocated *per sort or hash operation* within a query, setting it too high can easily exhaust system RAM under high concurrent connection loads [1]. If a query performs 4 joins that require hash tables, it can allocate $4 \times \text{work\_mem}$ concurrently.
* **Best Practice:** Keep the global `work_mem` conservative (e.g., 32MB–64MB) and raise it dynamically within specific batch sessions that require heavy sorting:
  ```sql
  SET work_mem = '1GB';
  CREATE TABLE sorted_data AS SELECT * FROM raw_data ORDER BY timestamp;
  RESET work_mem;
  ```

### Write-Ahead Log (WAL) and Checkpoint Tuning

The Write-Ahead Log (WAL) ensures data durability [1]. Tuning checkpoint parameters minimizes disk write spikes and optimizes I/O performance [1].

```ini
# Maximum distance between checkpoints (default 1GB, raise for write-heavy workloads)
max_wal_size = 16GB

# Minimum distance between checkpoints
min_wal_size = 2GB

# Target fraction of checkpoint interval to spread writes (0.0 to 1.0)
checkpoint_completion_target = 0.9

# Maximum time between automatic checkpoints
checkpoint_timeout = 15min
```

#### Spreading Checkpoint I/O:
During a checkpoint, all dirty data pages in `shared_buffers` must be flushed to disk [1]. To prevent severe I/O bottlenecks, setting `checkpoint_completion_target = 0.9` tells PostgreSQL to spread the disk writes across 90% of the `checkpoint_timeout` duration [1]. This ensures a smooth, continuous flow of writes rather than a massive, sudden write spike that degrades application performance [1].

### Connection Pooling (PgBouncer)

Because PostgreSQL forks a dedicated operating system process for each client connection, maintaining more than a few hundred active connections introduces severe process-scheduling overhead in the OS kernel [1].

To scale connections to thousands of clients, a lightweight connection pooler like **PgBouncer** must be deployed in front of PostgreSQL [2].

| Pool Mode | Description | Best Use Case |
| :--- | :--- | :--- |
| **Session Pooling** | Binds a server connection to the client for the entire duration of the client session. | Legacy applications that rely on persistent temporary tables or custom session variables. |
| **Transaction Pooling** | Binds a server connection to the client only for the duration of a single transaction. | High-throughput web applications with short, rapid transactions. Scales connections to thousands. |
| **Statement Pooling** | Binds a server connection for a single SQL statement. | Analytical workloads where transactions contain only a single query. (Multi-statement transactions are not allowed). |

---

### References

* [1] [Tuning Your PostgreSQL Database for Performance - Severalnines](https://severalnines.com/blog/tuning-your-postgresql-database-for-performance/)
* [2] [Database Connection Pooling: Best Practices and Tips - Chat2DB](https://chat2db.ai/resources/blog/database-connection-pooling)
