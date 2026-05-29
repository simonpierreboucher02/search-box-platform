# PostgreSQL
## Monitoring and Observability

Maintaining a healthy production PostgreSQL cluster requires comprehensive monitoring of database metrics, query execution statistics, and system logs [1]. This document outlines the key tools and views required for database observability.

### Query Profiling with `pg_stat_statements`

The **`pg_stat_statements`** extension is the single most important tool for identifying slow, resource-intensive, or inefficient queries [2]. It records execution statistics for all SQL statements executed on the server, grouping identical queries that differ only in literal values [2].

```sql
-- Enable the extension in postgresql.conf
# shared_preload_libraries = 'pg_stat_statements'

-- Query the top 5 queries by total execution time
SELECT query, 
       calls, 
       total_exec_time / 1000 AS total_seconds, 
       mean_exec_time AS mean_ms, 
       shared_blks_hit AS hits, 
       shared_blks_read AS reads
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 5;
```

#### Key Metrics to Track:
* **`calls`:** The number of times the query was executed. A query with a low individual runtime can still degrade database performance if it is called millions of times.
* **`mean_exec_time`:** The average execution time of the query in milliseconds.
* **`shared_blks_hit` vs. `shared_blks_read`:** The ratio of pages found in memory versus pages read from disk. If `shared_blks_read` is high, the query is performing heavy physical I/O and would benefit from indexing or increased `shared_buffers`.

### System Activity Views

PostgreSQL provides several built-in system views to monitor active sessions, locks, and replication lag in real-time.

#### 1. Active Sessions (`pg_stat_activity`)
Displays information about all active backend processes, including the executing query, client IP address, and transaction start time [1].
```sql
-- Find queries that have been running for more than 5 minutes
SELECT pid, age(clock_timestamp(), query_start) AS duration, usename, query
FROM pg_stat_activity
WHERE state != 'idle' AND age(clock_timestamp(), query_start) > interval '5 minutes';
```

#### 2. Lock Contention and Blocked Queries
When queries are blocked waiting for locks, identify the blocking and blocked sessions:
```sql
SELECT blocked_locks.pid     AS blocked_pid,
       blocked_activity.usename  AS blocked_user,
       blocking_locks.pid    AS blocking_pid,
       blocking_activity.usename AS blocking_user,
       blocked_activity.query    AS blocked_statement,
       blocking_activity.query   AS blocking_statement
FROM  pg_catalog.pg_locks         blocked_locks
JOIN pg_catalog.pg_stat_activity blocked_activity ON blocked_activity.pid = blocked_locks.pid
JOIN pg_catalog.pg_locks         blocking_locks 
    ON blocking_locks.locktype = blocked_locks.locktype
    AND blocking_locks.database IS NOT DISTINCT FROM blocked_locks.database
    AND blocking_locks.relation IS NOT DISTINCT FROM blocked_locks.relation
    AND blocking_locks.page IS NOT DISTINCT FROM blocked_locks.page
    AND blocking_locks.tuple IS NOT DISTINCT FROM blocked_locks.tuple
    AND blocking_locks.virtualxid IS NOT DISTINCT FROM blocked_locks.virtualxid
    AND blocking_locks.transactionid IS NOT DISTINCT FROM blocked_locks.transactionid
    AND blocking_locks.classid IS NOT DISTINCT FROM blocked_locks.classid
    AND blocking_locks.objid IS NOT DISTINCT FROM blocked_locks.objid
    AND blocking_locks.objsubid IS NOT DISTINCT FROM blocked_locks.objsubid
    AND blocking_locks.pid != blocked_locks.pid
JOIN pg_catalog.pg_stat_activity blocking_activity ON blocking_activity.pid = blocking_locks.pid
WHERE NOT blocked_locks.granted;
```

### Log Analysis with pgBadger

While system views provide real-time metrics, analyzing historical database logs is essential for long-term trend analysis. **pgBadger** is a high-performance, open-source PostgreSQL log analyzer written in Perl [3]. It parses PostgreSQL log files and generates detailed HTML reports showing slow queries, temporary file creation, lock wait times, and checkpoint statistics [3].

To configure PostgreSQL for pgBadger:
```ini
# In postgresql.conf
logging_collector = on
log_destination = 'stderr'
log_line_prefix = '%m [%p] %q%u@%d '
log_min_duration_statement = 250 # Log any query taking longer than 250ms
log_checkpoints = on
log_connections = on
log_disconnections = on
log_lock_waits = on
log_temp_files = 0
```

---

### References

* [1] [PostgreSQL: Documentation: Monitoring Database Activity](https://www.postgresql.org/docs/current/monitoring.html)
* [2] [Identify PostgreSQL slow queries with pg_stat_statements - Aiven](https://aiven.io/docs/products/postgresql/howto/identify-pg-slow-queries)
* [3] [PostgreSQL 17 Log Analysis Made Easy: Complete Guide to pgBadger - Medium](https://medium.com/@jramcloud1/postgresql-17-log-analysis-made-easy-complete-guide-to-setting-up-and-using-pgbadger-befb8e453433)
