# Amazon Redshift
## 10. Production Best Practices and Cost Optimization

### Production Readiness Overview

A production Redshift deployment should be **reliable, observable, secure,
performant, and cost-efficient**. This chapter consolidates operational best
practices and a cost-optimization playbook for 2026.

### Choosing the Right Deployment

| Workload pattern                          | Recommended choice                  |
|-------------------------------------------|-------------------------------------|
| Spiky / intermittent / unpredictable      | **Redshift Serverless** (auto-idle) |
| Steady 24/7 high concurrency, large estate| **Provisioned RA3** (+ reservations)|
| Dev / sandbox / proof-of-concept          | **Serverless** at low base RPU      |
| Mixed: stable core + bursts               | **RA3 + concurrency scaling**       |

RA3 separates compute from storage (RMS); start with **`ra3.xlplus`** for small
needs and scale node size/count as data and concurrency grow. Serverless starts
as low as **4 RPUs** for low-cost analytics and scales automatically.

### High Availability and Resilience

- **Snapshots**: automated snapshots are continuous to S3; configure a
  **retention period** and take **manual snapshots** before risky changes.
- **Cross-Region snapshot copy** for disaster recovery.
- **Multi-AZ** RA3 clusters provide higher availability with automatic failover
  across Availability Zones.
- **Relocation**: cluster relocation can move a cluster to a healthy AZ.

```bash
aws redshift create-cluster-snapshot \
  --snapshot-identifier prod-pre-migration \
  --cluster-identifier analytics-prod

aws redshift modify-cluster \
  --cluster-identifier analytics-prod \
  --automated-snapshot-retention-period 14
```

### Data Modeling and Maintenance Discipline

- Start tables with **`DISTSTYLE AUTO` / `SORTKEY AUTO`** and let **Automatic
  Table Optimization** tune them; override only with measured evidence.
- Use **narrow data types** and **AZ64/ZSTD** encodings to shrink storage and
  I/O.
- Rely on **Auto VACUUM / Auto ANALYZE**, but run them explicitly after large
  batch loads or heavy DML.
- Use **materialized views** (auto-refresh) for repeated heavy aggregations.

### Loading and ELT Best Practices

- Bulk-load with **`COPY`** from **split, compressed** files (multiple of slice
  count); never use row-by-row `INSERT` for volume.
- Stage → validate → `MERGE`/swap into targets for **idempotent** pipelines.
- For continuous ingestion use **auto-copy JOBs** or **streaming ingestion
  MVs** (Kinesis/MSK).
- Export with **`UNLOAD` to Parquet** for downstream sharing and archival.

### Workload Isolation in Production

- Use **Automatic WLM** with **query priorities**; separate **ETL**, **BI**,
  and **ad-hoc** workloads.
- Enable **concurrency scaling** for spiky read/write bursts.
- Add **Query Monitoring Rules** to log/hop/abort runaway queries.
- Consider **data sharing** to isolate consumers (BI, data science) on separate
  compute reading the same data without copies.

```sql
-- Data sharing: producer exposes objects; consumers read live, isolated
CREATE DATASHARE sales_ds;
ALTER DATASHARE sales_ds ADD SCHEMA sales_mart;
ALTER DATASHARE sales_ds ADD ALL TABLES IN SCHEMA sales_mart;
GRANT USAGE ON DATASHARE sales_ds TO NAMESPACE '<consumer-namespace-guid>';
```

### Cost Optimization Playbook

Redshift cost has three main levers: **compute**, **managed storage**, and
**features (Spectrum/concurrency scaling)**.

**Compute**

- **Serverless**: tune **base RPU** down to the lowest that meets latency, set
  a **MaxRPU** ceiling to cap spend, and rely on **auto-pause when idle** (no
  charge when no queries run, 60-second minimum per session).
- **Serverless Reservations**: commit for 1 or 3 years to save up to ~24%
  (1-yr) or up to ~45% (3-yr) on predictable Serverless usage.
- **Provisioned**: buy **Reserved Instances** for steady RA3 clusters; **pause**
  non-prod clusters off-hours; **right-size** node count/type with elastic
  resize.

**Storage**

- RA3 **managed storage is billed per GB-month** independently of compute —
  drop unused tables, expire old partitions, and **`UNLOAD` cold data to S3**
  and query it via Spectrum instead of storing it hot.
- Use **compression encodings** to reduce stored bytes.

**Spectrum & Concurrency Scaling**

- Spectrum on provisioned clusters is billed by **bytes scanned in S3** —
  **partition** and use **Parquet/ORC** to scan less. On Serverless, S3
  external queries are included in RPU-hours.
- Concurrency scaling earns **free credits**; monitor usage so bursts stay
  within budget.

```sql
-- Find the biggest tables to target for cleanup/archival
SELECT "table", size AS mb, tbl_rows
FROM svv_table_info ORDER BY size DESC LIMIT 25;

-- Review concurrency-scaling spend
SELECT * FROM svcs_concurrency_scaling_usage ORDER BY start_time DESC;
```

```bash
# Pause non-production clusters off-hours (compute billing stops)
aws redshift pause-cluster --cluster-identifier dev-analytics

# Buy a reserved node for a steady production cluster
aws redshift purchase-reserved-node-offering \
  --reserved-node-offering-id <offering-id> --node-count 2
```

### Cost Monitoring and Governance

- Tag clusters/workgroups and track spend in **AWS Cost Explorer** and
  **Budgets**; alert on anomalies.
- Set Serverless **usage limits** to cap RPU-hours per period and avoid runaway
  bills.
- Periodically review **idle/oversized** resources and ATO recommendations.

```bash
# Cap Serverless usage and act when exceeded
aws redshift-serverless create-usage-limit \
  --resource-arn <workgroup-arn> \
  --usage-type serverless-compute \
  --amount 1000 --period monthly --breach-action log
```

### Operational Checklist

| Area          | Practice                                                      |
|---------------|--------------------------------------------------------------|
| Availability  | Multi-AZ (RA3), snapshots + retention, cross-Region copy     |
| Security      | Private VPC, KMS, SSL, IAM/RBAC, masking/RLS, audit logging  |
| Performance   | AUTO dist/sort, fresh stats, MVs, Auto WLM + priorities      |
| Loading       | COPY (split/compressed), staging + MERGE, auto-copy/streaming|
| Observability | CloudWatch alarms, QMR, SYS_* views, Cost Explorer/Budgets   |
| Cost          | Right-size, reservations, pause non-prod, archive cold data  |

### Migration and Change Management

- Test schema/WLM changes in a **snapshot-restored clone** first.
- Use **elastic resize** for quick capacity changes; **classic resize** only
  for node-type changes that require it.
- Roll out distribution/sort changes via **`ALTER TABLE ALTER DISTKEY/SORTKEY`**
  or recreate-and-swap, validating with `EXPLAIN`.

### Key Takeaways

- Match deployment to workload: **Serverless** for spiky/idle-prone,
  **provisioned RA3** for steady high-volume; both support **reservations** for
  savings.
- Ensure resilience with **Multi-AZ, snapshots (+ retention/cross-Region), and
  tested restores**.
- Operate with **Auto WLM + priorities, concurrency scaling, QMR, MVs**, and
  **automated maintenance/ATO**.
- Cut cost by **right-sizing compute, capping RPU/usage limits, pausing
  non-prod, archiving cold data to S3/Spectrum, and compressing storage**.
- Govern continuously with **tags, Cost Explorer/Budgets, usage limits, and
  CloudWatch alarms**.
