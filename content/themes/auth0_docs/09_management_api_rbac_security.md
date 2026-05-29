# Auth0
## 9. The Management API, RBAC & Security

The **Management API** is the administrative control plane for a tenant — everything you can do in the Dashboard, you can do programmatically. This chapter covers authenticating to it, common operations, and Auth0's **Role-Based Access Control (RBAC)** model for authorizing users and machines against your APIs.

### Management API basics

Base URL:

```
https://acme-dev.us.auth0.com/api/v2/
```

It is itself an API protected by Auth0. Its **audience** is:

```
https://acme-dev.us.auth0.com/api/v2/
```

To call it you need an **access token for the Management API**, obtained via the **Client Credentials** flow from an **M2M application** authorized for the `Auth0 Management API` with the specific scopes it needs.

```bash
curl --request POST \
  --url 'https://acme-dev.us.auth0.com/oauth/token' \
  --header 'content-type: application/json' \
  --data '{
    "grant_type": "client_credentials",
    "client_id": "MGMT_M2M_CLIENT_ID",
    "client_secret": "MGMT_M2M_CLIENT_SECRET",
    "audience": "https://acme-dev.us.auth0.com/api/v2/"
  }'
```

The returned token's scopes are **least-privilege**: grant only what the integration needs (e.g., `read:users`, `update:users`) rather than `read:users update:users create:users delete:users` everywhere.

### Common Management API operations

```bash
# List users (paginated)
curl --get 'https://acme-dev.us.auth0.com/api/v2/users' \
  --header 'authorization: Bearer MGMT_TOKEN' \
  --data 'page=0' --data 'per_page=50' --data 'include_totals=true'

# Create a role
curl --request POST 'https://acme-dev.us.auth0.com/api/v2/roles' \
  --header 'authorization: Bearer MGMT_TOKEN' \
  --header 'content-type: application/json' \
  --data '{ "name": "admin", "description": "Administrators" }'

# Read tenant logs
curl --get 'https://acme-dev.us.auth0.com/api/v2/logs' \
  --header 'authorization: Bearer MGMT_TOKEN' \
  --data-urlencode 'q=type:"f"' --data 'sort=date:-1'
```

Many SDKs wrap this (`node-auth0` for Node, plus libraries for Python, .NET, etc.):

```js
const { ManagementClient } = require('auth0');

const mgmt = new ManagementClient({
  domain: 'acme-dev.us.auth0.com',
  clientId: process.env.MGMT_CLIENT_ID,
  clientSecret: process.env.MGMT_CLIENT_SECRET
});

const { data: users } = await mgmt.users.getAll({ q: 'app_metadata.plan:"pro"' });
```

### Rate limits

The Management API is **rate-limited** per tenant and endpoint. Respect the `X-RateLimit-Remaining` / `X-RateLimit-Reset` headers, implement exponential backoff on `429`, and cache where possible. Production tenants have higher limits than development tenants.

### Role-Based Access Control (RBAC)

RBAC is Auth0's built-in authorization model. The pieces:

- **Permissions**: fine-grained actions defined on an **API**, e.g. `read:orders`, `write:orders`.
- **Roles**: named bundles of permissions, e.g. `manager` = `{read:orders, write:orders}`.
- **Assignments**: roles assigned to **users** (or permissions assigned directly).

Enable RBAC per API (chapter 2): turn on **RBAC** and **Add Permissions in the Access Token**.

#### How RBAC shapes the access token

When RBAC is enabled, Auth0 evaluates the user's assigned roles during the flow:

- The **`scope`** claim becomes the **intersection** of the permissions *requested* and the permissions the *user actually has*. A user can never receive a permission they were not granted, even if the client requests it.
- With **Add Permissions in the Access Token** on, the user's permissions are also injected as a **`permissions`** array claim.

```json
{
  "scope": "openid profile read:orders",
  "permissions": ["read:orders"]
}
```

By contrast, with RBAC **disabled**, an app can request any permission defined on the API and the `scope` claim contains all requested permissions — there is no per-user filtering.

#### Application Access Policy (the client grant ceiling)

For M2M apps, the **Client Grant** acts as a **permission ceiling** — only permissions explicitly granted to the application can ever appear in its tokens. This double boundary (what the role allows *and* what the client grant allows) is the core of safe authorization.

#### Assigning roles via the Management API

```bash
# Assign roles to a user
curl --request POST \
  --url 'https://acme-dev.us.auth0.com/api/v2/users/auth0%7C64f1c2/roles' \
  --header 'authorization: Bearer MGMT_TOKEN' \
  --header 'content-type: application/json' \
  --data '{ "roles": ["rol_aBc123"] }'

# Add permissions to a role
curl --request POST \
  --url 'https://acme-dev.us.auth0.com/api/v2/roles/rol_aBc123/permissions' \
  --header 'authorization: Bearer MGMT_TOKEN' \
  --header 'content-type: application/json' \
  --data '{ "permissions": [
    { "resource_server_identifier": "https://api.acme.com", "permission_name": "write:orders" }
  ] }'
```

#### Enforcing RBAC in your API

Check the token's scopes/permissions per operation:

```js
const { auth, requiredScopes } = require('express-oauth2-jwt-bearer');

app.delete('/orders/:id',
  auth({ audience: 'https://api.acme.com', issuerBaseURL: 'https://acme-dev.us.auth0.com/' }),
  requiredScopes('delete:orders'),
  (req, res) => res.sendStatus(204)
);
```

### Beyond RBAC: FGA and ABAC

RBAC fits role-shaped authorization. For relationship-based, fine-grained needs (e.g., "user X can edit document Y because they're an editor of folder Z"), **Auth0 FGA** (fine-grained authorization, based on Google Zanzibar) models permissions as relationship tuples. **ABAC** (attribute-based) decisions can be layered in via Actions / custom claims or an external policy engine.

### Security features to turn on

| Feature | What it does |
|---------|--------------|
| **Brute-force protection** | Blocks repeated failed logins from an IP/user |
| **Suspicious IP throttling** | Rate-limits credential-stuffing from an IP |
| **Breached-password detection** | Blocks logins using known-compromised passwords |
| **Bot detection** | CAPTCHA challenge on suspected automated traffic |
| **Adaptive MFA** | Steps up MFA based on risk signals |
| **Custom domain** | Serve login on `login.acme.com` for trust + consistent cookies |
| **Log streaming** | Stream tenant logs to a SIEM (Datadog, Splunk, etc.) |

### Key Takeaways

- The **Management API** (`/api/v2/`) is the admin control plane; call it with a **Client Credentials** token from a least-privilege **M2M app**.
- Respect **rate limits** with backoff and caching; production tenants have higher limits.
- **RBAC** = permissions (on an API) bundled into **roles** assigned to users; enable it per API plus **Add Permissions in the Access Token**.
- With RBAC on, the **`scope`** is the *intersection* of requested and granted permissions, and a **`permissions`** claim is added — users can't escalate.
- The **Client Grant** is the M2M **permission ceiling**; combined with roles it forms a double boundary.
- For relationship-based authorization use **Auth0 FGA**; enforce checks per-operation in your API.
- Enable platform protections: brute-force, breached-password, bot detection, adaptive MFA, custom domain, and log streaming.
