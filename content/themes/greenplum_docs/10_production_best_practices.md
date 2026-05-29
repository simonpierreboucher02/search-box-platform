# Greenplum
## 10. Production Best Practices

This final chapter consolidates the knowledge base into actionable production guidance: schema and storage choices, loading and maintenance routines, workload management, in-database analytics with **MADlib**, operational discipline, and platform/version strategy for the 2026 landscape.

### Schema Design Principles

Schema decisions made at design time dominate everything you can tune later.

- **Pick distribution keys for even spread + co-located joins.** High cardinality, evenly valued, and a frequent join column. Verify with `gp_segment_id` counts and `gp_toolkit.gp_skew_coefficients`.
- **Partition large fact tables** (usually by date) so the optimizer prunes; keep partition counts reasonable (avoid tens of thousands of tiny partitions).
- **Replicate small dimensions** with `DISTRIBUTED REPLICATED` to make joins motion-free.
- **Ensure unique/primary keys include the distribution key.**

```sql
CREATE TABLE fact_sales (
    sale_id bigint, sale_date date, customer_id int, amount numeric(12,2)
)
WITH (appendoptimized=true, orientation=column, compresstype=zstd, compresslevel=5)
DISTRIBUTED BY (customer_id)
PARTITION BY RANGE (sale_date)
( START ('2026-01-01') END ('2027-01-01') EVERY (interval '1 month'),
  DEFAULT PARTITION extra );
```

### Storage Strategy

| Table type | Recommended storage |
|------------|---------------------|
| Small, frequently updated dimension | **Heap** (row) |
| Large batch-loaded fact, wide-row reads | **AO row** + zstd |
| Large fact, aggregation over few columns | **AO column** + zstd / rle_type |
| Cold historical partitions | **AO column** + high compression |

Match storage to access pattern, vary it **per partition** (hot = writable, cold = heavily compressed columnar), and prefer **append-optimized** for facts.

### Loading Discipline

- Use **gpfdist + external tables** for high-volume parallel loads; one **gpfdist per NIC**, files split evenly.
- **Drop indexes before bulk loads**, recreate after.
- Use **`LOG ERRORS` + `SEGMENT REJECT LIMIT`** for resilience; inspect with `gp_read_error_log()`.
- **`ANALYZE`** after every significant load; `VACUUM` if updates/deletes occurred.
- For staging with no good key, use `DISTRIBUTED RANDOMLY` to avoid load-time skew.

### Workload Management

- Enable **resource groups** (`gp_resource_manager = group`) and isolate workloads: ETL, BI dashboards, ad-hoc analysts, and admin each get their own group with `CPU_MAX_PERCENT`, `CONCURRENCY`, and memory limits (GP7 model).
- Cap ad-hoc concurrency so a runaway report cannot starve scheduled ETL.
- Monitor with `gp_toolkit.gp_resgroup_status`.

```sql
CREATE RESOURCE GROUP rg_etl WITH (CPU_MAX_PERCENT=50, CONCURRENCY=8, MEMORY_QUOTA=40);
CREATE RESOURCE GROUP rg_adhoc WITH (CPU_MAX_PERCENT=20, CONCURRENCY=15, MEMORY_QUOTA=20);
ALTER ROLE etl_svc  RESOURCE GROUP rg_etl;
ALTER ROLE analyst  RESOURCE GROUP rg_adhoc;
```

### Maintenance Routines

Automate these on a schedule (cron / orchestrator):

| Task | Frequency | Command |
|------|-----------|---------|
| `ANALYZE` changed tables | after each load / nightly | `ANALYZE <table>;` |
| `VACUUM` AO/heap tables | nightly / weekly | `VACUUM <table>;` |
| Bloat check | weekly | `SELECT * FROM gp_toolkit.gp_bloat_diag;` |
| Catalog consistency | weekly | `gpcheckcat -O` |
| Skew audit | weekly | `gp_toolkit.gp_skew_coefficients` |
| Roll partitions (add new / drop old) | per cycle | `ALTER TABLE ... ADD/DROP PARTITION` |
| Backup (full + incremental) | daily | `gpbackup ...` |

