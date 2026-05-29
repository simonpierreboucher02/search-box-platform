# TimescaleDB
## 2. Architecture Overview

### TimescaleDB as a PostgreSQL Extension

TimescaleDB is loaded into PostgreSQL via `shared_preload_libraries` and `CREATE EXTENSION`. It hooks into the PostgreSQL planner, executor, and DDL machinery rather than replacing them. This means every standard component, WAL, MVCC, the buffer cache, autovacuum, replication, and the catalog, continues to work. TimescaleDB adds its own catalog tables (in the `_timescaledb_catalog` schema) and background workers.

```ini
# postgresql.conf
shared_preload_libraries = 'timescaledb'
```

```sql
CREATE EXTENSION IF NOT EXISTS timescaledb;
SELECT extversion FROM pg_extension WHERE extname = 'timescaledb';
```

### The Hypertable Abstraction

A **hypertable** is a logical table the application interacts with. Behind it sits a tree of **chunks**, each a regular PostgreSQL table holding a contiguous slice of data. When you query the hypertable, TimescaleDB's planner uses **chunk exclusion** (constraint exclusion on time ranges) to touch only the chunks that can contain matching rows.

```
            conditions (hypertable)
            /        |         \
   _hyper_1_1   _hyper_1_2   _hyper_1_3   ... (chunks)
   [day 1]      [day 2]      [day 3]
```

Chunks are stored in the internal `_timescaledb_internal` schema. You rarely touch them directly; instead you operate on the hypertable and TimescaleDB routes operations to the right chunks.

### Components

| Layer | Responsibility |
|-------|----------------|
| **Planner hooks** | Chunk exclusion, plan rewriting for compressed chunks, ChunkAppend node |
| **Executor nodes** | `ChunkAppend`, columnar scan for compressed data |
| **Catalog** | Tracks hypertables, dimensions, chunks, policies, jobs |
| **Background workers** | Run scheduled jobs (compression, retention, continuous aggregate refresh) |
| **Hypercore** | Hybrid row/columnar storage and compression engine |

### Background Job Scheduler

TimescaleDB ships a **job scheduler** built on PostgreSQL background workers. Policies (compression, retention, refresh, reorder) are implemented as scheduled jobs. You can also register custom jobs.

```sql
-- Inspect running jobs and their stats
SELECT job_id, application_name, schedule_interval, next_start
FROM timescaledb_information.jobs;

SELECT job_id, last_run_status, last_successful_finish, total_runs, total_failures
FROM timescaledb_information.job_stats;
```

Set the number of workers so background jobs do not starve:

```ini
timescaledb.max_background_workers = 16
max_worker_processes = 32   # must exceed background workers + parallel workers
```

### Storage Engine: Hypercore

**Hypercore** is TimescaleDB's hybrid storage engine. Newly inserted data lands in the **rowstore** (standard PostgreSQL heap, ideal for fast inserts and point lookups). Older chunks are converted to the **columnstore**, where data is stored in compressed, column-oriented batches optimized for analytical scans. A single hypertable can have hot rowstore chunks and cold columnstore chunks simultaneously.

### Query Lifecycle

1. A query against the hypertable enters the PostgreSQL planner.
2. TimescaleDB's planner hook prunes chunks via time predicates (chunk exclusion).
3. For columnstore chunks, a specialized scan decompresses only needed columns/batches.
4. Results from row and columnar chunks are combined by a `ChunkAppend` node.
5. Standard PostgreSQL aggregation, sorting, and joins finish the job.

### How It Differs From Plain Partitioning

PostgreSQL has declarative partitioning, but you must define partitions manually and it lacks time-series-aware planning, compression, and continuous aggregates. TimescaleDB **creates chunks automatically** as data arrives, supports multi-dimensional partitioning, and layers analytic features on top.

### Key Takeaways

- TimescaleDB is an extension that hooks into the existing PostgreSQL engine, not a fork.
- Hypertables are virtual; chunks are real child tables selected via chunk exclusion.
- Hypercore provides hybrid rowstore (hot) and columnstore (cold) storage.
- A background job scheduler powers compression, retention, and continuous-aggregate refresh.
- Everything benefits from PostgreSQL's reliability, MVCC, WAL, and replication.
