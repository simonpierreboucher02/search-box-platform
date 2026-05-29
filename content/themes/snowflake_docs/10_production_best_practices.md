# Snowflake
## 10. Production Best Practices

This final chapter consolidates patterns for running Snowflake reliably, securely, and cost-effectively at scale: environment strategy, RBAC, cost governance (FinOps), data engineering pipelines, CI/CD, observability, and an operational checklist.

### Account, environment, and naming strategy

- **Separate environments** — Use distinct databases or schemas for `DEV`, `TEST`, and `PROD`. **Zero-copy cloning** makes spinning up realistic, isolated environments instant and cheap.
- **Consistent naming** — Adopt conventions like `<domain>_<layer>` for databases/schemas and `<workload>_WH` for warehouses (`LOADING_WH`, `TRANSFORM_WH`, `BI_WH`).
- **Layered data model** — A medallion-style flow (`RAW` → `STAGING` → `MARTS`) keeps lineage clear. Make `RAW`/`STAGING` **transient** to skip Fail-safe storage cost.

```sql
-- Instant prod-like dev environment via cloning
CREATE DATABASE analytics_dev CLONE analytics_prod;
```

### RBAC and security in production

- Implement **two-tier RBAC** (access roles + functional roles) with **least privilege**; use `FUTURE` grants so new objects are covered automatically.
- Restrict **ACCOUNTADMIN** to a few people and use it only for billing/account settings; do object work as SYSADMIN-rooted custom roles.
- Enforce **MFA** for humans and **key-pair/OAuth** for service accounts (password-only programmatic auth is deprecated).
- Apply **network policies / private connectivity**, **masking** and **row-access policies** on sensitive data, and **tag-based governance** to scale enforcement.
- **Govern before you migrate**—retrofitting governance is far costlier and risks exposing PII during transition.

### Cost governance (FinOps)

Cost discipline is the defining operational skill in Snowflake. Apply these consistently:

1. **Auto-suspend (short) + auto-resume** on every warehouse—idle compute is pure waste.
2. **Right-size** warehouses per workload; start small, scale up only on evidence (spilling, slow single queries).
3. **Separate workloads** so loading/transform/BI don't contend, and so you can attribute spend.
4. **Multi-cluster** for concurrency rather than oversizing.
5. **Resource monitors and Budgets** with notify/suspend triggers to cap spend.
6. Watch **serverless** costs (Snowpipe, automatic clustering, MV maintenance, Cortex AI).
7. **Tag warehouses/objects** for chargeback and review `ACCOUNT_USAGE` weekly.

```sql
-- Daily credit trend by warehouse for FinOps review
SELECT DATE_TRUNC('day', start_time) AS day, warehouse_name,
       ROUND(SUM(credits_used),1) AS credits
FROM SNOWFLAKE.ACCOUNT_USAGE.WAREHOUSE_METERING_HISTORY
WHERE start_time >= DATEADD(day, -30, CURRENT_TIMESTAMP())
GROUP BY 1,2 ORDER BY 1 DESC, credits DESC;
```

### Data engineering pipeline patterns

- Prefer **declarative pipelines** with **dynamic tables** (set `TARGET_LAG`; Snowflake handles incremental refresh) over hand-built `STREAM` + `TASK` chains where possible.
- For change data capture, use **streams** (track row changes) consumed by **tasks** or dynamic tables.
- For ingestion, choose the right tool: **`COPY INTO`** (batch), **Snowpipe** (file micro-batch), **Snowpipe Streaming** (real-time rows).
- Make loads **idempotent**; rely on Snowflake's load history and `MERGE` for upserts.

