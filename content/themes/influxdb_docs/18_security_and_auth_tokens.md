# InfluxDB
## 18. Security and Auth Tokens

### The Security Model

InfluxDB uses **token-based authentication and authorization**. Every write and query must present a valid token. In **InfluxDB 3**, authorization is **enabled by default** the moment you start a server — you cannot do anything until you create the first admin token.

### Token Types in InfluxDB 3

| Token type | Capability |
|------------|------------|
| **Operator (admin) token** | Full control over the server — create tokens, databases, triggers, everything |
| **Admin token** | Administrative privileges (Enterprise supports multiple admin tokens) |
| **Resource / fine-grained token** | Scoped permissions on specific databases and actions (Enterprise) |

### Creating the First Admin (Operator) Token

After starting the server, create the operator token:

```bash
influxdb3 create token --admin
```

The token string is **displayed only at creation and cannot be retrieved later** — store it in a secrets manager immediately. Provide it to subsequent commands:

```bash
export INFLUXDB3_AUTH_TOKEN="apiv3_xxxxxxxxxxxx"
# All influxdb3 CLI commands now authenticate automatically
```

Or pass it explicitly:

```bash
influxdb3 query --token "apiv3_xxx" --database sensors "SELECT 1"
```

### Fine-Grained Tokens (Enterprise)

InfluxDB 3 Enterprise supports **scoped tokens** with specific permissions, so applications get least-privilege access:

```bash
# A token that can only read and write a specific database
influxdb3 create token \
  --permission "db:sensors:read,write" \
  --name app-sensors-rw
```

```bash
# A read-only token for a dashboard
influxdb3 create token \
  --permission "db:sensors:read" \
  --name grafana-readonly
```

Permissions are expressed as resource:scope:actions. Manage tokens with:

```bash
influxdb3 show tokens
influxdb3 delete token --name app-sensors-rw
```

### Using Tokens over HTTP

All API requests send the token in the `Authorization` header:

```bash
curl "http://localhost:8181/api/v3/query_sql" \
  -H "Authorization: Bearer apiv3_xxxxxxxxxxxx" \
  --data-urlencode "db=sensors" \
  --data-urlencode "q=SELECT 1"
```

### Tokens in InfluxDB 2.x

v2 has a mature token system tied to **organizations**:

```bash
# Create an all-access token
influx auth create --org my-org --all-access

# Create a scoped read/write token for a bucket
influx auth create --org my-org \
  --read-bucket BUCKET_ID --write-bucket BUCKET_ID

# List and delete
influx auth list --org my-org
influx auth delete --id AUTH_ID
```

v2 distinguishes **operator**, **all-access**, and **read/write** token scopes per bucket.

### Authentication in InfluxDB 1.x

v1 uses **username/password** with admin and non-admin users, plus per-database privileges:

```sql
CREATE USER admin WITH PASSWORD 'secret' WITH ALL PRIVILEGES
CREATE USER reader WITH PASSWORD 'secret'
GRANT READ ON "telegraf" TO "reader"
```

Authentication must be explicitly enabled in the v1 config (`auth-enabled = true`).

### Transport Security (TLS)

Always encrypt traffic in production. InfluxDB 3 supports TLS directly:

```bash
influxdb3 serve --node-id host01 --object-store file --data-dir ~/.influxdb3 \
  --tls-cert /etc/influxdb3/cert.pem \
  --tls-key  /etc/influxdb3/key.pem
```

Alternatively terminate TLS at a reverse proxy (NGINX/HAProxy) or load balancer.

### Token Hygiene and Best Practices

| Practice | Why |
|----------|-----|
| Least privilege | Give each app/dashboard only the scope it needs |
| One token per consumer | Enables targeted rotation and revocation |
| Store in a secrets manager | Never hard-code tokens in source or config |
| Rotate regularly | Limit blast radius of leaks |
| Use TLS everywhere | Prevent token interception |
| Audit and revoke | Remove unused tokens promptly |
| Separate admin from app tokens | Apps should never use the operator token |

### Network and Operational Security

- Restrict the InfluxDB port (8181/8086) with firewalls/security groups to known clients.
- Run behind a reverse proxy for TLS, rate limiting, and IP allow-listing.
- Secure the **object store** (bucket policies, encryption at rest, scoped credentials).
- Encrypt backups and protect the catalog store.

### Key Takeaways

- InfluxDB 3 is **secure by default**: create the **operator token** first; it is shown **only once**.
- Use **fine-grained, least-privilege tokens** (Enterprise) — one per consumer — and avoid using admin tokens in apps.
- v2 uses org-scoped tokens (`influx auth`); v1 uses username/password with per-database grants.
- Always enable **TLS**, store tokens in a secrets manager, rotate them, and lock down the network and object store.
