# Keycloak
## 8. The Admin REST API & Adapters

Everything you can do in the Admin Console you can do programmatically through the **Admin REST API**. This chapter covers authenticating to the API, performing common operations, and integrating applications using **adapters** and modern client libraries.

### Authenticating to the Admin API

Admin API calls require a bearer access token. The recommended approach for automation is a **service account** on a confidential client with the appropriate admin roles, using the **Client Credentials** grant. Avoid scripting with the master `admin` user's password in production.

```bash
# 1. Create a confidential client with a service account (one-time setup)
CID=$(bin/kcadm.sh create clients -r master \
  -s clientId=admin-automation \
  -s publicClient=false \
  -s serviceAccountsEnabled=true \
  -s standardFlowEnabled=false -i)

# 2. Grant the service account the realm-management "realm-admin" role
#    (for the master realm this targets the per-realm management client)
bin/kcadm.sh add-roles -r master \
  --uusername service-account-admin-automation \
  --cclientid realm-management --rolename realm-admin
```

Obtain a token, then call the API:

```bash
TOKEN=$(curl -s -X POST \
  https://auth.example.com/realms/master/protocol/openid-connect/token \
  -d grant_type=client_credentials \
  -d client_id=admin-automation \
  -d client_secret="$SECRET" | jq -r .access_token)
```

### Admin API Base URL and Structure

The Admin API base is `/admin/realms`. Resources are nested logically under their realm:

| Resource | Endpoint (under `/admin/realms`) |
|----------|----------------------------------|
| Realms | `/` and `/{realm}` |
| Users | `/{realm}/users` |
| Clients | `/{realm}/clients` |
| Roles (realm) | `/{realm}/roles` |
| Groups | `/{realm}/groups` |
| Identity providers | `/{realm}/identity-provider/instances` |
| Components (federation) | `/{realm}/components` |
| Sessions | `/{realm}/sessions` |

### Common Operations with curl

```bash
BASE=https://auth.example.com/admin/realms/acme
AUTH="Authorization: Bearer $TOKEN"

# List users (paginated)
curl -s -H "$AUTH" "$BASE/users?first=0&max=20" | jq '.[].username'

# Search users by attribute
curl -s -H "$AUTH" "$BASE/users?email=alice@example.com" | jq .

# Create a user
curl -s -X POST -H "$AUTH" -H "Content-Type: application/json" \
  "$BASE/users" -d '{
    "username": "bob",
    "email": "bob@example.com",
    "enabled": true,
    "emailVerified": true,
    "credentials": [
      {"type": "password", "value": "Init1al!", "temporary": true}
    ]
  }'

# Get a user by id, then update it
USER_ID=$(curl -s -H "$AUTH" "$BASE/users?username=bob" | jq -r '.[0].id')
curl -s -X PUT -H "$AUTH" -H "Content-Type: application/json" \
  "$BASE/users/$USER_ID" -d '{"firstName":"Bob","lastName":"Smith"}'

# Reset a password
curl -s -X PUT -H "$AUTH" -H "Content-Type: application/json" \
  "$BASE/users/$USER_ID/reset-password" \
  -d '{"type":"password","value":"NewPass1!","temporary":false}'

# Assign a realm role to the user
ROLE=$(curl -s -H "$AUTH" "$BASE/roles/auditor")
curl -s -X POST -H "$AUTH" -H "Content-Type: application/json" \
  "$BASE/users/$USER_ID/role-mappings/realm" -d "[$ROLE]"
```

### Pagination, Search, and Counts

List endpoints accept `first` (offset), `max` (page size), and `search`/field filters. Always paginate; never assume the full collection fits one response.

```bash
# Total user count
curl -s -H "$AUTH" "$BASE/users/count"

# Brief representation for faster, lighter lists
curl -s -H "$AUTH" "$BASE/users?briefRepresentation=true&max=100"
```

### Managing Sessions

```bash
# Active sessions for a client
CLIENT_UUID=$(curl -s -H "$AUTH" "$BASE/clients?clientId=web-backend" \
  | jq -r '.[0].id')
curl -s -H "$AUTH" "$BASE/clients/$CLIENT_UUID/user-sessions" | jq .

# Logout all sessions of a user
curl -s -X POST -H "$AUTH" "$BASE/users/$USER_ID/logout"
```

### Application Integration: Adapters

An **adapter** is the integration layer that lets an application speak OIDC/SAML with Keycloak. Keycloak's own Java servlet/WildFly adapters are **deprecated**; the modern, recommended approach is to use **standard, framework-native OIDC libraries**:

| Platform | Recommended integration |
|----------|-------------------------|
| Spring Boot | Spring Security OAuth2 Resource Server / OAuth2 Client |
| Quarkus | `quarkus-oidc` extension |
| Node.js | `openid-client` / Passport OIDC strategy |
| Browser SPA | `keycloak-js` or a generic OIDC library (oidc-client-ts) |
| Python | Authlib / `python-keycloak` for admin tasks |
| Reverse proxy | `oauth2-proxy` for non-OIDC-aware apps |

Because Keycloak is fully standards-compliant, any conformant OIDC/OAuth2 library works; you are not locked into Keycloak-specific SDKs.

#### Spring Boot resource server example

```yaml
# application.yml — validate Keycloak-issued JWTs
spring:
  security:
    oauth2:
      resourceserver:
        jwt:
          issuer-uri: https://auth.example.com/realms/acme
```

The resource server fetches the realm's JWKS automatically from the issuer's discovery document and verifies access tokens locally on every request.

#### Browser SPA with keycloak-js

```javascript
import Keycloak from 'keycloak-js';

const keycloak = new Keycloak({
  url: 'https://auth.example.com',
  realm: 'acme',
  clientId: 'spa-frontend',
});

await keycloak.init({ onLoad: 'login-required', pkceMethod: 'S256' });
// keycloak.token holds the access token for API calls
fetch('/api/orders', {
  headers: { Authorization: `Bearer ${keycloak.token}` },
});
```

### Java Admin Client

For Java automation, the official `keycloak-admin-client` library wraps the Admin REST API:

```java
Keycloak kc = KeycloakBuilder.builder()
    .serverUrl("https://auth.example.com")
    .realm("master")
    .clientId("admin-automation")
    .clientSecret(secret)
    .grantType(OAuth2Constants.CLIENT_CREDENTIALS)
    .build();

UsersResource users = kc.realm("acme").users();
List<UserRepresentation> found = users.search("alice");
```

### Key Takeaways

- The **Admin REST API** under `/admin/realms` exposes every console operation for automation.
- Authenticate automation with a **service account** + **Client Credentials**, granting `realm-management` roles such as `realm-admin`; avoid scripting the master admin password.
- Always **paginate** with `first`/`max` and use `briefRepresentation` for large lists.
- Manage sessions via the API to force logout and audit active sessions.
- Legacy Keycloak adapters are **deprecated**; integrate with **standard OIDC libraries** (Spring Security, `quarkus-oidc`, `keycloak-js`, `oauth2-proxy`).
- Use the official **`keycloak-admin-client`** for Java-based administration.
