# Apache CouchDB
## 9. Security, Authentication, and Monitoring

CouchDB 3.x is **secure by default** — the anonymous "Admin Party" was removed in 3.0, `require_valid_user` patterns are first-class, and TLS is strongly recommended. This chapter covers authentication methods, authorization (server admins, database members/admins, roles), the `_users` database, and the monitoring endpoints you should wire into production.

### 9.1 Authentication Methods

| Method | How | Use case |
|---|---|---|
| **Basic auth** | `Authorization: Basic <base64>` on every request. | Scripts, server-to-server (over TLS). |
| **Cookie auth** | POST credentials to `/_session`, reuse the `AuthSession` cookie. | Browser/SPA sessions. |
| **JWT auth** | Present an externally-issued, signed JWT. | SSO / identity-provider integration. |
| **Proxy auth** | Trusted reverse proxy asserts the user via headers. | Gateways doing their own auth. |

#### Cookie authentication

```bash
# Log in -> receive AuthSession cookie (default valid 10 minutes)
curl -X POST http://127.0.0.1:5984/_session \
  -H 'Content-Type: application/json' \
  -c cookies.txt \
  -d '{"name":"alice","password":"s3cret"}'
# {"ok":true,"name":"alice","roles":["editor"]}

# Reuse the cookie
curl -b cookies.txt http://127.0.0.1:5984/_session
# {"ok":true,"userCtx":{"name":"alice","roles":["editor"]}, "info":{...}}
```

Tune the timeout in `[couch_httpd_auth] timeout` (seconds) and enable `allow_persistent_cookies` as needed.

#### JWT authentication

JWT lets CouchDB trust tokens signed by your IdP **without** storing users locally. Configure a trusted signing key and the claims to require:

```bash
curl -X PUT http://admin:secret@127.0.0.1:5984/_node/_local/_config/jwt_keys/hmac:_default \
  -d '"<base64-encoded-shared-secret>"'

curl -X PUT http://admin:secret@127.0.0.1:5984/_node/_local/_config/jwt_auth/required_claims \
  -d '"exp,sub"'
```

Then send `Authorization: Bearer <token>`. Roles can be carried in a custom claim (`_couchdb.roles`). Only tokens signed by a configured/trusted key are accepted.

### 9.2 Authorization Levels

CouchDB authorization has two scopes:

1. **Server admins** — full control over the entire server (all databases, config, nodes). Defined in the `[admins]` config / created at setup. Server admins bypass per-database security.
2. **Database-level security** — each database has a `_security` object listing **admins** and **members**, by name or **role**.

```bash
# Set per-database security
curl -X PUT http://admin:secret@127.0.0.1:5984/mydb/_security \
  -H 'Content-Type: application/json' \
  -d '{
    "admins":  { "names": ["alice"], "roles": ["mydb_admin"] },
    "members": { "names": ["bob"],   "roles": ["mydb_user"] }
  }'
```

- If `members` is **empty**, the database is readable/writable by **any authenticated user** (or anyone if `require_valid_user` is off) — a common misconfiguration. Always set members for non-public data.
- **Members** can read all docs and write documents.
- **Database admins** can additionally edit design documents, the `_security` object, and run compaction.

### 9.3 The `_users` Database and Roles

User accounts live as documents in the **`_users`** system database. Create a user document; CouchDB hashes the password with **PBKDF2** automatically.

```bash
curl -X PUT http://admin:secret@127.0.0.1:5984/_users/org.couchdb.user:alice \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "alice",
    "type": "user",
    "roles": ["editor", "mydb_admin"],
    "password": "s3cret"
  }'
```

The stored document never contains the plaintext password — only `derived_key`, `salt`, `iterations`, and `password_scheme: "pbkdf2"`. Roles are arbitrary strings you reference in `_security` and validation functions.

### 9.4 `require_valid_user`

Force authentication for all requests (no anonymous access):

