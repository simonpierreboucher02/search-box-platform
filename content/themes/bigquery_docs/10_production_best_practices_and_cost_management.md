# Google BigQuery
## 10. Production Best Practices & Cost Management

### From Prototype to Production

Running BigQuery well in production is about three disciplines working together: **cost control**, **performance & reliability**, and **operational governance**. This chapter consolidates the practices that keep a BigQuery deployment fast, predictable, and affordable at scale.

### Cost Management

BigQuery's cost levers are **bytes scanned** (on-demand) and **slot-time** (capacity), plus **storage**. Control them deliberately.

#### Control bytes scanned
- **Never `SELECT *`** on wide tables — name only the columns you need (columnar storage means unread columns cost nothing).
- **Partition and cluster** large tables, and always **filter on those keys**.
- Enforce **`require_partition_filter = TRUE`** so no one accidentally full-scans.
- Use **`--dry_run`** to estimate cost before running.
- Use **`APPROX_*`** functions for huge-cardinality aggregations.

```sql
ALTER TABLE `my-analytics-prod.sales.orders_part`
SET OPTIONS (require_partition_filter = TRUE);
```

#### Set hard cost guardrails
- **Maximum bytes billed** per query (fails the query if it would exceed the limit):

```bash
bq query --use_legacy_sql=false --maximum_bytes_billed=10737418240 'SELECT ...'
```

- **Custom quotas**: cap per-user and per-project daily query bytes in the Cloud Console (Quotas page) so a single team cannot blow the budget.
- **Budgets & alerts**: set Cloud Billing budgets with email/Pub-Sub alerts at 50/90/100% thresholds.

#### Choose the right pricing model
- **On-demand** (~$6.25/TiB scanned, first 1 TiB/month free): spiky or low/moderate usage.
- **Capacity / Editions** (per slot-hour): predictable, high usage. If sustained consumption is consistently **>~100 slots**, capacity with **commitments** is usually cheaper. A 3-year Enterprise commitment saves ~37% vs. pay-as-you-go.
- Use **reservations with autoscaling**: baseline + max slots, baseline 0 for fully elastic. Assign reservations to different teams/projects to isolate workloads.

#### Manage storage cost
- **Long-term storage** is automatic: any table/partition untouched for **90 days** drops to ~half the active-storage price — no action needed.
- Set **table or partition expiration** to auto-delete transient data:

```sql
-- Auto-expire partitions older than 90 days
ALTER TABLE `my-analytics-prod.sales.orders_part`
SET OPTIONS (partition_expiration_days = 90);
```

- Consider the **physical (compressed) storage** billing model where it lowers cost vs. logical bytes.
- Drop unused tables; prefer **table clones/snapshots** over full copies (they share storage).

### Performance & Reliability

- **Materialized views** for repeated aggregations — incrementally refreshed, transparently used by the optimizer.
- **BI Engine** — an in-memory acceleration layer that delivers sub-second responses for dashboards (Looker, Looker Studio, Tableau). Reserve BI Engine capacity for hot tables.
- **Inspect execution plans** (Console → Execution Details) to find skew, oversized shuffles, and slow stages.
- **Order joins large-to-small**; filter before joining.
- **Avoid tiny streaming inserts** when batch loads suffice; batch loading is free and avoids the streaming buffer.
- **Slot estimation:** monitor `INFORMATION_SCHEMA.JOBS` for slot-ms and bytes to right-size reservations.

```sql
-- Top 20 most expensive queries in the last 7 days
SELECT
  user_email,
  job_id,
  total_bytes_processed / POW(1024, 4)        AS tib_processed,
  total_slot_ms / 1000                          AS slot_seconds,
  TIMESTAMP_DIFF(end_time, start_time, SECOND)  AS runtime_s,
  query
FROM `my-analytics-prod`.`region-us`.INFORMATION_SCHEMA.JOBS
WHERE creation_time > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 7 DAY)
  AND job_type = 'QUERY'
  AND statement_type != 'SCRIPT'
ORDER BY total_bytes_processed DESC
LIMIT 20;
```

`INFORMATION_SCHEMA` is the backbone of BigQuery observability — use the `JOBS`, `JOBS_BY_PROJECT`, `RESERVATIONS`, and `TABLE_STORAGE` views for monitoring and chargeback.

