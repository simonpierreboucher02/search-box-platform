# OpenSearch
## 8. Security and Access Control

The **OpenSearch Security plugin** is bundled and enabled by default. It provides TLS encryption, multiple authentication backends, role-based access control (RBAC) down to the document and field level, audit logging, and multi-tenancy in Dashboards — all free and open source.

### Security Layers

1. **Encryption in transit** — TLS on the REST (HTTP) and transport (node-to-node) layers.
2. **Authentication (authc)** — verify who the user is.
3. **Authorization (authz)** — determine what the user can do (roles + permissions).
4. **Audit logging** — record access for compliance.

### TLS Configuration

TLS is mandatory for the transport layer. Configure certificates in `opensearch.yml`:

```yaml
plugins.security.ssl.transport.pemcert_filepath: node.pem
plugins.security.ssl.transport.pemkey_filepath: node-key.pem
plugins.security.ssl.transport.pemtrustedcas_filepath: root-ca.pem
plugins.security.ssl.transport.enforce_hostname_verification: false

plugins.security.ssl.http.enabled: true
plugins.security.ssl.http.pemcert_filepath: node.pem
plugins.security.ssl.http.pemkey_filepath: node-key.pem
plugins.security.ssl.http.pemtrustedcas_filepath: root-ca.pem

plugins.security.allow_default_init_securityindex: true
plugins.security.authcz.admin_dn:
  - "CN=admin,OU=SSL,O=Test,L=Test,C=DE"
```

### Security Configuration Files

The security config lives in YAML files under `config/opensearch-security/` and is loaded into a system index. After editing, push with `securityadmin.sh`.

| File | Purpose |
|------|---------|
| `config.yml` | Authentication & authorization backends (the `authc`/`authz` chain) |
| `internal_users.yml` | Local user database (with hashed passwords) |
| `roles.yml` | Role definitions (cluster/index/document/field permissions) |
| `roles_mapping.yml` | Maps users / backend roles / hosts to security roles |
| `action_groups.yml` | Reusable named bundles of permissions |
| `tenants.yml` | Dashboards multi-tenancy |

### Authentication Backends

Configured as a chain in `config.yml`. The plugin authenticates against the **internal user database**, **LDAP/Active Directory**, **Kerberos**, **JWT**, **OpenID Connect (OIDC)**, **SAML**, or **client TLS certificates**.

```yaml
config:
  dynamic:
    authc:
      basic_internal_auth_domain:
        http_enabled: true
        order: 1
        http_authenticator:
          type: basic
          challenge: true
        authentication_backend:
          type: internal
      openid_auth_domain:
        http_enabled: true
        order: 2
        http_authenticator:
          type: openid
          config:
            openid_connect_url: https://idp.example.com/.well-known/openid-configuration
        authentication_backend:
          type: noop
```

### Authentication Flow

1. The HTTP authenticator extracts credentials (basic header, JWT, client cert, etc.).
2. The authentication backend verifies them and returns the user plus **backend roles**.
3. **Role mapping** assigns the user one or more **security roles**.
4. The roles' permissions determine what actions and data the user can access.

### Defining Roles (RBAC)

A role grants **cluster permissions**, **index permissions**, and optionally **document-level** and **field-level** security.

```yaml
# roles.yml
analyst_role:
  cluster_permissions:
    - "cluster_composite_ops_ro"
  index_permissions:
    - index_patterns:
        - "logs-*"
      allowed_actions:
        - "read"
        - "indices:data/read/search"
      # Document-level security: only this user's tenant rows
      dls: '{"term": {"tenant_id": "acme"}}'
      # Field-level security: hide sensitive fields
      fls:
        - "~ssn"
        - "~credit_card"
      # Field masking instead of hiding
      masked_fields:
        - "email"
```

### Action Groups

Action groups bundle permissions for reuse:

```yaml
# action_groups.yml
SEARCH_AND_AGG:
  allowed_actions:
    - "indices:data/read/search"
    - "indices:data/read/msearch"
    - "indices:admin/aliases/get"
```

### Role Mapping

```yaml
# roles_mapping.yml
analyst_role:
  users:
    - "jdoe"
  backend_roles:
    - "ldap-analysts"     # from LDAP/AD group
  hosts:
    - "10.0.0.0/24"
```

### Managing Users via API

Beyond the YAML files, you can manage security at runtime through the REST API:

```json
// Create an internal user
PUT /_plugins/_security/api/internalusers/jdoe
{
  "password": "Str0ng-P@ss!",
  "backend_roles": ["analysts"],
  "attributes": { "department": "data" }
}

// Create a role
PUT /_plugins/_security/api/roles/analyst_role
{
  "cluster_permissions": ["cluster_composite_ops_ro"],
  "index_permissions": [
    { "index_patterns": ["logs-*"], "allowed_actions": ["read"] }
  ]
}

// Map a role
PUT /_plugins/_security/api/rolesmapping/analyst_role
{ "users": ["jdoe"], "backend_roles": ["ldap-analysts"] }
```

### Default Built-in Roles

| Role | Scope |
|------|-------|
| `all_access` | Full admin (cluster + all indices) |
| `kibana_user` / `opensearch_dashboards_user` | Use Dashboards |
| `readall` | Read all indices |
| `security_rest_api_access` | Manage the Security plugin via API |

### Audit Logging

Enable audit logging in `audit.yml` (or via API) to record authenticated requests, failed logins, granted/denied authorizations, and config changes. You can log to the cluster itself, an external cluster, or via Data Prepper.

```json
PUT /_plugins/_security/api/audit/config
{
  "enabled": true,
  "audit": {
    "log_request_body": false,
    "resolve_indices": true,
    "disabled_rest_categories": ["AUTHENTICATED", "GRANTED_PRIVILEGES"]
  }
}
```

### Multi-Tenancy

Dashboards **tenants** isolate saved objects (visualizations, dashboards) per team. Each user has a private tenant and access to shared/global tenants based on role.

### Production Hardening Checklist

- Replace **all demo certificates and demo users** before going live.
- Change the `admin` password and remove unused default users.
- Enforce TLS on both transport and HTTP layers; enable hostname verification.
- Use an enterprise IdP (OIDC/SAML/LDAP) rather than the internal DB for humans.
- Apply least-privilege roles; use DLS/FLS for sensitive data.
- Enable audit logging and restrict `security_rest_api_access`.

### Key Takeaways

- The Security plugin is on by default and provides TLS, pluggable authentication, RBAC, DLS/FLS, audit logging, and multi-tenancy at no cost.
- Configuration lives in `opensearch-security/*.yml` (applied via `securityadmin.sh`) or the `_plugins/_security` REST API.
- Authentication backends include internal DB, LDAP/AD, Kerberos, JWT, OIDC, SAML, and client certificates; role mapping connects users/backend roles to security roles.
- Roles grant cluster + index permissions and can enforce document-level and field-level security and masking.
- Always replace demo certs/users, enforce TLS, apply least privilege, and enable audit logging before production.
