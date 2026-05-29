# Keycloak
## 10. Production Best Practices

This final chapter consolidates the operational practices needed to run Keycloak reliably at scale: **high availability**, **database** management, **caching/clustering**, **observability**, **upgrades**, and **disaster recovery**. It assumes the secure baseline established in chapters 2 and 9.

### High Availability Topology

Keycloak is **stateful**: the database holds users, clients, and persistent sessions, while an in-memory distributed cache (Infinispan) holds runtime session/auth state. A resilient topology runs **two or more Keycloak nodes** behind a load balancer, all sharing one database.

```text
                 ┌──────────────┐
 clients ──TLS──▶│ Load Balancer │ (sticky sessions, health checks)
                 └──────┬───────┘
            ┌───────────┼───────────┐
       ┌────▼───┐  ┌────▼───┐  ┌────▼───┐
       │  KC 1  │  │  KC 2  │  │  KC 3  │  (Infinispan cluster)
       └────┬───┘  └────┬───┘  └────┬───┘
            └───────────┼───────────┘
                  ┌──────▼──────┐
                  │  PostgreSQL │ (primary + replica)
                  └─────────────┘
```

- Run **at least two nodes** so login continues when one fails.
- The load balancer must use **health checks** (`/health/ready`) and **sticky sessions**.
- The database should be **redundant** (primary/replica, managed service, or HA cluster).

### Load Balancing and Sticky Sessions

Keycloak's distributed cache makes sticky sessions technically optional, but they remain strongly recommended. With **sticky sessions**, the node that owns a session serves the request from local memory; without them, every request may hit a different node and incur a network fetch from the cache owner, adding latency. Configure session affinity on the `AUTH_SESSION_ID` cookie.

### Database

The database is the durable source of truth and a primary scaling factor.

- Use **PostgreSQL** (recommended) on reliable, redundant infrastructure.
- Tune the **connection pool** to match expected concurrency:

```properties
# conf/keycloak.conf — connection pool tuning
db-pool-initial-size=5
db-pool-min-size=10
db-pool-max-size=50
```

- Enforce **TLS to the database** (`db-url` with `?sslmode=verify-full` for PostgreSQL).
- **Back up daily** and test restores; database loss means total identity loss.
- Plan capacity: persistent sessions and large user bases grow the DB; monitor query latency.

### Caching and Clustering

Keycloak uses **Infinispan** for distributed caches (sessions, authentication sessions, login failures). For production:

- Use the `production` cache configuration; ensure nodes discover each other (JDBC_PING or Kubernetes discovery) so the cache cluster forms correctly.
- For multi-site / active-passive disaster recovery, Keycloak supports an **external Infinispan (Data Grid)** deployment shared across sites; this is the supported pattern for cross-DC resilience.

```bash
# Start with the clustered production cache and a discovery stack
bin/kc.sh start --optimized \
  --cache=ispn \
  --cache-stack=kubernetes
```

### Observability

You cannot operate what you cannot see. Enable health and metrics (chapter 2) and wire them into your stack.

| Signal | Source | Watch for |
|--------|--------|-----------|
| **Metrics** | `/metrics` (Prometheus) | Login rate/failures, token issuance, JVM heap/GC, DB pool usage |
| **Health** | `/health/ready`, `/health/live` | Readiness flapping, failed DB checks |
| **Events** | Login & admin events (chapter 9) | Auth anomalies, admin changes |
| **Logs** | Structured JSON logs | Errors, slow startup, cache rebalance |

```properties
# conf/keycloak.conf — structured logging and metrics
log=console
log-console-output=json
log-level=INFO
metrics-enabled=true
health-enabled=true
```

Track critical KPIs: login failures, response time, CPU/memory, and database query latency, with alerts on sustained login-error spikes and DB pool exhaustion.

### Configuration as Code

Treat realm configuration as **versioned artifacts**, not hand-clicked console changes.

- Export realms to JSON (`kc.sh export`) and store in git, keeping secrets external.
- On Kubernetes, use the **Keycloak Operator** with `KeycloakRealmImport` CRDs to declaratively provision realms.
- Drive repeatable changes through `kcadm.sh` scripts or the Admin REST API in CI/CD.

### Upgrades

Keycloak releases frequently (the 26.x line is current in 2026). A safe upgrade procedure:

1. Read the **Upgrading Guide** and **Release Notes** for the target version; note breaking changes.
2. **Back up the database** before any upgrade.
3. Upgrade in a **staging** environment first and run smoke tests.
4. Database schema migrations run automatically on first start of the new version — never run two different versions against the same DB simultaneously during migration.
5. Roll nodes one at a time; rebuild images with the matching version (`kc.sh build`).

```bash
# Backup first, then start the new version (auto-migrates schema)
pg_dump -Fc keycloak > keycloak-$(date +%F).dump
bin/kc.sh start --optimized   # new version migrates the schema on startup
```

### Disaster Recovery

- **RPO/RTO**: define them and test against them. Daily DB backups plus PITR (point-in-time recovery) cover most needs.
- **Backups must include**: the database (authoritative) and your version-controlled realm/config exports. The Infinispan cache is volatile and need not be backed up.
- **Restore drills**: periodically restore into an isolated environment to validate backups actually work.
- **Multi-site**: for the strictest availability, run active-passive across data centers with external Infinispan and DB replication.

### Production Readiness Checklist

| Category | Item |
|----------|------|
| Distribution | Quarkus, pre-built with `--optimized` |
| Database | PostgreSQL, redundant, TLS, tuned pool, daily backups |
| HA | ≥2 nodes, LB with health checks + sticky sessions |
| Cache | Production Infinispan with working discovery |
| Security | TLS end-to-end, fixed hostname, admin MFA, short tokens, brute-force on |
| Observability | Metrics, health probes, events to SIEM, structured logs |
| Config | Version-controlled realm exports / Operator CRDs |
| Lifecycle | Tested staging upgrades, DB backup before upgrade, restore drills |

### Key Takeaways

- Keycloak is **stateful**: run **≥2 nodes** sharing a **redundant database**, behind a load balancer with **health checks and sticky sessions**.
- Make **PostgreSQL** robust: TLS, tuned connection pool, **daily backups**, tested restores.
- Use the **production Infinispan** cache with correct discovery; use **external Infinispan** for multi-site DR.
- Instrument everything: **metrics, health probes, events, and structured logs** with alerting on auth and DB KPIs.
- Manage configuration **as code** (exports in git, Operator `KeycloakRealmImport`) and run repeatable changes via CLI/API.
- Upgrade carefully: **back up first**, stage, never mix versions on one DB mid-migration, and rehearse **disaster recovery**.