```sql
-- Stream + task incremental pattern
CREATE STREAM raw_orders_stream ON TABLE raw.orders;

CREATE TASK load_marts
  WAREHOUSE = transform_wh
  SCHEDULE = '5 MINUTE'
  WHEN SYSTEM$STREAM_HAS_DATA('raw_orders_stream')
AS
  MERGE INTO marts.orders t
  USING raw_orders_stream s ON t.order_id = s.order_id
  WHEN MATCHED THEN UPDATE SET t.amount = s.amount
  WHEN NOT MATCHED THEN INSERT (order_id, amount) VALUES (s.order_id, s.amount);

ALTER TASK load_marts RESUME;
```

### CI/CD and DevOps

- Keep all object DDL in **version control**; deploy with **Schemachange**, **dbt**, **Terraform** (Snowflake provider), or **Snowflake CLI**.
- Use **cloning** to create ephemeral PR/test environments and tear them down after.
- Promote changes DEV → TEST → PROD through automated pipelines; never apply ad-hoc DDL in production.
- Manage Snowpark/UDF code as packages on internal stages, versioned alongside SQL.

```bash
# Deploy migrations idempotently with schemachange
schemachange -f ./migrations -a myorg-myaccount -u ci_user \
  --create-change-history-table
```

### Observability and reliability

- Monitor with **`SNOWFLAKE.ACCOUNT_USAGE`** (query/login/access/metering history) and **`ORGANIZATION_USAGE`** for multi-account views.
- Track **query performance** (partitions scanned vs. total, spilling) and set alerts on long-running or expensive queries.
- Use **Data Metric Functions (DMFs)** to monitor freshness, null rates, and uniqueness for data quality/AI-readiness.
- For HA/DR, use **database replication** and **failover/failback** (Business Critical) across regions/clouds; test failover periodically.

```sql
-- Example DMF: enforce a uniqueness check on a key column
CREATE DATA METRIC FUNCTION dup_ids(arg TABLE(id INT))
  RETURNS NUMBER ->
  SELECT COUNT(*) - COUNT(DISTINCT id) FROM arg;

ALTER TABLE marts.orders
  ADD DATA METRIC FUNCTION dup_ids ON (order_id);
```

### Performance hygiene in production

- Design for **partition pruning**; filter on well-ordered, selective columns and avoid functions on filtered columns.
- Add **clustering** only to large tables with mismatched filter/load order; verify with `SYSTEM$CLUSTERING_INFORMATION` and watch reclustering credits.
- Apply **Search Optimization** for selective point lookups and **materialized views** for heavy repeated aggregations—each with awareness of its serverless cost.
- Avoid `SELECT *` in production queries and views.

### Production readiness checklist

- [ ] Environments separated (DEV/TEST/PROD); transient layers for staging.
- [ ] Two-tier RBAC, least privilege, `FUTURE` grants, ACCOUNTADMIN locked down.
- [ ] MFA / key-pair / OAuth; network policies; masking & row policies on PII.
- [ ] Auto-suspend + auto-resume everywhere; warehouses right-sized and separated.
- [ ] Resource monitors / Budgets with alerts; weekly `ACCOUNT_USAGE` review.
- [ ] All DDL in version control; CI/CD promotes changes; clones for ephemeral envs.
- [ ] Declarative pipelines (dynamic tables) or stream+task; idempotent loads.
- [ ] Observability dashboards + DMFs for quality; replication/failover for DR.

### Key Takeaways

- **Separate environments** with cloning, a **layered data model**, and consistent **naming**.
- Production security = **two-tier RBAC + least privilege**, **MFA/key-pair**, **network policies**, **masking/row/tag policies**, and **govern before migrating**.
- **FinOps** is core: short auto-suspend, right-sizing, workload separation, multi-cluster for concurrency, and **resource monitors/Budgets** with weekly usage reviews.
- Build pipelines **declaratively** (dynamic tables) or with **stream+task**, keep loads idempotent, and manage all DDL/code through **CI/CD** with clone-based test envs.
- Operate with **`ACCOUNT_USAGE`** observability, **DMFs** for data quality, **replication/failover** for DR, and continuous **performance hygiene** (pruning, selective clustering, search optimization).
