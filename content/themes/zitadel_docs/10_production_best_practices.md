# Zitadel
## 10. Production Best Practices

This final chapter consolidates operational guidance for running Zitadel reliably and securely in production — covering high availability, the database, networking/TLS, secrets, observability, backups, and a go-live checklist. It applies to self-hosting; **Zitadel Cloud** handles most of these for you.

### 10.1 High Availability

Zitadel API nodes are **stateless** — all state lives in PostgreSQL — so HA is achieved by running multiple replicas behind a load balancer against a highly available database.

- Run **3+ Zitadel replicas** across availability zones (Kubernetes `replicaCount: 3` or more).
- Use a **highly available PostgreSQL** (managed service or replicated cluster with automated failover).
- Put a load balancer / ingress in front that supports **HTTP/2 and gRPC** so the gRPC APIs work.

```bash
helm upgrade --install my-zitadel zitadel/zitadel \
  --namespace zitadel \
  --set replicaCount=3 \
  --set zitadel.configmapConfig.ExternalSecure=true
```

### 10.2 Database

PostgreSQL is the system of record — treat it as tier-1.

| Concern | Recommendation |
|---------|----------------|
| **Version** | A current supported major (e.g. 15/16/17) |
| **HA** | Primary + replicas with automated failover |
| **TLS** | Enforce `verify-full` between Zitadel and DB |
| **Connections** | Tune Zitadel's connection pool to DB limits |
| **Resources** | Provision for password-hashing CPU load |

```yaml
Database:
  postgres:
    Host: pg-primary.internal
    Port: 5432
    Database: zitadel
    MaxOpenConns: 20
    MaxIdleConns: 10
    User:
      Username: zitadel
      Password: ${DB_PASSWORD}
      SSL:
        Mode: verify-full
        RootCert: /etc/zitadel/pg-ca.pem
```

### 10.3 Networking, TLS & External URL

- Serve Zitadel over **HTTPS** and set **ExternalSecure: true**.
- Make **ExternalDomain / ExternalPort** exactly match the public URL — mismatches break OIDC issuer and redirect validation.
- Terminate TLS at Zitadel or at a proxy; if at a proxy, keep `TLS.Enabled: false` in Zitadel and ensure correct forwarded headers.
- Restrict admin/System API exposure to trusted networks where feasible.

### 10.4 Secrets Management

- The **32-byte masterkey** must be stable and secret; rotating it requires re-encryption — store it in a secrets manager (Vault, cloud KMS, Kubernetes Secret with encryption at rest), never in source control.
- Store DB credentials, IdP secrets, and PATs in a secrets manager and inject via env vars.
- Set **expirations on all PATs** and rotate service-account keys regularly.

### 10.5 Observability

- Scrape Zitadel **metrics** and dashboard latency, error rates, and DB health.
- Ship **structured logs** to a central system; Actions can emit custom audit logs (e.g. per user-create/auth).
- Configure **Service Ping** / telemetry per your policy.
- Probe **`/debug/healthz`** for liveness/readiness in Kubernetes.

```yaml
livenessProbe:
  httpGet: { path: /debug/healthz, port: 8080 }
readinessProbe:
  httpGet: { path: /debug/ready, port: 8080 }
```

### 10.6 Backup & Disaster Recovery

- Back up **PostgreSQL** regularly (e.g. `pg_dump` / continuous WAL archiving / PITR) and **test restores**.
- Securely back up the **masterkey** — without it, encrypted data is unrecoverable even with a DB backup.
- Document RPO/RTO and rehearse a full restore (DB + masterkey + config).

```bash
pg_dump --format=custom --dbname=zitadel --file=zitadel-$(date +%F).dump
```

### 10.7 Break-Glass Access

Create a dedicated **service account with `IAM_OWNER` and a PAT** so you can manage the instance via the Management/Admin API if a misconfigured Action or custom CSS breaks the Console UI. Store this PAT offline/in a vault and audit its use.

### 10.8 Quotas & Rate Limiting

For multi-tenant platforms, enforce **quotas** on authenticated requests and **action run-seconds** so one tenant or a faulty Action cannot exhaust capacity. Combine with Actions-based or proxy-level rate limiting for abusive IPs.

### 10.9 Upgrades

- Track the **release cycle**; v4 is the current major line. Pin a specific stable image tag rather than `latest` in production.
- Read release notes for **breaking changes** before upgrading; the **init/setup** phases apply migrations automatically on start.
- Upgrade in a **staging instance** first, then production; keep a tested rollback (DB snapshot) ready.

### 10.10 Security Hardening Checklist

| Area | Action |
|------|--------|
| Transport | HTTPS everywhere; `ExternalSecure: true`; HSTS at proxy |
| Auth | Force MFA via login policy; prefer passkeys |
| Tokens | Short access-token TTL; introspection where revocation matters |
| Service accounts | Private-key JWT over secrets; expire and rotate PATs |
| Policies | Strong password complexity + lockout |
| Database | TLS `verify-full`; least-privilege DB user |
| Secrets | Masterkey + creds in a vault, never in VCS |
| Audit | Centralize logs; leverage the event store |

### 10.11 Go-Live Checklist

- [ ] 3+ stateless replicas behind an HTTP/2-capable load balancer
- [ ] HA PostgreSQL with TLS and tuned connection pool
- [ ] `ExternalDomain/Port/Secure` match the public HTTPS URL
- [ ] Masterkey and all secrets in a secrets manager, backed up
- [ ] Automated DB backups + a **tested** restore procedure
- [ ] Health probes, metrics, and centralized logging wired up
- [ ] Force MFA, strong password + lockout policies enabled
- [ ] Break-glass `IAM_OWNER` service account + vaulted PAT
- [ ] Quotas configured for multi-tenant abuse protection
- [ ] Pinned stable image tag; staging-first upgrade process

### Key Takeaways

- Zitadel scales by running **stateless replicas** over a **highly available PostgreSQL**; the DB is tier-1.
- Match **ExternalDomain/Port/Secure** to the public HTTPS URL and use **TLS everywhere**, including DB (`verify-full`).
- Protect the **32-byte masterkey** in a vault and back it up — it is required to decrypt data after a restore.
- Wire **health probes, metrics, and centralized logs**; rehearse **backup/restore** for real DR confidence.
- Keep a **break-glass IAM_OWNER + PAT**, enforce **MFA and quotas**, and pin **stable image tags** with staging-first upgrades.
- Most of this is managed for you on **Zitadel Cloud** — self-host when you need full operational control.