```bash
curl -X PUT http://admin:secret@127.0.0.1:5984/_node/_local/_config/chttpd/require_valid_user \
  -d '"true"'
```

Important exemptions (since 3.0): **`/_up`** and **`/_session`** remain reachable without auth even when this is on, so health checks and login still work behind a load balancer. There is also `require_valid_user_except_for_up` for finer control.

### 9.5 Transport Security (TLS)

Run TLS directly in CouchDB or, more commonly in production, **terminate TLS at a reverse proxy** (Nginx/HAProxy) and keep CouchDB on a private network. Native TLS config:

```ini
[ssl]
enable = true
cert_file = /etc/couchdb/cert/couchdb.pem
key_file  = /etc/couchdb/cert/privkey.pem
```

Always use HTTPS for any deployment crossing untrusted networks — Basic and Cookie credentials are otherwise exposed.

### 9.6 Hardening Checklist

- Set a strong **server admin** password; never ship the default.
- Enable **`require_valid_user`** for non-public deployments.
- Set explicit **`_security`** members/admins on every database.
- Use **TLS everywhere**; bind the clustering ports (4369/9100–9200) to a private network only.
- Increase PBKDF2 `iterations` (`[chttpd_auth] iterations`, default 10) for stronger password hashing.
- Disable Fauxton (`/_utils`) on internet-facing nodes or restrict it at the proxy.
- Use `validate_doc_update` to enforce per-document access rules (e.g. owner-only writes).
- Rotate the **Erlang cookie** and keep it secret; it is effectively a cluster admin credential.

### 9.7 Monitoring Endpoints

| Endpoint | Returns |
|---|---|
| **`/_up`** | Node readiness (no auth required). |
| **`/_active_tasks`** | Running compaction, indexing, replication jobs. |
| **`/_stats`** | Rich runtime metrics (request rates, latencies, DB ops). |
| **`/_node/{name}/_system`** | Erlang VM stats (memory, processes, reductions, run queue). |
| **`/_scheduler/jobs`** | Replication scheduler state. |
| **`/{db}`** | Per-DB sizes, doc counts, update_seq. |
| **`/_prometheus`** | Metrics in **Prometheus exposition format**. |

```bash
# Prometheus scrape target (served on a dedicated port, default 17986)
curl http://127.0.0.1:17986/_node/_local/_prometheus

# Key VM health: process count, memory, message queue depth
curl http://admin:secret@127.0.0.1:5984/_node/_local/_system

# Outstanding work
curl http://admin:secret@127.0.0.1:5984/_active_tasks
```

### 9.8 What to Alert On

- **`/_up`** not OK → node down.
- Replication jobs in `error`/`crashing` state (`_scheduler/jobs`).
- Growing **`_active_tasks`** backlog or compaction never completing → disk pressure.
- Rising **request latency** percentiles and 5xx rate from `/_stats`.
- **Disk usage** approaching capacity (append-only growth + pending compaction).
- Erlang **message queue** / process count spikes in `_system` → overload.
- **Conflict counts** climbing (custom view) → replication/modeling problem.

### Key Takeaways

- CouchDB 3.x is **secure by default**; supports **Basic, Cookie (`/_session`), JWT, and proxy** authentication.
- Authorization has two layers: **server admins** (full control) and per-database **`_security`** admins/members by name or **role**; an empty `members` list exposes the DB to all authenticated users.
- Users live in **`_users`** with **PBKDF2**-hashed passwords; enable **`require_valid_user`** (with `/_up` and `/_session` exempt).
- Use **TLS** (often via a reverse proxy), restrict clustering ports, raise PBKDF2 iterations, and keep the **Erlang cookie** secret.
- Monitor via **`/_up`, `/_active_tasks`, `/_stats`, `/_system`, `/_scheduler/jobs`** and scrape **`/_prometheus`**; alert on node health, replication errors, latency, disk, and conflicts.
