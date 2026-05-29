# Amazon Redshift
## 7. Performance Tuning and Workload Management (WLM)

### A Tuning Mental Model

Most Redshift performance problems trace back to a few causes:

1. **Excess data movement** — bad distribution causes redistribution/broadcast.
2. **Excess I/O** — missing/wrong sort keys defeat zone-map block skipping.
3. **Stale statistics** — the optimizer chooses poor plans.
4. **Bloat** — unsorted/deleted rows from heavy DML slow scans.
5. **Queueing/contention** — too many heavy queries competing for memory/slots.

Chapters 4–6 cover distribution, sort keys, and plans; this chapter focuses on
**workload management, concurrency, and maintenance**.

### Workload Management (WLM) Overview

**WLM** controls how queries are queued and how memory and concurrency are
allocated. Two modes exist:

- **Automatic WLM (recommended)** — Redshift dynamically sets concurrency and
  memory per query based on its resource needs. Heavy queries lower
  concurrency; light queries raise it. ML-driven ("Auto-WLM") prediction
  decides slot/memory allocation.
- **Manual WLM** — you define fixed queues with explicit concurrency and
  memory percentages. Use only when you must guarantee isolation that auto WLM
  cannot.

> On **Redshift Serverless**, there is no WLM to configure; capacity and
> concurrency are handled automatically. WLM applies to **provisioned**
> clusters.

### Configuring Automatic WLM with Query Priorities

Automatic WLM uses **query queues** mainly to assign **priorities** and route
users/groups, while Redshift manages concurrency and memory.

```json
[
  {
    "query_group": [],
    "user_group": ["etl_team"],
    "name": "etl",
    "priority": "high",
    "queue_type": "auto",
    "concurrency_scaling": "auto"
  },
  {
    "query_group": [],
    "user_group": ["bi_team"],
    "name": "dashboards",
    "priority": "normal",
    "queue_type": "auto",
    "concurrency_scaling": "auto"
  },
  {
    "name": "default",
    "priority": "low",
    "queue_type": "auto",
    "auto_wlm": true
  }
]
```

Apply via a **parameter group** (`wlm_json_configuration`) on the cluster.
Priorities are `lowest | low | normal | high | highest | critical`.

### Routing Queries to Queues

```sql
-- Route subsequent queries in this session to a labeled group
SET query_group TO 'etl';

SELECT ...;   -- runs under the etl queue's priority

RESET query_group;
```

### Concurrency Scaling

**Concurrency scaling** automatically adds transient cluster capacity during
spikes so concurrent users get **consistent performance**, then removes it when
demand drops. With automatic WLM it can serve bursts of **read and write**
queries. You earn free credits and pay only for active burst time beyond them.

```sql
-- Enable per queue in WLM JSON: "concurrency_scaling": "auto"
-- Monitor usage
SELECT * FROM svcs_concurrency_scaling_usage ORDER BY start_time DESC;
```

### Short Query Acceleration (SQA)

**SQA** routes short, fast queries to a dedicated lane so they are not stuck
behind long-running queries, improving dashboard responsiveness. With automatic
WLM this behavior is managed for you.

### Query Monitoring Rules (QMR)

**QMR** let you set guardrails that act when a query exceeds a metric — log it,
hop it to another queue, or abort it.

```json
{
  "name": "long_running_guard",
  "rules": [
    {
      "rule_name": "abort_runaway",
      "predicate": [
        { "metric_name": "query_execution_time", "operator": ">", "value": 3600 }
      ],
      "action": "abort"
    },
    {
      "rule_name": "log_high_scan",
      "predicate": [
        { "metric_name": "scan_row_count", "operator": ">", "value": 1000000000 }
      ],
      "action": "log"
    }
  ]
}
```

Useful metrics include `query_execution_time`, `query_cpu_time`,
`scan_row_count`, `query_blocks_read`, `return_row_count`, `nested_loop_join_count`.

### Diagnosing Slow Queries

```sql
-- Recently completed queries and durations (system views)
SELECT query_id, status, elapsed_time/1000000.0 AS sec, query_text
FROM sys_query_history
ORDER BY start_time DESC LIMIT 20;

-- Detailed per-step execution for one query
SELECT * FROM sys_query_detail WHERE query_id = 123456 ORDER BY step_id;

-- Queries that spilled to disk (memory pressure)
SELECT query, MAX(blocks_to_disk) AS spill
FROM svl_query_summary GROUP BY query
HAVING MAX(blocks_to_disk) > 0 ORDER BY spill DESC;
```

Look for: disk **spills** (insufficient memory), large **redistribution**
steps, **nested-loop joins**, and big sequential scans (missing sort keys).

### Statistics and Maintenance

```sql
-- Refresh stats so the planner estimates row counts correctly
ANALYZE fact_orders;

-- Find tables that are unsorted/bloated
SELECT "table", unsorted, stats_off, tbl_rows
FROM svv_table_info
WHERE unsorted > 10 OR stats_off > 10
ORDER BY unsorted DESC;

-- Reclaim space and re-sort
VACUUM fact_orders;            -- or VACUUM SORT ONLY / DELETE ONLY / REINDEX
```

Modern Redshift runs **Auto VACUUM**, **Auto ANALYZE**, **Automatic Table
Optimization**, and **automatic materialized-view** maintenance in the
background; manual runs are mainly for large batch operations.

### Practical Tuning Checklist

| Symptom                         | Likely cause                  | Fix                                          |
|---------------------------------|-------------------------------|----------------------------------------------|
| `DS_BCAST_INNER` on big tables  | Wrong/missing DISTKEY         | Colocate join keys; or `ALL` for small dims  |
| Full-table scans on range query | No leading date sort key      | Add `SORTKEY`/`AUTO`; lead with filter column|
| Disk spill (`blocks_to_disk>0`) | Query memory too small        | Raise priority; reduce data; better joins    |
| Plan picks bad join order       | Stale statistics              | `ANALYZE` / rely on Auto ANALYZE             |
| Slow scans over time            | Bloat from DML                | `VACUUM`; rely on Auto VACUUM                |
| Dashboards stall behind ETL     | Queue contention              | Separate queues/priorities; concurrency scale|

### Memory and Spill Avoidance

- Reduce intermediate result sizes: filter early, project only needed columns.
- Avoid `SELECT *`; columnar I/O grows with column count.
- Prefer **hash/merge joins** with good distribution over **nested loops**.
- Use **materialized views** to precompute expensive aggregations.

### Key Takeaways

- Prefer **Automatic WLM** with **query priorities** and **concurrency
  scaling**; use manual WLM only for strict isolation needs. Serverless needs
  no WLM.
- Protect the system with **Query Monitoring Rules** (log/hop/abort runaways)
  and benefit from **SQA** for short queries.
- Diagnose with **`sys_query_history`/`sys_query_detail`** and watch for
  **disk spills, redistribution, and nested loops**.
- Keep **statistics fresh** and **bloat low** via `ANALYZE`/`VACUUM` (largely
  automated by Auto maintenance and ATO).
- Most wins come from **good distribution + sort keys + fresh stats**, then
  workload isolation and concurrency scaling.