### Data Modeling for Production

- **Denormalize** with nested/repeated fields rather than star schemas where it reduces joins.
- Use **`NUMERIC` for money**, **`TIMESTAMP` for absolute time**.
- Separate **raw → staging → curated** datasets (a medallion-style layering) so reprocessing is safe and lineage is clear.
- Use **`MERGE`** for idempotent upserts in incremental pipelines.

### Orchestration & DataOps

- **Scheduled queries** for recurring transforms (built into BigQuery), or **Dataform** for SQL-based, versioned, dependency-aware ELT pipelines with testing.
- **Cloud Composer (Airflow)** or **Workflows** for complex DAGs across services.
- Manage infrastructure as code with **Terraform** (datasets, tables, IAM, reservations) so environments are reproducible.
- Apply **CI/CD** to SQL: lint, dry-run, and test in a staging project before promoting to prod.

```sql
-- A scheduled query target: incremental daily rollup
CREATE OR REPLACE TABLE `my-analytics-prod.curated.daily_kpis`
PARTITION BY day AS
SELECT DATE(order_date) AS day, region, SUM(amount) AS revenue, COUNT(*) AS orders
FROM `my-analytics-prod.sales.orders_part`
WHERE DATE(order_date) = CURRENT_DATE() - 1
GROUP BY day, region;
```

### Reliability & Recovery

- **Time travel:** query a table as it existed up to **7 days** ago — instant recovery from bad writes:

```sql
SELECT * FROM `my-analytics-prod.sales.orders`
FOR SYSTEM_TIME AS OF TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 2 HOUR);
```

- **Snapshots** for longer-term point-in-time backups; **clones** for cheap writable copies.
- **Cross-region replication / managed disaster recovery** (Enterprise Plus) for regional failover.
- **Multi-region datasets** (`US`, `EU`) for higher availability.

### Governance in Production

- Grant access to **groups** with **least privilege**; use **authorized views** to share without exposing raw tables.
- Apply **column-level (policy tags)** and **row-level security** for sensitive data; enable **dynamic data masking** where analysts need rows but not raw PII.
- Turn on **CMEK** for regulated workloads and enforce **VPC Service Controls** perimeters.
- Track usage and cost via **Audit Logs** and **INFORMATION_SCHEMA**, and review the **partition/cluster recommender** regularly.

### Production Readiness Checklist

- [ ] Large tables are **partitioned + clustered**; `require_partition_filter` on where appropriate
- [ ] **Maximum bytes billed**, **custom quotas**, and **billing budgets** configured
- [ ] Pricing model (**on-demand vs. Editions**) matches workload; reservations sized from `INFORMATION_SCHEMA`
- [ ] **Table/partition expirations** set for transient data; long-term storage understood
- [ ] **Materialized views / BI Engine** used for hot dashboards
- [ ] Pipelines orchestrated (**Dataform/Composer**), infra in **Terraform**, SQL under **CI/CD**
- [ ] **IAM** by groups/least-privilege; **authorized views**, **column/row security**, **CMEK** as needed
- [ ] **Time travel/snapshots** and (if required) **cross-region DR** in place
- [ ] **Monitoring** via INFORMATION_SCHEMA + Audit Logs; cost/perf reviewed regularly

### Key Takeaways

- Control cost with **column pruning, partition/cluster filters, dry runs, maximum-bytes limits, custom quotas, and budgets**.
- Pick **on-demand** for spiky usage and **Editions + commitments** for sustained >~100-slot workloads; size with **reservations + autoscaling**.
- Reduce storage cost via **automatic long-term pricing**, **expirations**, and **clones/snapshots** over copies.
- Boost performance with **materialized views**, **BI Engine**, large-to-small joins, and execution-plan analysis.
- Operationalize with **Dataform/Composer**, **Terraform**, **CI/CD**, layered raw→staging→curated datasets, and **MERGE** upserts.
- Ensure resilience with **time travel, snapshots, multi-region, and DR**, and govern with **IAM, fine-grained security, CMEK, and INFORMATION_SCHEMA/Audit Log monitoring**.