### In-Database Analytics with MADlib

**Apache MADlib** is an open-source library of SQL-callable **machine learning and statistics** functions that run **in parallel across all segments** — moving computation to the data instead of extracting data to a separate ML host. It covers regression, classification, clustering, graph, and deep-learning helpers.

```sql
-- Install MADlib (once per database)
CREATE EXTENSION IF NOT EXISTS plpython3u;
-- madpack -p greenplum -c gpadmin@coordinator:5432/analytics install

-- Linear regression entirely in SQL, computed in parallel on segments
SELECT madlib.linregr_train(
    'fact_sales',            -- source table
    'sales_model',           -- output model table
    'amount',                -- dependent variable
    'ARRAY[1, customer_id]'  -- independent variables (with intercept)
);

SELECT coef, r2 FROM sales_model;

-- K-means clustering
SELECT madlib.kmeans_random('customer_features', 'features', 5);
```

MADlib pairs well with **PL/Python** and **PL/R** for custom models, and keeps large training sets in place — a major advantage of MPP for AI/ML workloads.

### Operational Discipline

- **Capacity planning:** track disk per segment (`gp_toolkit.gp_disk_free`); keep headroom for mirrors, workfiles, and temp; expand with `gpexpand` before you run out.
- **High availability:** always run **mirrors** and a **standby coordinator**; rehearse `gprecoverseg`/`gpactivatestandby`.
- **Backups:** daily, off-cluster, and **test restores** regularly.
- **Monitoring/alerting:** dashboards on segment health, skew, bloat, long-running queries, disk, and resource-group saturation.
- **Change management:** test schema/optimizer changes in staging; watch for GPORCA fallbacks.
- **Network:** 10/25/100 GbE for the interconnect; keep UDPIFC default for large clusters.

### Platform and Version Strategy (2026)

- **VMware Greenplum 7** (Broadcom) is **closed-source** since May 2024, shipped in the commercial Tanzu Data Suite, based on **PostgreSQL 12** with GPORCA, JIT, and revamped resource groups.
- **Apache Cloudberry (Incubating)** is the **open-source successor** by the original Greenplum engineers, on a newer PostgreSQL kernel — the recommended path for new community/open-source deployments. **Greengage DB** (Arenadata) is another open fork.
- Concepts in this knowledge base — MPP, distribution, partitioning, AO/columnar storage, gpfdist, gpbackup, resource groups, MADlib — apply across all three; verify exact option names against your chosen distribution's docs.

### Production Readiness Checklist

1. Distribution keys chosen and **skew verified**.
2. Large facts **partitioned**; small dims **replicated**.
3. Facts in **append-optimized/columnar + compression**.
4. **Mirrors + standby coordinator** enabled; recovery rehearsed.
5. **gpbackup** scheduled off-cluster; **restore tested**.
6. **Resource groups** isolating ETL / BI / ad-hoc.
7. **ANALYZE/VACUUM/bloat/catalog** jobs automated.
8. **Monitoring + alerting** in place (gp_toolkit + dashboards).
9. **TLS, scram-sha-256, least-privilege roles, RLS** configured.
10. **Version/platform decision** documented (Greenplum 7 vs Cloudberry vs Greengage).

### Key Takeaways

- **Design wins games:** correct distribution (no skew), partitioning, replicated dimensions, and append-optimized/columnar storage matter more than any runtime knob.
- **Operate with routine:** automate `ANALYZE`/`VACUUM`/bloat/catalog checks, partition rolling, and **off-cluster backups with tested restores**.
- **Govern workloads** with resource groups; protect ETL from ad-hoc queries and avoid memory spill.
- **MADlib** brings parallel, in-database ML/statistics to the data — a key strength of MPP for AI/ML.
- **Know your platform in 2026:** Greenplum 7 is closed-source under Broadcom; **Apache Cloudberry** (and Greengage) are the open-source successors — the architecture and skills transfer across all of them.
