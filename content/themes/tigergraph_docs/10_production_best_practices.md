# TigerGraph
## 10. Production Best Practices

This final chapter consolidates field-tested guidance for taking TigerGraph from a working prototype to a reliable, performant production system. It assumes familiarity with the earlier chapters on schema, loading, GSQL, accumulators, scaling, and security.

### Hardware and Capacity Planning

| Resource | Guidance |
|----------|----------|
| **CPU** | 8+ cores in production; clock speed >= 3.2 GHz benefits traversal latency. |
| **RAM** | Size to hold the active working set; graph topology and hot attributes should fit in memory. |
| **Disk** | **SSD/NVMe is mandatory.** Provision capacity for data + indexes + backups + ~30% headroom. |
| **Network** | Low-latency interconnect between cluster nodes; MPP queries exchange messages across partitions. |

Run a representative load test before launch. Estimate memory from vertex/edge counts and attribute sizes, then add overhead for accumulators used by your heaviest queries.

### Schema and Modeling Discipline

- **Keep attributes lean**: store only what queries read; large unused attributes waste cache.
- **Use `STRING COMPRESS`** for low-cardinality categorical strings (status, type, country) to save space.
- **Promote shared identifiers to vertices** for traversal-driven analytics (fraud, entity resolution).
- **Avoid super-nodes**: cap fan-out via time-bucketing or intermediate vertices; super-nodes serialize traversals.
- **Add reverse edges** when you traverse directed relationships both ways.
- **Version schema changes** through reviewed `SCHEMA_CHANGE JOB` scripts kept in source control.

### Query Engineering

- **INSTALL (compile) production queries**; reserve `INTERPRET` for development. Compiled C++ endpoints are far faster.
- **Filter early**: push `WHERE` conditions to reduce the candidate set before `ACCUM` work.
- **Do heavy work in `ACCUM`** (parallel) and finalize in `POST-ACCUM`; avoid serial loops over large sets.
- **Reset vertex accumulators** between `WHILE` iterations to prevent value carryover and memory growth.
- **Bound result sizes** with `LIMIT`, `HeapAccum` for top-K, and projected `PRINT` lists instead of whole vertices.
- **Parameterize** queries rather than generating per-request query text, so the installed binary is reused.
- **Set query timeouts** to protect the cluster from runaway requests:

```sql
SET query_timeout = 30000    -- milliseconds, per-session
```

```bash
gadmin config set RESTPP.Factory.DefaultQueryTimeoutSec 60
gadmin config apply -y && gadmin restart restpp -y
```

### Loading and Data Lifecycle

- **Batch large initial loads**; use **continuous (Kafka) loading** or `pyTigerGraph` upserts for ongoing changes.
- **Validate after load**: compare expected vs. actual vertex/edge counts and rejected-line reports.
- **Idempotent upserts**: rely on primary-ID upsert semantics so re-running a load does not duplicate data.
- **Archive/expire stale data** (e.g., delete old time-bucketed edges) to control graph growth.
- **Rebuild/refresh statistics** so the optimizer and algorithms reflect current data distribution.

### High Availability and Disaster Recovery

- Deploy with **replication factor 2 or 3** in production for failover.
- Configure **automatic backups** (Savanna default; `gbar` + schedule self-managed) and **test restores regularly** — an untested backup is not a backup.
- Document an **RTO/RPO** target and validate your backup cadence meets it.
- For multi-region resilience, replicate backups to a separate region/account.

### Security Hardening Checklist

- Enable **TLS** on RESTPP, GSQL, and the GUI; terminate at Nginx with valid certificates.
- Use **token auth** with short token lifetimes; rotate secrets periodically.
- Apply **least-privilege RBAC**: dedicated per-application users, scoped roles per graph, never `superuser` for apps.
- Restrict network access: private subnets, firewall/security-group rules on ports `9000` (REST) and `14240` (GUI).
- Integrate with **SSO/LDAP/OIDC** for centralized identity where available.
- Audit user/role assignments (`SHOW USER`, `SHOW PRIVILEGE`) on a schedule.

### Monitoring and Operations

- Alert on **service health** (`gadmin status`), **resource utilization** (CPU/RAM/disk), and **query latency/QPS**.
- Watch **disk headroom** closely; a full data disk can halt the engine.
- Centralize logs (`gadmin log <component>`) into your observability stack.
- Track **slow queries** and revisit their traversal patterns and filters.
- In Savanna, configure **custom alerts** for degradation and thresholds.

### Performance Tuning Summary

| Symptom | Likely cause | Action |
|---------|--------------|--------|
| Slow deep traversal | Missing filters / super-node | Add `WHERE`, bucket super-nodes, add reverse edges |
| High memory per query | Large `ListAccum` / unreset accumulators | Use `Set/MapAccum`, reset per iteration |
| Slow ad-hoc queries | Interpreted execution | `INSTALL` the query |
| Uneven cluster load | Skewed partitioning / super-node | Re-examine model; rebalance |
| Loading bottleneck | Single-threaded source | Split files, use parallel/continuous loading |

### Pre-Production Readiness Checklist

- [ ] SSD storage with adequate headroom; capacity load-tested.
- [ ] Replication factor >= 2; HA failover verified.
- [ ] Automated backups configured and a **restore drill** completed.
- [ ] All production queries **installed**, parameterized, and timeout-bounded.
- [ ] Schema reviewed; `STRING COMPRESS` and reverse edges applied where useful.
- [ ] TLS enabled; least-privilege RBAC; secrets rotated; ports locked down.
- [ ] Monitoring dashboards and alerts live; logs centralized.
- [ ] Data lifecycle (archival/expiry) and statistics refresh scheduled.
- [ ] Runbook documented for scaling, failover, and incident response.

### Key Takeaways

- **Provision SSD, sufficient RAM for the working set, and 8+ cores**; load-test with representative data before launch.
- Keep the **schema lean** (`STRING COMPRESS`, reverse edges, no super-nodes) and **INSTALL** all production queries with early filtering, parallel `ACCUM`, and **timeouts**.
- Use **idempotent upserts** and **continuous loading** for ongoing data; always **validate counts** and manage the **data lifecycle**.
- Run with **replication >= 2**, automated backups, and **tested restores**; harden with **TLS, least-privilege RBAC, secret rotation, and network isolation**.
- **Monitor health, resources, latency, and disk headroom** with alerts; work the **performance-tuning table** and **readiness checklist** before going live.
