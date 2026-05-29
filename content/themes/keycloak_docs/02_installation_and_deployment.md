# Keycloak
## 2. Installation & Deployment

This chapter covers running Keycloak from a first local experiment through a container-based production-ready deployment. All examples target the **Quarkus distribution** (the only supported distribution as of the 26.x series in 2026). The legacy WildFly distribution is removed and must not be used.

### The Build/Start Lifecycle

The Quarkus distribution separates configuration into two phases:

- **`kc.sh build`**: an optimization step that bakes in build-time options (database vendor, enabled features, metrics). It produces an optimized server image.
- **`kc.sh start`**: launches the (ideally pre-built) server with runtime options (hostname, secrets, URLs).

Build-time options can be changed only by re-running `build`. Runtime options can change on every `start`. For containers, run `build` in your image build so production startup is fast and reproducible.

### Quick Start (Development Mode)

`start-dev` runs the server with an in-memory **H2** database, HTTP enabled, and relaxed hostname checks. It is for evaluation only and must never be used in production.

```bash
# Download and unpack the distribution (replace with current version)
curl -LO https://github.com/keycloak/keycloak/releases/download/26.6.0/keycloak-26.6.0.tar.gz
tar -xzf keycloak-26.6.0.tar.gz
cd keycloak-26.6.0

# Bootstrap a temporary admin (replaces deprecated KEYCLOAK_ADMIN env vars)
export KC_BOOTSTRAP_ADMIN_USERNAME=admin
export KC_BOOTSTRAP_ADMIN_PASSWORD=changeme

# Run in development mode
bin/kc.sh start-dev
```

The console is then available at `http://localhost:8080/admin`.

### Configuration Sources and Precedence

Keycloak resolves a configuration key from several sources. Precedence, from highest to lowest:

| Priority | Source | Example |
|----------|--------|---------|
| 1 | CLI argument | `--db=postgres` |
| 2 | Environment variable | `KC_DB=postgres` |
| 3 | `conf/keycloak.conf` file | `db=postgres` |
| 4 | User-defined defaults / built-in defaults | — |

Every option `xyz` maps to the CLI flag `--xyz`, the env var `KC_XYZ` (uppercase, dots/dashes to underscores), and the key `xyz` in `keycloak.conf`.

```properties
# conf/keycloak.conf — production database and hostname
db=postgres
db-url=jdbc:postgresql://db.internal:5432/keycloak
db-username=keycloak
# Prefer KC_DB_PASSWORD env var or a Vault reference over a plaintext value here

hostname=https://auth.example.com
proxy-headers=xforwarded
health-enabled=true
metrics-enabled=true
```

### Production Configuration

A production server requires three things to be set correctly: a real **database**, **TLS/hostname**, and an **admin account**.

#### Database

Supported vendors include **PostgreSQL** (recommended), MySQL/MariaDB, Microsoft SQL Server, and Oracle. The database vendor is a build-time option.

```bash
# Build the server optimized for PostgreSQL and metrics
bin/kc.sh build --db=postgres --metrics-enabled=true --health-enabled=true

# Start optimized, supplying runtime DB credentials via environment
export KC_DB_URL=jdbc:postgresql://db.internal:5432/keycloak
export KC_DB_USERNAME=keycloak
export KC_DB_PASSWORD='s3cr3t'
export KC_HOSTNAME=https://auth.example.com
bin/kc.sh start --optimized
```

The `--optimized` flag tells `start` that a `build` has already run, skipping the augmentation step for faster startup.

#### TLS and Hostname

In production Keycloak should serve HTTPS or sit behind a TLS-terminating reverse proxy. The `hostname` option fixes the public URL used in tokens, redirects, and metadata, preventing host-header attacks.

