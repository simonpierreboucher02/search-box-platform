# Zitadel
## 2. Deployment (Self-Hosted & Cloud) & Setup

This chapter covers getting a running Zitadel instance: the fastest path with **Zitadel Cloud**, and the main **self-hosting** options — Docker Compose, Kubernetes/Helm, and the native binary. Self-hosted Zitadel is a single **Go** binary that requires a **PostgreSQL** database.

### 2.1 Option A — Zitadel Cloud

The quickest start is the managed service:

1. Sign up at the Zitadel Cloud portal and create an **instance** (you receive a domain like `https://my-org-abc123.zitadel.cloud`).
2. Log in to the **Console** with your initial admin account.
3. Create your first organization, project, and application — no infrastructure to manage.

Cloud handles PostgreSQL, scaling, backups, TLS, and upgrades. It is the recommended path for teams that do not need to operate the database themselves.

### 2.2 Prerequisites for Self-Hosting

| Requirement | Detail |
|-------------|--------|
| **Database** | PostgreSQL (a recent supported major version, e.g. 15/16/17) |
| **CPU/RAM (test)** | 1 CPU + 512 MB is enough for evaluation |
| **CPU/RAM (prod)** | More, primarily for password hashing throughput |
| **TLS** | Required in production (terminate at Zitadel or a proxy) |
| **Masterkey** | A 32-byte key used to encrypt secrets at rest |

The **masterkey** is mandatory. It must be exactly **32 bytes** and is supplied via `--masterkey`, the `ZITADEL_MASTERKEY` env var, or a key file. Keep it secret and stable — losing it makes encrypted data unrecoverable.

```bash
# Generate a 32-character masterkey
LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 32; echo
```

### 2.3 Quick Start — Docker Compose

The fastest self-hosted evaluation uses Docker Compose with a bundled PostgreSQL. A minimal `docker-compose.yaml`:

```yaml
services:
  zitadel:
    image: ghcr.io/zitadel/zitadel:latest
    command: 'start-from-init --masterkey "MasterkeyNeedsToHave32Characters" --tlsMode disabled'
    environment:
      ZITADEL_DATABASE_POSTGRES_HOST: db
      ZITADEL_DATABASE_POSTGRES_PORT: 5432
      ZITADEL_DATABASE_POSTGRES_DATABASE: zitadel
      ZITADEL_DATABASE_POSTGRES_USER_USERNAME: zitadel
      ZITADEL_DATABASE_POSTGRES_USER_PASSWORD: zitadel
      ZITADEL_DATABASE_POSTGRES_USER_SSL_MODE: disable
      ZITADEL_DATABASE_POSTGRES_ADMIN_USERNAME: postgres
      ZITADEL_DATABASE_POSTGRES_ADMIN_PASSWORD: postgres
      ZITADEL_DATABASE_POSTGRES_ADMIN_SSL_MODE: disable
      ZITADEL_EXTERNALSECURE: false
    depends_on:
      db:
        condition: service_healthy
    ports:
      - '8080:8080'

  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U postgres']
      interval: 5s
      timeout: 5s
      retries: 5
    volumes:
      - data:/var/lib/postgresql/data

volumes:
  data:
```

```bash
docker compose up -d
# Console available at http://localhost:8080/ui/console
```

> `start-from-init` runs the **init** (database setup) and **setup** (instance bootstrap) phases, then **start**. Use `start` alone once initialization is complete.

### 2.4 The Lifecycle Commands

Zitadel separates database/instance bootstrap from the running server:

| Command | What it does |
|---------|--------------|
| `zitadel init` | Creates DB, users, schema |
| `zitadel setup` | Bootstraps the first instance, org, admin |
| `zitadel start` | Runs the API/Console server |
| `zitadel start-from-init` | init + setup + start (one shot) |
| `zitadel start-from-setup` | setup + start |

### 2.5 Configuration — Files & Environment Variables

Zitadel is configured via YAML config files (`--config`), a setup "steps" file (`--steps`), and **environment variables**. Env vars use the prefix `ZITADEL_` and underscores mirror the YAML nesting. Example `zitadel.yaml`:

```yaml
ExternalDomain: auth.example.com
ExternalPort: 443
ExternalSecure: true
TLS:
  Enabled: false        # terminate TLS at a reverse proxy
Database:
  postgres:
    Host: db.internal
    Port: 5432
    Database: zitadel
    User:
      Username: zitadel
      Password: ${DB_PASSWORD}
      SSL:
        Mode: verify-full
```

Bootstrap the first admin via a steps file:

```yaml
# init-steps.yaml
FirstInstance:
  Org:
    Human:
      UserName: admin
      Password: 'ChangeMe!2026'
      Email:
        Address: admin@example.com
        Verified: true
```

```bash
zitadel start-from-init \
  --config zitadel.yaml \
  --steps init-steps.yaml \
  --masterkey "$ZITADEL_MASTERKEY"
```

### 2.6 Kubernetes with the Official Helm Chart

For high availability, run multiple stateless Zitadel pods against a managed PostgreSQL using the official Helm chart:

```bash
helm repo add zitadel https://charts.zitadel.com
helm repo update

helm install my-zitadel zitadel/zitadel \
  --namespace zitadel --create-namespace \
  --set zitadel.masterkey="MasterkeyNeedsToHave32Characters" \
  --set zitadel.configmapConfig.ExternalDomain="auth.example.com" \
  --set zitadel.configmapConfig.ExternalSecure=true \
  --set replicaCount=3
```

Front the Service with an Ingress/Gateway that supports **gRPC and HTTP/2** so the gRPC APIs work end to end.

### 2.7 ExternalDomain, Port & Secure

Three settings drive how Zitadel builds URLs (issuer, redirect validation, links). They must match how clients reach the instance:

- **ExternalDomain** — public hostname (e.g. `auth.example.com`).
- **ExternalPort** — public port (usually `443`).
- **ExternalSecure** — `true` when served over HTTPS.

Mismatches here are the most common cause of OIDC redirect and issuer errors.

### 2.8 Verifying the Install

```bash
# Readiness / health
curl -s http://localhost:8080/debug/healthz

# OIDC discovery confirms issuer + endpoints
curl -s http://localhost:8080/.well-known/openid-configuration | jq .issuer
```

### Key Takeaways

- **Zitadel Cloud** is the fastest, zero-ops path; **self-hosting** needs only the Go binary plus **PostgreSQL**.
- A **32-byte masterkey** is mandatory and must remain secret and stable.
- Lifecycle is **init → setup → start**; `start-from-init` does all three for quick starts.
- Configure via **YAML + `ZITADEL_` env vars**; bootstrap the first admin with a **steps file**.
- Use the **official Helm chart** for HA on Kubernetes, with a gRPC/HTTP-2-capable ingress.
- Set **ExternalDomain/Port/Secure** to match the public URL to avoid OIDC issuer/redirect errors.
