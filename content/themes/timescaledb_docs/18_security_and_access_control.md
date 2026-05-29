# TimescaleDB
## 18. Security and Access Control

### Inherited PostgreSQL Security Model

TimescaleDB relies on PostgreSQL's mature security stack: **roles and privileges**, **row-level security (RLS)**, **TLS/SSL**, authentication methods in `pg_hba.conf`, and encryption at rest via the filesystem/volume. Everything below is standard PostgreSQL, applied to hypertables.

### Roles and Privileges

Create least-privilege roles for ingest, read, and admin:

```sql
-- Read-only analytics role
CREATE ROLE analyst LOGIN PASSWORD 'strong-pw';
GRANT CONNECT ON DATABASE tsdb TO analyst;
GRANT USAGE ON SCHEMA public TO analyst;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO analyst;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT ON TABLES TO analyst;

-- Ingest-only role
CREATE ROLE ingestor LOGIN PASSWORD 'strong-pw';
GRANT INSERT ON conditions TO ingestor;
```

Privileges granted on a hypertable automatically apply to its chunks.

### Authentication (pg_hba.conf)

Require encrypted password methods and TLS:

```
# TYPE  DATABASE  USER      ADDRESS        METHOD
hostssl tsdb      all       0.0.0.0/0      scram-sha-256
local   all       postgres                 peer
```

Use **scram-sha-256** (not md5) for password hashing.

### TLS / SSL In Transit

```ini
# postgresql.conf
ssl = on
ssl_cert_file = '/etc/postgresql/server.crt'
ssl_key_file  = '/etc/postgresql/server.key'
```

Clients should connect with `sslmode=verify-full` to prevent MITM:

```bash
psql "host=db.example.com dbname=tsdb sslmode=verify-full sslrootcert=ca.crt"
```

### Row-Level Security (Multi-Tenancy)

RLS works on hypertables and is enforced across all chunks, ideal for multi-tenant isolation by `tenant_id`.

```sql
ALTER TABLE conditions ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON conditions
  USING (tenant_id = current_setting('app.tenant_id')::int);
```

The application sets the tenant per session:

```sql
SET app.tenant_id = '42';
```

### Column-Level Privileges and Masking

Grant access to specific columns only, or expose masked views for sensitive fields:

```sql
GRANT SELECT (time, device_id) ON conditions TO restricted_role;
```

### Encryption at Rest

PostgreSQL has no built-in tablespace encryption in core; use **encrypted volumes** (LUKS, cloud KMS-backed disks) or filesystem encryption. On Tiger Cloud, data is encrypted at rest by the platform.

### Auditing

Use the **pgAudit** extension for detailed audit logging of DDL/DML, complementing the standard PostgreSQL log:

```sql
CREATE EXTENSION IF NOT EXISTS pgaudit;
-- postgresql.conf
-- pgaudit.log = 'write, ddl'
```

### Securing Background Jobs and Functions

Policies run under defined roles; review job ownership and avoid granting broad superuser. Limit who can create extensions, hypertables, and policies to admin roles.

### Cloud Security Controls

Tiger Cloud adds managed controls: VPC peering, IP allowlists, SAML/SSO, automated certificate management, and encryption at rest/in transit by default. Use these instead of exposing the database publicly.

### Best Practices Checklist

- Least-privilege roles separated by function (ingest/read/admin).
- `scram-sha-256` auth and `hostssl` with `sslmode=verify-full`.
- RLS for multi-tenant data isolation.
- Encrypted volumes for data at rest; pgAudit for auditing.
- Restrict network exposure (firewall/VPC/allowlists).

### Key Takeaways

- Security is standard PostgreSQL; privileges, RLS, and TLS all apply to hypertables and chunks.
- Use least-privilege roles, scram-sha-256, and enforced TLS.
- Row-level security cleanly enforces multi-tenant isolation across chunks.
- Encrypt at rest with volume/KMS encryption; audit with pgAudit.
- Tiger Cloud provides managed network and encryption controls.
