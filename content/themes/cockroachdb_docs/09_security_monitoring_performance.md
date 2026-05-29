# CockroachDB
## 9. Security, Monitoring & Performance

Running CockroachDB safely and observably requires attention to authentication, authorization, encryption, metrics, and performance diagnostics. This chapter covers the security model and the observability tooling you need in production.

### Authentication

Production clusters must run **secure** (TLS). Clients authenticate via:

- **Client certificates** (mutual TLS) — strong, common for service accounts.
- **Password** authentication for SQL users.
- **GSSAPI/Kerberos**, **LDAP**, and **OIDC / JWT** for enterprise SSO (DB Console and SQL).

```sql
-- Password user
CREATE USER app WITH PASSWORD 'a-strong-password';

-- Certificate-based user (no password; uses client cert)
CREATE USER service_a;

-- Rotate / change a password
ALTER USER app WITH PASSWORD 'new-strong-password';
```

Connection strings specify the auth method:

```bash
# Mutual TLS (client cert)
cockroach sql --certs-dir=certs --user=service_a --host=db1:26257

# Password over TLS
psql "postgresql://app@db1:26257/store?sslmode=verify-full&sslrootcert=ca.crt"
```

### Authorization: Roles and Privileges

CockroachDB uses **role-based access control (RBAC)**. Roles can own objects, be granted to users, and inherit privileges.

```sql
-- Create roles and grant privileges
CREATE ROLE readers;
GRANT SELECT ON DATABASE store TO readers;

CREATE ROLE writers;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA store.public TO writers;

-- Assign roles to users
GRANT readers TO analyst;
GRANT writers TO app;

-- Default privileges for future objects
ALTER DEFAULT PRIVILEGES IN SCHEMA store.public
  GRANT SELECT ON TABLES TO readers;

-- Inspect
SHOW GRANTS ON DATABASE store;
SHOW GRANTS FOR app;
```

Privileges are granted at **database, schema, table, or type** level (note: no PostgreSQL-style column-level privileges). The built-in **`admin`** role has full access; grant it sparingly.

### Encryption

- **Encryption in transit**: TLS for all node-to-node and client-to-node traffic (always on in secure mode).
- **Encryption at rest**: enterprise feature using AES; supports key rotation and **Customer-Managed Encryption Keys (CMEK)** on CockroachDB Cloud (across AWS, GCP, and Azure).

```bash
# Self-hosted encryption at rest using a key file
cockroach start --certs-dir=certs \
  --enterprise-encryption=path=/mnt/data1,key=/keys/aes-128.key,old-key=plain \
  --store=/mnt/data1 --join=...
```

### Network and Operational Hardening

- Restrict the SQL (`26257`) and DB Console (`8080`) ports with firewalls / security groups.
- Put SQL behind a **load balancer** (HAProxy, cloud LB) that health-checks `/health?ready=1`.
- Audit access with **SQL audit logging**:

```sql
ALTER TABLE accounts EXPERIMENTAL_AUDIT SET READ WRITE;
```

- Review the **cluster settings** that control security behavior, and keep the cluster on a **supported version**.

### The DB Console

Every cluster ships a built-in web UI (default `:8080`) showing cluster health, node liveness, replication status, hardware metrics, **SQL statement statistics**, **hot ranges**, jobs, and more. It is the first stop for monitoring.

### Metrics: Prometheus & Grafana

CockroachDB exposes a **Prometheus** endpoint at `/_status/vars` on each node.

```yaml
# prometheus.yml scrape config
scrape_configs:
  - job_name: cockroachdb
    metrics_path: /_status/vars
    scheme: https
    tls_config:
      insecure_skip_verify: true
    static_configs:
      - targets: ['db1:8080','db2:8080','db3:8080']
```

Cockroach Labs publishes ready-made **Grafana dashboards**. Key metrics to alert on:

| Metric / signal | Why it matters |
|-----------------|----------------|
| **Node liveness** (`liveness_livenodes`) | Detect down nodes |
| **Under-replicated / unavailable ranges** | Data at risk |
| **P99 SQL latency** (`sql.service.latency`) | User-facing performance |
| **CPU / disk IOPS / disk fullness** | Capacity & throttling |
| **Open SQL connections** | Connection exhaustion |
| **Clock offset** | Skew approaching `--max-offset` |
| **Transaction restarts** (`sql.txn.restart`) | Contention hotspots |
| **Hot ranges / QPS skew** | Keyspace hotspots |

### Logging

CockroachDB has structured, channel-based logging (OPS, HEALTH, SQL-EXEC, SQL-AUDIT, etc.) configurable via a logging YAML:

```yaml
sinks:
  file-groups:
    health:
      channels: [HEALTH, OPS]
      dir: /var/log/cockroach
  stderr:
    channels: [DEV]
    filter: WARNING
```

```bash
cockroach start --log-config-file=logs.yaml ...
```

### Performance Diagnostics

```sql
-- Slowest statements by service latency
SELECT metadata->>'query' AS query,
       statistics->'statistics'->>'cnt' AS execs,
       statistics->'statistics'->'svcLat'->>'mean' AS mean_svc_lat
FROM crdb_internal.statement_statistics
ORDER BY (statistics->'statistics'->'svcLat'->>'mean')::float DESC
LIMIT 10;

-- Contention events (which rows / txns are blocking each other)
SELECT * FROM crdb_internal.cluster_contention_events ORDER BY count DESC LIMIT 10;

-- Hot ranges
SELECT * FROM crdb_internal.hot_ranges ORDER BY queries_per_second DESC LIMIT 10;
```

For a single slow query, capture a **statement diagnostics bundle**:

```sql
EXPLAIN ANALYZE (DEBUG) SELECT ...; -- produces a downloadable bundle
```

### Connection Pooling

Each connection consumes memory. Use a **connection pool** (PgBouncer, or your driver's pool) sized to roughly **4 × number of vCPUs across the cluster** as a starting point, and prefer **transaction pooling**. Avoid thousands of idle connections.

### Performance Best Practices

1. **Distribute load** — avoid hotspots via good primary keys (UUID/hash-sharded).
2. **Keep transactions short** and handle retries to reduce contention.
3. **Right-size hardware** — fast NVMe, adequate RAM; keep disks below ~80% full.
4. **Use follower reads / GLOBAL tables** for read-heavy, latency-sensitive paths.
5. **Pool connections** and cap per-node SQL memory.
6. **Alert on under-replicated ranges, liveness, latency, and disk fullness.**

### Key Takeaways

- Run **secure (TLS)** clusters; authenticate via **client certs, passwords, or SSO (LDAP/OIDC/Kerberos)**.
- Use **RBAC** (`GRANT`/roles, `ALTER DEFAULT PRIVILEGES`); reserve `admin` for few users; no column-level grants.
- Enable **encryption in transit** (always) and **at rest** (enterprise, with CMEK on Cloud).
- Monitor via the **DB Console** and scrape **`/_status/vars`** into **Prometheus + Grafana**; alert on liveness, under-replicated ranges, P99 latency, disk, and restarts.
- Diagnose with **`crdb_internal`** tables, **contention/hot-range** views, and **`EXPLAIN ANALYZE (DEBUG)`** bundles.
- **Pool connections** and follow load-distribution and short-transaction practices for performance.
