# Weaviate
## 24. Security and Authentication

Production Weaviate deployments must control **who can connect** (authentication) and **what they can do** (authorization). Weaviate supports **API keys**, **OIDC**, **anonymous access**, and **Role-Based Access Control (RBAC)**, which is **generally available since v1.29**.

### Authentication Options

| Method | Use case |
|--------|----------|
| **Anonymous** | Local dev only; never in production. |
| **API keys** | Simple service-to-service auth. |
| **OIDC** | Enterprise SSO via an identity provider. |

API key and OIDC authentication can be enabled **at the same time**.

### API Key Authentication

Define keys and map each to a user identity. Different keys can map to different RBAC roles.

```yaml
# docker-compose excerpt
environment:
  AUTHENTICATION_ANONYMOUS_ACCESS_ENABLED: 'false'
  AUTHENTICATION_APIKEY_ENABLED: 'true'
  AUTHENTICATION_APIKEY_ALLOWED_KEYS: 'admin-secret-key,reader-secret-key'
  AUTHENTICATION_APIKEY_USERS: 'admin@example.com,reader@example.com'
  AUTHORIZATION_RBAC_ENABLED: 'true'
  AUTHORIZATION_RBAC_ROOT_USERS: 'admin@example.com'
```

```python
import weaviate
from weaviate.classes.init import Auth

client = weaviate.connect_to_local(
    auth_credentials=Auth.api_key("admin-secret-key")
)
print(client.is_ready())
client.close()
```

### OIDC Authentication

For organizations with existing identity infrastructure, Weaviate integrates with OIDC providers — **Okta, Auth0, Azure AD/Entra, Google Workspace, Keycloak, Authentik**. The user authenticates with the IdP, which issues a **JWT** that Weaviate validates. OIDC supports **groups**, so role assignments can be managed at the group level in the IdP.

```yaml
environment:
  AUTHENTICATION_OIDC_ENABLED: 'true'
  AUTHENTICATION_OIDC_ISSUER: 'https://your-idp.example.com/'
  AUTHENTICATION_OIDC_CLIENT_ID: 'weaviate'
  AUTHENTICATION_OIDC_USERNAME_CLAIM: 'email'
  AUTHENTICATION_OIDC_GROUPS_CLAIM: 'groups'
```

```python
client = weaviate.connect_to_weaviate_cloud(
    cluster_url="https://my-cluster.weaviate.network",
    auth_credentials=Auth.bearer_token("eyJhbGciOi..."),  # OIDC JWT
)
```

### Role-Based Access Control (RBAC)

RBAC (GA since **v1.29**) is the recommended authorization scheme. You define **roles** with **permissions** and assign them to **users** or **OIDC groups**.

```python
from weaviate.classes.rbac import Permissions

client.roles.create(
    role_name="articles_reader",
    permissions=[
        Permissions.collections(collection="Article", read_config=True),
        Permissions.data(collection="Article", read=True),
    ],
)

client.roles.assign_to_user(role_names="articles_reader",
                            user_id="reader@example.com")
```

### Permission Categories

| Category | Controls |
|----------|----------|
| Collections | Create/read/update/delete collection definitions. |
| Data | Read/write/delete objects. |
| Roles | Manage roles and assignments. |
| Users | Manage users and their roles. |
| Cluster / Nodes | Read cluster status. |
| Backups | Create/restore backups. |
| Tenants | Manage tenants. |

### Tenant-Scoped Permissions

In multi-tenant collections, permissions can be restricted to tenants matching a prefix, enforcing tenant-level isolation:

```python
from weaviate.classes.rbac import Permissions

Permissions.data(
    collection="TenantDoc",
    tenant="acme-*",   # only tenants starting with "acme-"
    read=True,
)
```

### Built-In and Custom Roles

Weaviate ships predefined roles (e.g., `root`/admin, `viewer`) and lets you define **custom roles** with fine-grained permissions. Define **root users** via `AUTHORIZATION_RBAC_ROOT_USERS` to bootstrap administration.

### Network and Transport Security

- Always terminate **TLS** (HTTPS for REST/GraphQL, secure gRPC) in production.
- Restrict network exposure (private subnets, security groups, ingress rules).
- Rotate API keys and OIDC certificates; Weaviate Cloud supports OIDC certificate updates without downtime.

### Security Best Practices

- Disable anonymous access in all non-local environments.
- Prefer **OIDC + RBAC** for enterprise; manage roles via OIDC **groups**.
- Apply **least privilege**: scope roles to specific collections and tenants.
- Use TLS everywhere and keep keys/secrets in a secrets manager.
- Audit role assignments regularly.

### Key Takeaways

- Weaviate supports API key, OIDC, and (dev-only) anonymous authentication.
- RBAC is GA since v1.29 and is the recommended authorization model.
- Roles bundle permissions; assign to users or OIDC groups, scoped per collection/tenant.
- Enforce TLS, least privilege, and key/certificate rotation in production.

### References

- Authentication: https://docs.weaviate.io/deploy/configuration/authentication
- Authorization/RBAC: https://docs.weaviate.io/deploy/configuration/authorization
- Configure RBAC: https://docs.weaviate.io/deploy/configuration/configuring-rbac
