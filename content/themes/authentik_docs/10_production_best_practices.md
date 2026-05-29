# Authentik
## 10. Production Best Practices

Running authentik as the front door to every application means it must be **secure, available, and observable**. This final chapter consolidates the operational guidance for production: hardening, high availability, backups, monitoring, MFA strategy, upgrades, and a go-live checklist.

### Secure the Foundations

#### Protect the akadmin account

The default **`akadmin`** superuser is the highest-value target.

- Set a long, unique password during initial setup and store it in a vault.
- **Enable MFA** on it immediately (WebAuthn/passkey preferred).
- Consider creating named admin accounts via RBAC and reserving `akadmin` as a break-glass account.

#### Always use TLS

- Terminate **TLS** at a reverse proxy or use authentik's built-in HTTPS (port 9443) with a real certificate.
- Forward `Host` and `X-Forwarded-*` headers so redirect URLs are correct.
- Enable **HSTS** at the edge.

#### Secrets management

- Generate `AUTHENTIK_SECRET_KEY` with high entropy and **never change it casually** — rotating invalidates sessions and signed data.
- Keep `PG_PASS`, SMTP credentials, and API tokens in a **secrets manager**, never in Git.

### Multi-Factor Authentication Strategy

Enforce MFA through the **flow engine**, not per app, so coverage is uniform.

- Prefer **WebAuthn / passkeys** (phishing-resistant) over TOTP, and TOTP over SMS/email OTP.
- Use an **Authenticator Validation** stage gated by an **expression policy** to require MFA for privileged groups, sensitive apps, or risky contexts.
- In **2026.5**, the Authenticator Validation stage can **throttle repeated failed** email/SMS OTP attempts — keep this enabled.
- Pair MFA with **device-based conditional access** (Enterprise) using the Fleet or Google Chrome Device Trust connectors to require compliant devices.

```python
# Require MFA for admins or for the finance app, regardless of group
app = context.get("application")
if app and app.slug == "finance":
    return True
return ak_is_group_member(request.user, name="admins")
```

### Defense in Depth: Policies

- Add a **Password policy** enforcing length, complexity, and a **HaveIBeenPwned** check.
- Use the **Reputation policy** to throttle/block IPs and usernames with repeated failures.
- Apply **GeoIP/ASN policies** to restrict or step-up logins from unexpected locations.
- Bind a **Deny** stage as a final guard where appropriate.

### High Availability

authentik scales horizontally; design for redundancy.

| Component | HA approach |
|-----------|-------------|
| **server** | Run multiple stateless replicas behind a load balancer |
| **worker** | Run multiple replicas; tasks are queued via Redis |
| **PostgreSQL** | Managed/replicated cluster with failover (primary + standby) |
| **Redis** | Redis Sentinel or managed Redis with replication |
| **Outposts** | Multiple replicas per outpost, near the apps they protect |

In Kubernetes, set **resource requests/limits**, configure **liveness/readiness probes**, use a **PodDisruptionBudget**, and prefer **external managed PostgreSQL/Redis** over the bundled charts.

```yaml
# Helm values: scale and probe configuration
server:
  replicas: 3
  resources:
    requests: { cpu: "250m", memory: "512Mi" }
    limits:   { cpu: "1",    memory: "1Gi" }
worker:
  replicas: 2
postgresql:
  enabled: false   # use external managed DB
redis:
  enabled: false   # use external managed cache
```

> The **2026.5** worker uses a **Rust entrypoint**, cutting roughly **200 MB per worker** and using one fewer PostgreSQL connection — a meaningful saving when running several worker replicas.

### Backups and Disaster Recovery

PostgreSQL is the system of record — **back it up regularly and test restores**.

```bash
# Logical backup of the authentik database
docker compose exec postgresql \
  pg_dump -U authentik authentik | gzip > authentik-$(date +%F).sql.gz
```

- Back up the **media volume** (uploaded icons, certificates) too.
- Store `AUTHENTIK_SECRET_KEY` and `PG_PASS` securely — a restore is useless without them.
- Manage all configuration via **Blueprints in Git** so the *config* can be recreated independently of the database.
- Document and rehearse a **restore runbook**; verify a restored instance can issue tokens before declaring success.

### Monitoring and Observability

| Signal | Source |
|--------|--------|
| **Liveness** | `/-/health/live/` |
| **Readiness** | `/-/health/ready/` |
| **Metrics** | `/-/metrics/` (Prometheus, default port 9300) |
| **Audit events** | `/api/v3/events/events/` |
| **Logs** | Container stdout (structured JSON) |

- Scrape **Prometheus** metrics and build dashboards for login rate, errors, and worker queue depth.
- Ship structured logs to a central system (Loki, ELK).
- Create **Notification rules** with **Event Matcher** policies to alert on failed logins, permission changes, new superusers, and outpost disconnects.

### Performance and Scaling Tips

- Size **PostgreSQL connections** for your replica count; use a pooler (PgBouncer) under heavy load.
- Keep **Redis** healthy — it backs sessions and the task queue; an unavailable Redis degrades logins.
- Set sensible **token and session lifetimes**; overly long sessions increase exposure.
- Use `skip_path_regex` on proxy providers to avoid auth-checking static assets.

### Upgrade Discipline

- **Pin image tags** (e.g., `2026.5`) and upgrade deliberately on the **three-month cadence**.
- Read **release notes** for breaking changes before every upgrade.
- **Back up PostgreSQL first**; migrations run automatically on server startup.
- Upgrade in **staging**, smoke-test login + a representative app of each protocol, then promote.
- Keep **outposts on the same version** as the core server.

### Production Go-Live Checklist

- [ ] `akadmin` has a vaulted password and MFA enabled (or is break-glass only).
- [ ] TLS everywhere with correct forwarded headers and HSTS.
- [ ] `AUTHENTIK_SECRET_KEY` / `PG_PASS` stored in a secrets manager.
- [ ] MFA enforced via flow policies for privileged users/apps.
- [ ] Password + Reputation (+ GeoIP) policies active.
- [ ] PostgreSQL and Redis are HA/managed; server & worker have multiple replicas.
- [ ] Automated, **tested** PostgreSQL + media backups; restore runbook documented.
- [ ] Prometheus metrics scraped; logs centralized; alert rules in place.
- [ ] Configuration managed as **Blueprints/Terraform in Git**.
- [ ] Image tags pinned; staging-first upgrade process defined.
- [ ] Incident plan documented (including the Account Lockdown panic button).

### Key Takeaways

- Harden the **`akadmin`** account, enforce **TLS**, and protect **secrets** — these are non-negotiable.
- Enforce **phishing-resistant MFA** centrally via the flow engine, layered with **Password/Reputation/GeoIP** policies.
- Achieve **HA** with multiple **server/worker** replicas plus **managed, replicated PostgreSQL and Redis**.
- **Back up PostgreSQL and media, test restores**, and keep configuration as **code in Git**.
- Monitor via **health endpoints, Prometheus metrics, and the event log**; upgrade **deliberately** on the three-month cadence with staging validation.
