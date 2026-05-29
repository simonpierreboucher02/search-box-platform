# Authentik
## 2. Installation and Deployment

This chapter walks through deploying authentik in production-grade ways: with **Docker Compose** for single-host installs and small teams, and with the official **Helm chart on Kubernetes** for scalable, highly available clusters. It also covers the required configuration, secrets, reverse-proxy/TLS, and post-install setup.

### System Requirements

authentik is comfortable on modest hardware but scales with traffic.

| Resource | Minimum | Recommended |
|----------|---------|-------------|
| CPU | 2 cores | 4+ cores |
| RAM | 2 GB | 4 GB+ |
| Database | PostgreSQL 14+ | PostgreSQL 15/16 |
| Cache | Redis 6+ | Redis 7 |
| Storage | 5 GB | 20 GB+ (logs, media) |

The two runtime processes are the **server** (UI/API/flow engine) and the **worker** (background tasks), both backed by **PostgreSQL** and **Redis**.

### Docker Compose Installation

This is the official and most common deployment for single hosts.

#### 1. Download the compose file

```bash
# Linux
wget https://docs.goauthentik.io/compose.yml

# macOS
curl -O https://docs.goauthentik.io/compose.yml
```

#### 2. Generate required secrets into `.env`

authentik requires two secrets: the PostgreSQL password and the application secret key.

```bash
echo "PG_PASS=$(openssl rand -base64 36 | tr -d '\n')" >> .env
echo "AUTHENTIK_SECRET_KEY=$(openssl rand -base64 60 | tr -d '\n')" >> .env
```

> Treat `AUTHENTIK_SECRET_KEY` like a master key. Rotating it invalidates existing sessions and signed cookies.

#### 3. Set the exposed ports (optional)

By default authentik listens internally on **9000 (HTTP)** and **9443 (HTTPS)**. To bind standard web ports, add to `.env`:

```bash
COMPOSE_PORT_HTTP=80
COMPOSE_PORT_HTTPS=443
```

#### 4. Enable email (recommended)

Add SMTP settings to `.env` so recovery and notification flows can send mail:

```bash
AUTHENTIK_EMAIL__HOST=smtp.example.com
AUTHENTIK_EMAIL__PORT=587
AUTHENTIK_EMAIL__USERNAME=authentik@example.com
AUTHENTIK_EMAIL__PASSWORD=changeme
AUTHENTIK_EMAIL__USE_TLS=true
AUTHENTIK_EMAIL__FROM=authentik@example.com
```

Note the **double underscore** convention: nested config keys map from `AUTHENTIK_<SECTION>__<KEY>`.

#### 5. Pull and start

```bash
docker compose pull
docker compose up -d
```

The compose file defines four services: **server**, **worker**, **postgresql**, and **redis**.

#### 6. Initial setup

Open `http://<host>:9000/if/flow/initial-setup/` in your browser. You will set the password for the default **`akadmin`** superuser. After that, the admin interface lives at `/if/admin/` and the user library at `/if/user/`.

#### Example: trimmed compose excerpt

```yaml
services:
  server:
    image: ghcr.io/goauthentik/server:2026.5
    command: server
    environment:
      AUTHENTIK_SECRET_KEY: ${AUTHENTIK_SECRET_KEY}
      AUTHENTIK_POSTGRESQL__HOST: postgresql
      AUTHENTIK_POSTGRESQL__USER: authentik
      AUTHENTIK_POSTGRESQL__PASSWORD: ${PG_PASS}
      AUTHENTIK_REDIS__HOST: redis
    ports:
      - "${COMPOSE_PORT_HTTP:-9000}:9000"
      - "${COMPOSE_PORT_HTTPS:-9443}:9443"
    depends_on: [postgresql, redis]
    volumes:
      - ./media:/media
      - ./custom-templates:/templates
  worker:
    image: ghcr.io/goauthentik/server:2026.5
    command: worker
    environment:
      AUTHENTIK_SECRET_KEY: ${AUTHENTIK_SECRET_KEY}
      AUTHENTIK_POSTGRESQL__HOST: postgresql
      AUTHENTIK_POSTGRESQL__PASSWORD: ${PG_PASS}
      AUTHENTIK_REDIS__HOST: redis
    user: root
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock  # for managed outposts
      - ./media:/media
    depends_on: [postgresql, redis]
```

