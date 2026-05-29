# FusionAuth
## 10. Production Best Practices

Running FusionAuth as the front door to your applications means treating it as
**critical infrastructure**. This final chapter consolidates operational, security, and
reliability practices for taking a deployment from a working prototype to a hardened production
system.

### Deployment Topology

| Concern | Recommendation |
|---------|----------------|
| **Compute** | Run multiple `fusionauth-app` instances behind a load balancer for HA. The app is stateless; state lives in the DB and search. |
| **Database** | Use managed **PostgreSQL** with automated backups, point-in-time recovery, and a read-tolerant failover. The DB is the source of truth. |
| **Search** | Use a dedicated **Elasticsearch/OpenSearch** cluster for large user bases; reindex is supported. |
| **TLS** | Terminate TLS at the load balancer or proxy; never serve login over plain HTTP. |
| **Version pinning** | Pin the exact image tag (e.g. `1.66.0`), not `latest`, and upgrade deliberately. |

```yaml
# Production-leaning environment for fusionauth-app
environment:
  FUSIONAUTH_APP_RUNTIME_MODE: production
  FUSIONAUTH_APP_MEMORY: 2048M
  DATABASE_URL: jdbc:postgresql://pg-primary:5432/fusionauth
  SEARCH_TYPE: elasticsearch
  SEARCH_SERVERS: https://opensearch:9200
  FUSIONAUTH_APP_URL: https://auth.acme.com
```

### Configuration as Code

- Use **Kickstart** to bootstrap new environments reproducibly; keep `kickstart.json` in source
  control.
- Manage ongoing config drift through the **REST API** or an IaC provider (e.g. the FusionAuth
  Terraform/Pulumi providers) so staging and production stay in sync.
- Never hand-edit production through the UI without capturing the change in code.

### Secrets and Key Management

- Store the **admin API keys**, DB credentials, and client secrets in a secrets manager
  (Vault, AWS Secrets Manager, etc.), injected as environment variables — never committed.
- Use **scoped, least-privilege API keys**: limit each key to specific endpoints and a single
  tenant. Avoid super keys in application code.
- Use **Lambda Secrets** for sensitive values needed inside lambdas.
- Prefer **asymmetric JWT signing** (RSA/ECDSA/EdDSA) and plan **key rotation** via JWKS `kid`.
- Rotate the bootstrap/Kickstart API key immediately after first boot.

### Runtime Mode

Set `FUSIONAUTH_APP_RUNTIME_MODE=production`. This disables automatic schema migrations and the
Setup Wizard, preventing accidental destructive changes. Apply schema upgrades as a deliberate
maintenance step.

### Token and Session Hygiene

| Setting | Guidance |
|---------|----------|
| **Access token TTL** | Short (e.g. 5-15 min) so leaked tokens expire fast. |
| **Refresh token policy** | `SlidingWindow with maximum lifetime` balances UX and security. |
| **PKCE** | Require for all public clients (SPA, mobile). |
| **Redirect URIs** | Exact-match allowlist; no open wildcards. |
| **Client auth** | Require client secret or PKCE; never ship a confidential secret in a browser. |
| **DPoP** | Enable where clients support it to bind tokens to a key pair. |

### Security Hardening Checklist

- Enable **MFA** (prefer WebAuthn/passkeys and TOTP) and **contextual MFA** for risk-based
  challenges.
- Turn on **breached-password detection** and **advanced threat detection**; forward
  `user.login.suspicious` and `user.password.breach` to your **SIEM**.
- Enforce strong **password policies** (length first, then complexity) per tenant.
- Add **CAPTCHA** to public registration/login to deter bots.
- Keep `X-Frame-Options: DENY` on hosted pages; only allowlist origins you control.
- Restrict the **Admin UI** by network (VPN/allowlist) and require MFA for admin accounts.
- **Sign and verify webhooks**; restrict receivers to FusionAuth egress and TLS only.

### Observability

| Signal | Source |
|--------|--------|
| **Health/liveness** | `GET /api/status` (use for LB health checks). |
| **Metrics** | Expose JVM/app metrics (Prometheus-compatible scraping where available). |
| **Event log** | FusionAuth event log captures lambda `console.*` output and errors. |
| **Audit log** | Tracks admin actions for compliance. |
| **Webhooks → SIEM** | Stream security events for alerting and retention. |

```bash
# Lightweight load-balancer health check
curl -fsS http://localhost:9011/api/status > /dev/null && echo "healthy"
```

### Backup and Disaster Recovery

- The **database is the source of truth** — back it up with PITR; test restores regularly.
- Search indexes are **rebuildable** from the database via reindex, so they need lighter backup
  guarantees.
- Document and rehearse a **restore runbook**: restore DB, point app at it, reindex search,
  verify `/api/status` and a test login.
- Keep `kickstart.json` and IaC so an environment can be re-bootstrapped from scratch.

### Upgrades

- Read the **release notes** before upgrading; note breaking changes and required migrations.
- Upgrade **non-production first**, run smoke tests (login, token exchange, MFA, webhooks).
- In production, take a DB backup, run the app in a maintenance step that applies migrations,
  then resume traffic.
- Upgrade incrementally; avoid jumping many versions at once.

### Scaling Guidance

- Scale `fusionauth-app` **horizontally**; it is stateless.
- Watch DB connections and tune the pool; the database is the usual bottleneck.
- Offload user search to a dedicated **Elasticsearch/OpenSearch** cluster as user counts grow.
- Cache JWKS in resource servers and verify tokens **locally** to avoid hammering the IdP.

### Multi-Tenancy in Production

- Use **tenant-scoped API keys** so a compromised key cannot cross tenant boundaries.
- Set per-tenant **issuer**, password rules, themes, and MFA policy to match each customer's
  requirements.
- Always pass `X-FusionAuth-TenantId` (or rely on scoped keys) in tenant-aware automation.

### Production Readiness Checklist

- [ ] HA: multiple app instances behind a load balancer
- [ ] Managed PostgreSQL with PITR backups, restore tested
- [ ] Dedicated search cluster (if needed); reindex runbook
- [ ] `RUNTIME_MODE=production`, exact image version pinned
- [ ] Secrets in a manager; scoped least-privilege API keys; bootstrap key rotated
- [ ] Asymmetric JWT signing + rotation plan; short access TTLs; PKCE required
- [ ] MFA enforced for admins; contextual MFA; breach + threat detection on
- [ ] Webhooks signed and verified; security events → SIEM
- [ ] Health checks, metrics, audit log wired to monitoring
- [ ] Upgrade tested in non-prod; release notes reviewed
- [ ] Config as code (Kickstart + IaC) committed and reproducible

### Key Takeaways

- Treat FusionAuth as critical infrastructure: **stateless app behind a load balancer**, with a
  durable, backed-up **PostgreSQL** as the source of truth and a dedicated search cluster at
  scale.
- Run in **production runtime mode**, pin versions, and manage all configuration **as code**
  (Kickstart + IaC) for reproducibility.
- Keep secrets in a manager, use **scoped least-privilege API keys**, asymmetric JWT signing
  with rotation, short token lifetimes, and required PKCE.
- Harden with **MFA (passkeys/TOTP), contextual MFA, breach/threat detection, CAPTCHA, strong
  passwords**, and locked-down admin access.
- **Sign and verify webhooks**, stream security events to a SIEM, and wire health/metrics/audit
  logs into monitoring.
- Back up the DB with PITR, rehearse restores, upgrade non-prod first, and verify tokens
  locally against JWKS to scale cleanly.
