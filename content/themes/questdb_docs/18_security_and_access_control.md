# QuestDB
## 18. Security And Access Control

Securing QuestDB spans **authentication**, **TLS encryption**, and **authorization (RBAC/ACL)**. The open-source edition offers basic auth and TLS-via-proxy patterns; **QuestDB Enterprise** adds fine-grained role-based access control, SSO, and TLS on every protocol.

### Authentication (Open Source)

The open-source edition provides built-in **admin** and **read-only** users for PGWire and the HTTP endpoints, with HTTP Basic Auth for the REST API/Web Console:

```ini
# PGWire credentials
pg.user=admin
pg.password=strong-secret
pg.readonly.user.enabled=true
pg.readonly.user=ro
pg.readonly.password=ro-secret

# HTTP Basic Auth for REST + Web Console
http.user=admin
http.password=strong-secret
```

For ILP over TCP, authentication uses **JWK token** key pairs (elliptic-curve), configured with the public key on the server and the private key in the client.

### TLS Encryption

Always authenticate over **TLS** so credentials aren't exposed in transit. QuestDB supports **TLS 1.2 and 1.3**. In Enterprise, TLS is available on **all protocols and endpoints** (HTTP, PGWire, ILP):

```ini
# Enterprise TLS example
tls.enabled=true
http.tls.cert.path=/etc/questdb/certs/server.crt
http.tls.private.key.path=/etc/questdb/certs/server.key
```

In open source, a common pattern is to terminate TLS at a reverse proxy (nginx, Envoy) or load balancer in front of QuestDB.

### Role-Based Access Control (Enterprise)

Enterprise provides SQL-based **RBAC** with permissions at **database, table, column, and even row level** (row level via views). The model uses **users**, **groups**, **service accounts**, and granular **GRANT/REVOKE**.

#### Users And Service Accounts

```sql
CREATE USER analyst WITH PASSWORD 'secret';
ALTER USER analyst ENABLE;

-- Service accounts are non-interactive identities for apps
CREATE SERVICE ACCOUNT ingestor;
ALTER SERVICE ACCOUNT ingestor WITH TOKEN;  -- issue an auth token
```

#### Groups

```sql
CREATE GROUP readers;
ADD USER analyst TO readers;
```

#### Granting Permissions

```sql
-- Database-wide read
GRANT SELECT ON ALL TABLES TO readers;

-- Table-level write for the ingestor
GRANT INSERT, UPDATE ON trades TO ingestor;

-- Column-level restriction
GRANT SELECT ON trades(symbol, ts) TO analyst;

-- Administrative capabilities
GRANT CREATE TABLE TO power_users;
GRANT ADD INDEX, DROP PARTITION ON trades TO ops;
```

#### Row-Level Security Via Views

```sql
-- Restrict a group to a subset of rows
CREATE VIEW eu_trades AS SELECT * FROM trades WHERE venue = 'EU';
GRANT SELECT ON eu_trades TO eu_team;
REVOKE SELECT ON trades FROM eu_team;
```

#### Revoking And Inspecting

```sql
REVOKE INSERT ON trades FROM ingestor;
SHOW PERMISSIONS analyst;
SELECT * FROM all_permissions();
```

### Single Sign-On (Enterprise)

Enterprise supports **SSO via OIDC** with Active Directory, Microsoft EntraID, or generic OAuth2, plus HTTP and **JWT token** authentication—centralizing identity management and enabling MFA at the IdP.

### Least-Privilege Service Accounts

Give each application its own **service account** with only the permissions it needs:

- Ingestion pipeline: `INSERT` on specific tables.
- Dashboards: `SELECT` on specific tables/columns/views.
- Ops automation: targeted DDL/partition permissions.

Avoid sharing the `admin` account across applications.

### Network Hardening

- Bind protocols to private interfaces; expose only what's needed.
- Put a TLS-terminating proxy/load balancer in front in open source.
- Restrict ports (9000/8812/9009/9003) via security groups/firewalls.
- Rotate credentials and tokens regularly.

### Key Takeaways

- Open source offers **admin/read-only** users, **HTTP Basic Auth**, and **JWK tokens** for ILP/TCP; use **TLS 1.2/1.3**.
- Enterprise adds **RBAC** with users, groups, service accounts, and **GRANT/REVOKE** at database/table/column/row (via views) granularity.
- Use **service accounts** with least privilege per application; never share `admin`.
- Enterprise supports **SSO via OIDC/OAuth2** and JWT, plus TLS on all protocols.
- Harden the network: private binds, TLS proxy in OSS, firewalled ports, credential rotation.
