# Keycloak
## 3. Realms, Clients & Roles

Realms, clients, and roles are the structural backbone of every Keycloak deployment. This chapter explains each object in depth and shows how to create and wire them together using both the **Admin Console** and the **`kcadm.sh` CLI**.

### Realms

A **realm** is an isolated security domain. Each realm owns its own users, credentials, roles, groups, clients, keys, and settings. Objects in one realm cannot see or affect objects in another, which makes realms the right boundary for multi-tenancy or environment separation.

```bash
# Authenticate the CLI first
bin/kcadm.sh config credentials --server http://localhost:8080 \
  --realm master --user admin

# Create a realm
bin/kcadm.sh create realms -s realm=acme -s enabled=true \
  -s displayName="ACME Corp"

# Tune realm-wide token and session settings
bin/kcadm.sh update realms/acme \
  -s accessTokenLifespan=300 \
  -s ssoSessionIdleTimeout=1800 \
  -s ssoSessionMaxLifespan=36000 \
  -s loginWithEmailAllowed=true \
  -s registrationAllowed=false
```

Common realm-level settings: token lifespans, session timeouts, password policy, login options (email-as-username, self-registration, "remember me"), themes, and the realm's signing keys.

### Clients

A **client** is any application or service that uses Keycloak. The most important client attributes are:

| Attribute | Meaning |
|-----------|---------|
| **Client ID** | The public identifier used in protocol requests. |
| **Protocol** | `openid-connect` (default) or `saml`. |
| **Access type / public vs. confidential** | Whether the client can keep a secret. SPAs/mobile are public; backends are confidential. |
| **Standard Flow** | Enables OIDC Authorization Code flow. |
| **Direct Access Grants** | Enables Resource Owner Password flow (avoid; legacy). |
| **Service Accounts** | Enables Client Credentials flow for machine-to-machine access. |
| **Valid Redirect URIs** | Allow-list of URLs Keycloak may redirect to after login. |
| **Web Origins** | Allowed CORS origins. |

#### Public vs. confidential clients

- A **public client** cannot hold a secret (browser SPA, mobile app). It must use **Authorization Code flow with PKCE** and never embeds credentials.
- A **confidential client** runs on a trusted server and authenticates with a **client secret** (or signed JWT / mTLS). It can use the token introspection endpoint and the Client Credentials flow.

```bash
# Create a confidential web backend client
CID=$(bin/kcadm.sh create clients -r acme \
  -s clientId=web-backend \
  -s protocol=openid-connect \
  -s publicClient=false \
  -s standardFlowEnabled=true \
  -s serviceAccountsEnabled=true \
  -s 'redirectUris=["https://app.example.com/*"]' \
  -s 'webOrigins=["https://app.example.com"]' \
  -i)
echo "Created client UUID: $CID"

# Read the generated client secret
bin/kcadm.sh get clients/$CID/client-secret -r acme
```

```bash
# Create a public SPA client with PKCE enforced
bin/kcadm.sh create clients -r acme \
  -s clientId=spa-frontend \
  -s publicClient=true \
  -s standardFlowEnabled=true \
  -s 'redirectUris=["https://spa.example.com/*"]' \
  -s 'webOrigins=["https://spa.example.com"]' \
  -s 'attributes."pkce.code.challenge.method"=S256'
```

### Roles

A **role** is a named permission assigned to users (directly, through groups, or via composite roles). Keycloak distinguishes two scopes:

- **Realm roles**: global to the realm, e.g. `admin`, `auditor`, `user`. Use these for organization-wide concepts.
- **Client roles**: scoped to a single client, e.g. `orders:read`, `orders:write` on the `orders-api` client. Use these for application-specific permissions, allowing a user to be an admin in one app and a viewer in another.

```bash
# Realm role
bin/kcadm.sh create roles -r acme -s name=auditor \
  -s 'description=Read-only access to audit logs'

# Client role on the web-backend client
bin/kcadm.sh create clients/$CID/roles -r acme \
  -s name=orders:read -s 'description=Read orders'
```

#### Composite roles

A **composite role** aggregates other roles. Assigning the composite grants all members. This models job functions cleanly.

```bash
# Make "manager" include the realm role "auditor" and a client role
bin/kcadm.sh create roles -r acme -s name=manager -s composite=true
bin/kcadm.sh add-roles -r acme --rname manager \
  --rolename auditor
bin/kcadm.sh add-roles -r acme --rname manager \
  --cclientid web-backend --rolename orders:read
```

#### Assigning roles to users

```bash
# Realm role to a user
bin/kcadm.sh add-roles -r acme --uusername alice --rolename auditor

# Client role to a user
bin/kcadm.sh add-roles -r acme --uusername alice \
  --cclientid web-backend --rolename orders:read
```

### Client Scopes

A **client scope** is a reusable bundle of protocol mappers and role scope mappings shared across clients. Scopes are either **default** (always applied) or **optional** (requested via the `scope` parameter). Built-in scopes include `profile`, `email`, `roles`, and `offline_access`.

```bash
# Create a custom optional scope and map a user attribute into tokens
SCOPE=$(bin/kcadm.sh create client-scopes -r acme \
  -s name=tenant -s protocol=openid-connect \
  -s 'attributes."include.in.token.scope"=true' -i)

bin/kcadm.sh create client-scopes/$SCOPE/protocol-mappers/models -r acme \
  -s name=tenant-mapper \
  -s protocol=openid-connect \
  -s protocolMapper=oidc-usermodel-attribute-mapper \
  -s 'config."user.attribute"=tenant' \
  -s 'config."claim.name"=tenant' \
  -s 'config."access.token.claim"=true' \
  -s 'config."id.token.claim"=true'
```

### Protocol Mappers

**Protocol mappers** decide what ends up in tokens: user attributes, roles, group memberships, and computed claims. The example above maps a user attribute `tenant` into both the access and ID tokens under the `tenant` claim. Mappers can live on a client directly or, preferably, on a shared client scope.

### Realm Export and Import

Configuration can be exported to JSON for version control and reproducible environments.

```bash
# Export a single realm to a file (server must be stopped or use admin export)
bin/kc.sh export --realm acme --file /tmp/acme-realm.json

# Import on another server
bin/kc.sh import --file /tmp/acme-realm.json
```

Avoid `--export-dir` of secrets into git; treat exports as sensitive and store secrets separately.

### Key Takeaways

- A **realm** is an isolated security domain; use realms for tenancy and environment separation.
- A **client** represents an app; classify it as **public** (PKCE, no secret) or **confidential** (secret/JWT, service accounts).
- Always restrict **valid redirect URIs** and **web origins** to exact, trusted values.
- Use **realm roles** for global concepts and **client roles** for app-specific permissions; aggregate with **composite roles**.
- **Client scopes** and **protocol mappers** control token contents; prefer shared scopes over per-client mappers.
- Use `kc.sh export`/`import` for reproducible, version-controlled realm configuration, keeping secrets out of git.