```bash
# Direct TLS termination by Keycloak
bin/kc.sh start --optimized \
  --hostname=https://auth.example.com \
  --https-certificate-file=/etc/keycloak/tls.crt \
  --https-certificate-key-file=/etc/keycloak/tls.key

# Behind a reverse proxy that terminates TLS and forwards X-Forwarded-* headers
bin/kc.sh start --optimized \
  --hostname=https://auth.example.com \
  --proxy-headers=xforwarded \
  --http-enabled=true
```

#### Bootstrap Admin

The first administrator is created via the bootstrap variables `KC_BOOTSTRAP_ADMIN_USERNAME` / `KC_BOOTSTRAP_ADMIN_PASSWORD` (the older `KEYCLOAK_ADMIN` variables are deprecated). After first login, create a named admin user and remove or rotate the bootstrap account.

### Docker Deployment

The official image is `quay.io/keycloak/keycloak`. The recommended pattern is a two-stage build that runs `kc.sh build` at image build time.

```dockerfile
# Stage 1: optimize the server
FROM quay.io/keycloak/keycloak:26.6.0 AS builder
ENV KC_DB=postgres
ENV KC_HEALTH_ENABLED=true
ENV KC_METRICS_ENABLED=true
RUN /opt/keycloak/bin/kc.sh build

# Stage 2: runtime image
FROM quay.io/keycloak/keycloak:26.6.0
COPY --from=builder /opt/keycloak/ /opt/keycloak/
ENTRYPOINT ["/opt/keycloak/bin/kc.sh"]
CMD ["start", "--optimized"]
```

```yaml
# docker-compose.yml — Keycloak with PostgreSQL
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_DB: keycloak
      POSTGRES_USER: keycloak
      POSTGRES_PASSWORD: keycloak
    volumes:
      - pgdata:/var/lib/postgresql/data

  keycloak:
    image: quay.io/keycloak/keycloak:26.6.0
    command: ["start", "--optimized"]
    environment:
      KC_DB: postgres
      KC_DB_URL: jdbc:postgresql://postgres:5432/keycloak
      KC_DB_USERNAME: keycloak
      KC_DB_PASSWORD: keycloak
      KC_HOSTNAME: https://auth.example.com
      KC_PROXY_HEADERS: xforwarded
      KC_HTTP_ENABLED: "true"
      KC_BOOTSTRAP_ADMIN_USERNAME: admin
      KC_BOOTSTRAP_ADMIN_PASSWORD: changeme
    ports:
      - "8080:8080"
    depends_on:
      - postgres

volumes:
  pgdata:
```

### Health and Readiness

With `health-enabled=true`, Keycloak exposes management endpoints (by default on the separate management port 9000):

| Endpoint | Purpose |
|----------|---------|
| `/health/live` | Liveness — the process is running |
| `/health/ready` | Readiness — DB connection and caches are ready |
| `/health/started` | Startup completed |
| `/metrics` | Prometheus metrics (when `metrics-enabled=true`) |

```bash
curl -s http://localhost:9000/health/ready
# {"status":"UP","checks":[...]}
```

### Kubernetes

For Kubernetes, the **Keycloak Operator** (installable via OLM) manages `Keycloak` and `KeycloakRealmImport` custom resources, handling deployment, the database connection, TLS, and rolling upgrades. It is the recommended approach for cluster-native deployments and integrates with the build/start lifecycle described above.

### Key Takeaways

- Always use the **Quarkus distribution**; WildFly is removed.
- Understand the **build (build-time options) vs. start (runtime options)** split; use `--optimized` in production.
- `start-dev` and the H2 database are for evaluation only; production needs **PostgreSQL** (or another supported RDBMS), TLS, and a real hostname.
- Configure via CLI > env var (`KC_*`) > `keycloak.conf`, in that precedence order.
- Containerize with a two-stage Dockerfile that runs `kc.sh build`; enable `health` and `metrics` for observability.
- On Kubernetes, prefer the **Keycloak Operator** with `Keycloak`/`KeycloakRealmImport` CRDs.
