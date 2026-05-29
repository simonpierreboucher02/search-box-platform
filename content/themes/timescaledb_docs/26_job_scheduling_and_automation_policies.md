# TimescaleDB
## 26. Job Scheduling and Automation Policies

### The User-Programmable Job Scheduler

TimescaleDB includes a **background job scheduler** built on PostgreSQL background workers. Every built-in policy (compression, retention, continuous-aggregate refresh, reorder, tiering) is implemented as a job, and you can register **custom jobs** that run any stored procedure on a schedule. This turns the database into a self-managing system.

### Built-in Policies Recap

| Policy function | What it schedules |
|-----------------|-------------------|
| `add_columnstore_policy` / `add_compression_policy` | Compress aging chunks |
| `add_retention_policy` | Drop aging chunks |
| `add_continuous_aggregate_policy` | Refresh rollups |
| `add_reorder_policy` | Cluster a chunk on an index |
| `add_tiering_policy` | Move chunks to object storage (Cloud) |

### Listing and Inspecting Jobs

```sql
SELECT job_id, application_name, proc_name,
       schedule_interval, next_start, scheduled
FROM timescaledb_information.jobs;

SELECT job_id, last_run_status, last_successful_finish,
       total_runs, total_successes, total_failures
FROM timescaledb_information.job_stats;
```

### Running and Controlling Jobs

```sql
CALL run_job(1001);                 -- run immediately
SELECT alter_job(1001, scheduled => false);   -- pause
SELECT alter_job(1001, scheduled => true);    -- resume
SELECT delete_job(1001);            -- remove
```

`alter_job` also changes the schedule, retries, and timeout:

```sql
SELECT alter_job(1001,
    schedule_interval => INTERVAL '30 minutes',
    max_retries       => 5,
    retry_period      => INTERVAL '5 minutes',
    max_runtime       => INTERVAL '10 minutes');
```

### Creating a Custom Job

A custom job is a procedure taking `(job_id INTEGER, config JSONB)`. Register it with `add_job`.

```sql
CREATE PROCEDURE purge_test_devices(job_id INT, config JSONB)
LANGUAGE plpgsql AS $$
DECLARE
    cutoff INTERVAL := (config->>'older_than')::INTERVAL;
BEGIN
    DELETE FROM readings
    WHERE device_id IN (SELECT id FROM devices WHERE model = 'TEST')
      AND time < now() - cutoff;
END;
$$;

SELECT add_job('purge_test_devices',
    schedule_interval => INTERVAL '1 day',
    config            => '{"older_than": "7 days"}');
```

### Configuring Worker Capacity

Jobs need workers. Size them so policies do not queue behind each other:

```ini
timescaledb.max_background_workers = 16
max_worker_processes = 32   # must cover background + parallel workers
```

If you add many hypertables each with several policies, raise `max_background_workers` accordingly.

### Scheduling and Fixed-Time Runs

Jobs run on an interval from a start point. Use `initial_start` to anchor runs (e.g., always at 02:00):

```sql
SELECT add_retention_policy('readings',
    drop_after        => INTERVAL '90 days',
    schedule_interval => INTERVAL '1 day',
    initial_start     => '2026-06-01 02:00:00+00');
```

### Error Handling and Monitoring

Jobs retry on failure per `max_retries`/`retry_period`. **Monitor `total_failures` and `last_run_status`**, a stuck compression or retention job silently leads to disk pressure or stale rollups. Alert when failures increase or a job has not succeeded recently.

```sql
SELECT job_id, proc_name, last_run_status, total_failures
FROM timescaledb_information.job_stats j
JOIN timescaledb_information.jobs USING (job_id)
WHERE last_run_status <> 'Success' OR total_failures > 0;
```

### Key Takeaways

- All policies are jobs on a shared background scheduler; you can also add custom jobs.
- Manage jobs with `add_job`, `alter_job`, `run_job`, `delete_job`, and `run_job` for ad hoc runs.
- Custom procedures take `(job_id, config JSONB)` and run on a schedule.
- Size `timescaledb.max_background_workers` to the number of policies/hypertables.
- Continuously monitor job failures, broken policies cause silent operational issues.
