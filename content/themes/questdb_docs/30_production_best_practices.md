# QuestDB
## 30. Production Best Practices

This final topic consolidates the guidance from the entire curriculum into a concise, actionable set of **production best practices** for running QuestDB reliably and fast at scale. Treat it as a checklist for design, ingestion, operations, security, and HA.

### Schema And Data Modeling

- **Always declare a designated timestamp** (`TIMESTAMP(ts)`), **partition** the table (`PARTITION BY DAY` is the safe default), and enable **WAL**.
- Use **`SYMBOL`** for repeating categorical columns; pre-size **`CAPACITY`** for high-cardinality symbols. Use **`VARCHAR`** for near-unique free text and **`UUID`/`LONG`** for unique ids.
- Choose a partition unit that keeps partitions **large but granular** (tens to hundreds of millions of rows). Avoid over-partitioning.
- Define **`DEDUP UPSERT KEYS(ts, ...)`** wherever pipelines can resend data—idempotency is cheap (~8% overhead when no duplicates).
- Set **`TTL`** to bound retention and let old partitions drop automatically.

### Ingestion

- Use **ILP for high-throughput ingestion** and **PGWire for queries / low-volume inserts**. Don't bulk-load via PGWire.
- Prefer the **HTTP transport** for ILP: it gives error feedback, automatic retries, and per-request durability.
- Let official clients **batch** (`auto_flush_rows`/`auto_flush_interval`); always `flush()`/close on shutdown.
- Send **explicit timestamps** and ingest **roughly in time order** to minimize O3 merge cost.
- For CSV/backfill, load **non-overlapping, time-ordered** batches via REST `/imp`.
- In production, **pre-create tables** with explicit types/capacities/indexes rather than relying on auto-creation.

### Query Performance

- **Filter by time first** using native interval syntax (`ts IN '2026-05'`, `BETWEEN`, `dateadd`)—never wrap `ts` in functions.
- **Project only needed columns**; avoid `SELECT *` in hot paths.
- Use **`LATEST ON`** for current-state-per-key and **`ASOF JOIN` (with `TOLERANCE`)** for temporal joins.
- **Index** symbols you filter on selectively; rely on **default** index capacity.
- Use **approximate aggregates** at scale; back dashboards with **materialized views** and (Enterprise) **read replicas**.
- Verify plans with **`EXPLAIN`** (pruning + JIT).

### Configuration And OS Tuning

- Size **`shared.worker.count`** near core count; add **`wal.apply.worker.count`** to keep apply lag low.
- Tune **`cairo.o3.column.memory.size`** for your column/table breadth; keep **`cairo.sql.jit.mode=on`**.
- **Mandatory OS limits**: raise **`nofile`** (file descriptors) and **`vm.max_map_count`**—omitting these causes failures under load.
- Use **fast NVMe SSDs**; provision **30–50% disk headroom** for WAL, O3 scratch, snapshots, and Parquet conversion.

### Reliability And HA

- **Snapshot regularly**: `CHECKPOINT CREATE` → volume snapshot → `CHECKPOINT RELEASE`; **test restores**.
- In Enterprise, configure **replication to object storage** (S3/Azure/GCS/NFS) for HA, read scaling, and point-in-time recovery.
- Choose **hot** replicas for instant failover or **cold** rebuild for lower cost; consider **multi-primary** for write HA and zero-downtime upgrades.
- Keep backups **off-host/off-region**.

### Security

- Enable **TLS 1.2/1.3** on all endpoints (native in Enterprise; reverse-proxy in OSS).
- Use strong credentials from **secrets** (env/file/IdP), never plaintext; rotate regularly.
- In Enterprise, apply **RBAC** with least-privilege **service accounts** per application; restrict at table/column/row (via views) level; use **SSO/OIDC**.
- Firewall ports (9000/8812/9009/9003) and bind to private interfaces.

### Observability

- Enable **`metrics.enabled=true`**; scrape **`/metrics`** (9003) with Prometheus and check **`/status`**.
- Alert on **WAL apply lag** (`wal_tables()`), disk pressure, slow queries (p95), fd exhaustion, process health, and replication lag.
- Centralize logs; build **Grafana** dashboards (including QuestDB self-monitoring).

### Lifecycle And Cost

- Implement **tiered retention**: short raw `TTL` + long-lived **materialized-view** rollups (`1m → 1h → 1d`).
- **Convert cold partitions to Parquet** (and object storage in Enterprise) for compression and open-format access.
- Regularly **trend partition disk sizes** to forecast capacity.

### Upgrades

- Read the **changelog**, **snapshot first**, test in **staging**, deploy a **pinned version**, and verify with `SELECT * FROM build();` and sample queries before promoting.

### Production Readiness Checklist

| Area | Must-have |
|------|-----------|
| Schema | Designated TS, partitioned, WAL, DEDUP, TTL |
| Ingestion | ILP/HTTP, batched, time-ordered, pre-created tables |
| Query | Time-pruned, projected, indexed, materialized views |
| Config | Workers sized, JIT on, fd + vm.max_map_count raised |
| Storage | NVMe, headroom, tiered TTL + Parquet |
| HA/DR | Snapshots tested, (Enterprise) object-store replication |
| Security | TLS, secrets, RBAC least-privilege, firewall |
| Observability | Metrics scraped, alerts on lag/disk/latency/health |
| Upgrades | Changelog read, snapshot, staging test, pinned version |

### Key Takeaways

- Model with **designated timestamp + partitioning + WAL + DEDUP + TTL** as the baseline for every table.
- **ILP (HTTP) to write, PGWire to query**; batch, time-order, and pre-create schemas.
- Make queries **time-prune** and **project**; lean on `LATEST ON`, `ASOF JOIN`, indexes, and materialized views.
- Raise **OS limits**, size **workers**, use **NVMe + headroom**, and tune **O3 memory**.
- Operationalize with **snapshots/replication**, **TLS + RBAC**, and **metrics-driven alerting**; upgrade via **snapshot + staging + pinned versions**.
