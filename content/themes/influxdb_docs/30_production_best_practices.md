# InfluxDB
## 30. Production Best Practices

### From Working to Production-Grade

A working InfluxDB instance and a production-grade deployment are very different. This capstone consolidates the practices from earlier chapters into an actionable checklist for running InfluxDB reliably, securely, and cost-effectively at scale, with a focus on **InfluxDB 3**.

### 1. Choose the Right Product Tier

| Need | Choose |
|------|--------|
| Single node, edge, dev, recent-data | **InfluxDB 3 Core** |
| Multi-node HA, long retention, scoped security | **InfluxDB 3 Enterprise** |
| Don't operate it yourself | **Cloud Dedicated** / Timestream for InfluxDB |
| Self-managed Kubernetes cluster | **InfluxDB Clustered** |

Core is single-node and limits the historical query window; production workloads needing HA and full history should use **Enterprise** or **Cloud**.

### 2. Architect for Compute/Storage Separation

- Back production with **object storage** (S3/GCS/Azure), never ephemeral disk for durable data.
- Co-locate compute and object storage in the **same region/zone**.
- In Enterprise, **separate ingest, query, and compact** workloads onto dedicated nodes; remember **only one compactor** is allowed.

### 3. Secure by Default

- Create least-privilege **scoped tokens**; never use the **operator/admin token** in applications.
- One token per consumer (per app, per dashboard) for targeted rotation/revocation.
- Store tokens in a **secrets manager**; never in source or images.
- Enforce **TLS** everywhere (native or via reverse proxy/LB).
- Lock down ports with firewalls/security groups; secure the **object store** (bucket policies, encryption at rest).
- Rotate tokens regularly; audit and revoke unused ones.

### 4. Design Schemas for v3 Reality

- Keep schemas **narrow** (watch the column cap); prefer more rows, fewer columns.
- Use **tags** for filter/group dimensions (high-cardinality values are fine in v3), **fields** for measured values.
- Ensure **unique names** and **consistent types** per table to avoid write-failing conflicts.
- Don't encode data in measurement names; avoid **column explosion**.

### 5. Optimize the Write Path

- **Batch** thousands of points per request; never one-point writes.
- **gzip** large payloads; **sort** by series/time.
- Send **explicit timestamps** at the coarsest adequate precision.
- Tune durability (`no_sync`) only where slight loss is acceptable.
- Implement client **retries with exponential backoff** for 429/503.

### 6. Optimize the Query Path

- **Always bound time** and **project specific columns** — the two highest-impact optimizations.
- Use **`date_bin`** for windowing; **selector** functions for first/last.
- Query **downsampled tables** for long ranges; reserve raw data for recent windows.
- Validate plans with **`EXPLAIN`/`EXPLAIN ANALYZE`**; leverage **value caches** (Enterprise) for real-time reads.

### 7. Manage Data Lifecycle

- Set a **retention period** on every database — never default to infinite by accident.
- Implement **tiered retention + downsampling**: short raw, longer aggregates.
- Use the **Processing Engine** (scheduled triggers) or the **Downsampler plugin** for rollups; schedule with overlap and keep writes idempotent.

### 8. Build Observability In

- Probe **`/health`** and **`/ping`**; scrape **`/metrics`** (Prometheus) into Grafana.
- Alert on **write errors, query p99 latency, WAL flush latency, compaction backlog, memory, and WAL disk**.
- Centralize **logs**; raise log level temporarily for diagnosis.

### 9. Plan Backup and DR

- Back up the **object store (immutable Parquet + WAL)** plus a **consistent catalog**.
- Use object-store **versioning and cross-region replication**.
- Keep **infrastructure-as-code** so nodes rebuild fast.
- **Rehearse restores** — an untested backup is not a backup.

### 10. Operate Reliably

- Front nodes with a **load balancer** (health-checked); route writes/reads by node mode.
- Roll **upgrades node-by-node**; read release notes; test in staging first.
- Maintain **runbooks** for node failure, disk full, compaction backlog, token leak, and slow queries.
- **Capacity-plan** CPU (queries/compaction), RAM (Arrow buffer), and fast WAL disk.

### Pre-Production Readiness Checklist

| Area | Confirmed? |
|------|-----------|
| Right product tier selected | ☐ |
| Object storage configured, region-local | ☐ |
| Workload roles separated (Enterprise) | ☐ |
| Scoped tokens; no admin token in apps | ☐ |
| TLS enabled end-to-end | ☐ |
| Schemas narrow, typed, unique | ☐ |
| Writes batched, compressed, retried | ☐ |
| Queries time-bounded, column-projected | ☐ |
| Retention + downsampling in place | ☐ |
| Metrics, alerts, logs wired up | ☐ |
| Backups + tested restore | ☐ |
| Load balancer + health checks | ☐ |
| Upgrade and DR runbooks documented | ☐ |

### Cost Optimization

- Object storage is cheap — exploit it for **long retention**, but **downsample** to avoid scanning huge raw datasets.
- Right-size nodes per role; the **compactor** scales vertically.
- Use lifecycle/storage classes (e.g., infrequent-access) for cold backup copies.

### Key Takeaways

- Production readiness spans **tier selection, architecture, security, schema, write/query optimization, lifecycle, observability, backup/DR, and operations**.
- The highest-leverage habits: **object storage + role separation**, **least-privilege tokens + TLS**, **narrow well-typed schemas**, **batched writes**, **time-bounded queries**, and **retention + downsampling**.
- Build **observability and tested backups** before going live, and run **node-by-node upgrades** behind a load balancer.
- Treat the **pre-production checklist** as a gate; revisit it on every major change.