> **Pin a specific image tag** (e.g. `2026.5`) in production rather than `latest` so upgrades are deliberate.

### Upgrading (Docker Compose)

```bash
wget -O compose.yml https://docs.goauthentik.io/compose.yml   # refresh template
# bump the image tag if needed, then:
docker compose pull
docker compose up -d
```

Database migrations run automatically on the **server** container at startup. Always **back up PostgreSQL** before upgrading and read the release notes for breaking changes.

### Kubernetes Deployment (Helm)

The supported way to run authentik on Kubernetes is the official Helm chart.

#### 1. Add the repository

```bash
helm repo add authentik https://charts.goauthentik.io
helm repo update
```

#### 2. Create a `values.yaml`

```yaml
authentik:
  secret_key: "<output of: openssl rand -base64 60>"
  error_reporting:
    enabled: false
  postgresql:
    password: "<strong-db-password>"

server:
  ingress:
    enabled: true
    ingressClassName: nginx
    hosts:
      - host: auth.example.com
        paths:
          - path: "/"
            pathType: Prefix
    tls:
      - hosts: [auth.example.com]
        secretName: authentik-tls

# Bundled dependencies (or point to external instances)
postgresql:
  enabled: true
  auth:
    password: "<strong-db-password>"
redis:
  enabled: true
```

#### 3. Install

```bash
helm install authentik authentik/authentik \
  -f values.yaml -n authentik --create-namespace
```

For production, prefer **external managed PostgreSQL and Redis** (set `postgresql.enabled: false` / `redis.enabled: false` and supply connection details under `authentik.postgresql` / `authentik.redis`), enable multiple `server` and `worker` replicas, and configure resource requests/limits.

### Reverse Proxy and TLS

In production authentik should sit behind a reverse proxy (nginx, Traefik, Caddy) or a Kubernetes Ingress terminating TLS. Key requirements:

- Forward the original `Host` header and `X-Forwarded-*` headers so authentik builds correct redirect URLs.
- Support **WebSockets** (used by outposts and the live UI).
- Optionally let authentik use its built-in **HTTPS on 9443** with a Let's Encrypt certificate uploaded as a **certificate-key pair** in the admin UI.

```nginx
location / {
    proxy_pass              https://authentik-server:9443;
    proxy_set_header        Host $host;
    proxy_set_header        X-Forwarded-Proto $scheme;
    proxy_set_header        X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_http_version      1.1;
    proxy_set_header        Upgrade $http_upgrade;
    proxy_set_header        Connection "upgrade";
}
```

### Health and Readiness

authentik exposes endpoints suitable for liveness/readiness probes:

| Endpoint | Purpose |
|----------|---------|
| `/-/health/live/` | Liveness — process is up |
| `/-/health/ready/` | Readiness — DB and cache reachable |
| `/-/metrics/` | Prometheus metrics (separate port, default 9300) |

### Key Takeaways

- **Docker Compose** is the fastest path: download `compose.yml`, generate `PG_PASS` and `AUTHENTIK_SECRET_KEY`, then `docker compose up -d`.
- Complete first-run setup at `/if/flow/initial-setup/` and secure the **`akadmin`** account immediately.
- Use the **official Helm chart** for Kubernetes; prefer **external PostgreSQL/Redis** and multiple replicas in production.
- Always run behind a **TLS-terminating reverse proxy** with proper forwarded headers and WebSocket support.
- **Pin image tags**, **back up the database before upgrades**, and wire up **health/readiness probes**.
