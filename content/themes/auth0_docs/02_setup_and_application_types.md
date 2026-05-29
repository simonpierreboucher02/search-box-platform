# Auth0
## 2. Setup & Application Types

This chapter walks through creating a tenant, registering applications of each type, defining an API, and wiring the essential settings (callback URLs, grant types, secrets). Getting these settings right is the difference between a login that works and a frustrating `Callback URL mismatch` error.

### Creating a tenant

Sign up at the Auth0 Dashboard and create a tenant. Choose:

- A **tenant name** (becomes your domain, e.g. `acme-dev`).
- A **region** (data residency: `us`, `eu`, `au`, `jp`).
- An **environment tag** (Development / Staging / Production) which influences default rate limits.

Once created, your domain is `acme-dev.us.auth0.com`. Treat this domain as configuration you reference everywhere.

### Registering an application

In **Applications → Applications → Create Application**, pick the type that matches your software. Each type pre-configures sensible grant types and token settings.

#### Single-Page Application (SPA)

A public client running entirely in the browser. It **cannot keep a secret**, so it uses Authorization Code flow with **PKCE** and never a client secret.

Key settings:

- **Allowed Callback URLs**: where Auth0 redirects after login, e.g. `http://localhost:3000/callback, https://app.acme.com/callback`.
- **Allowed Logout URLs**: where users land after logout.
- **Allowed Web Origins**: origins permitted to call `/oauth/token` and silent auth, e.g. `https://app.acme.com`.
- **Token Endpoint Authentication Method**: `None` (public client).

#### Regular Web Application

A traditional server-rendered app (Next.js with a server, Express, Django, Rails, ASP.NET). It is a **confidential client**: it has a backend that can store the **Client Secret** safely.

- **Allowed Callback URLs**: `https://app.acme.com/api/auth/callback`.
- **Token Endpoint Authentication Method**: `Post` or `Basic` (uses the secret).
- Uses the standard **Authorization Code** flow (PKCE still recommended and added automatically by SDKs).

#### Native Application

Mobile and desktop apps and CLIs. Public clients that use Authorization Code + PKCE and **custom URL schemes** or **claimed HTTPS links** for callbacks.

- **Allowed Callback URLs** (example): `com.acme.app://acme-dev.us.auth0.com/ios/com.acme.app/callback`.
- Token endpoint auth method: `None`.

#### Machine to Machine (M2M)

No user is involved — a backend service authenticates as itself. Uses the **Client Credentials** flow and a **Client Secret** (or private-key JWT). After creating an M2M app you authorize it against one or more **APIs** and select which permissions it may request.

### Application settings reference

The most commonly misconfigured fields:

| Setting | Purpose | Common mistake |
|---------|---------|----------------|
| **Allowed Callback URLs** | Exact URLs Auth0 may redirect to with the auth result | Trailing slash / wrong port → `Callback URL mismatch` |
| **Allowed Logout URLs** | Valid `returnTo` targets after logout | Missing entry → logout error |
| **Allowed Web Origins** | CORS origins for token & silent auth | Omitted for SPA → silent auth fails |
| **Grant Types** | Which OAuth grants the app may use | `client_credentials` missing on M2M apps |
| **Token Endpoint Auth Method** | `None` for public, `Post`/`Basic`/`private_key_jwt` for confidential | `None` on a confidential app |

These lists are **exact-match** and comma-separated. Wildcards are only allowed in limited subdomain positions and are discouraged.

### Defining an API (Resource Server)

In **Applications → APIs → Create API**:

- **Name**: human-friendly, e.g. `Orders API`.
- **Identifier (Audience)**: a stable URI, e.g. `https://api.acme.com`. Never change it after clients depend on it.
- **Signing Algorithm**: **RS256** (asymmetric; clients verify with the public JWKS).

Then configure:

- **Permissions** tab: add scopes like `read:orders`, `write:orders`, `delete:orders`.
- **RBAC Settings**: enable **RBAC** and **Add Permissions in the Access Token** to drive role-based authorization (chapter 9).
- **Token lifetime**: default 86400s (24h) — lower it for sensitive APIs.
- **Allow Offline Access**: enable to permit refresh tokens for this audience.

### Authorizing M2M access to an API

For an M2M app to obtain tokens for an API, create a **Client Grant** linking them. In the API's **Machine to Machine Applications** tab, toggle the app on and select the permissions it may request. This grant is the boundary: an M2M app can only ever receive the permissions explicitly granted here.

### Requesting your first token (M2M smoke test)

The fastest end-to-end validation is the Client Credentials flow with `curl`:

```bash
curl --request POST \
  --url 'https://acme-dev.us.auth0.com/oauth/token' \
  --header 'content-type: application/json' \
  --data '{
    "client_id": "YOUR_M2M_CLIENT_ID",
    "client_secret": "YOUR_M2M_CLIENT_SECRET",
    "audience": "https://api.acme.com",
    "grant_type": "client_credentials"
  }'
```

Response:

```json
{
  "access_token": "eyJhbGciOiJSUzI1NiIsInR5cCI6...",
  "token_type": "Bearer",
  "expires_in": 86400,
  "scope": "read:orders write:orders"
}
```

Decode the `access_token` at jwt.io and confirm `iss`, `aud`, and `scope` are what you expect.

### Configuration as code

For real projects, configure tenants reproducibly. The **Auth0 Terraform provider** manages clients, resource servers, connections, Actions, and more:

```hcl
resource "auth0_client" "spa" {
  name            = "Acme Web SPA"
  app_type        = "spa"
  callbacks       = ["https://app.acme.com/callback"]
  allowed_logout_urls = ["https://app.acme.com"]
  web_origins     = ["https://app.acme.com"]
  oidc_conformant = true

  grant_types = ["authorization_code", "refresh_token"]
}

resource "auth0_resource_server" "orders_api" {
  name                                            = "Orders API"
  identifier                                      = "https://api.acme.com"
  signing_alg                                     = "RS256"
  enforce_policies                                = true   # enable RBAC
  token_lifetime                                  = 3600
}
```

The **Auth0 CLI** is handy for quick scripted operations and local testing:

```bash
auth0 login
auth0 apps create --name "Acme Web SPA" --type spa \
  --callbacks "https://app.acme.com/callback"
auth0 apis create --name "Orders API" --identifier "https://api.acme.com"
```

### Key Takeaways

- Pick the application **type** that matches your runtime; it sets the correct grant types and secret handling.
- **SPA and Native are public clients** (PKCE, no secret); **Regular Web and M2M are confidential** (use the secret).
- **Callback, Logout, and Web Origins URLs are exact-match** — most "it doesn't work" issues are typos here.
- An **API** is identified by a stable **audience**; define **permissions** and use **RS256**.
- M2M access is gated by a **Client Grant** that caps the permissions a service can request.
- Validate setup quickly with a **Client Credentials** `curl` call, then decode the JWT.
- Use **Terraform** or the **Auth0 CLI** to manage configuration as code across environments.
