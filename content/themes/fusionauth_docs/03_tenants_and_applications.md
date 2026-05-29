# FusionAuth
## 3. Tenants and Applications

Tenants and applications are the two structural pillars of a FusionAuth deployment. A
**tenant** is an isolation boundary; an **application** is something users log in to. Getting
this layout right early avoids painful data migrations later, especially for multi-customer
SaaS products.

### Tenants

Every FusionAuth instance ships with a **Default** tenant. A tenant scopes:

- **Users** — a user belongs to exactly one tenant; the same email can exist in two tenants
  as two separate users.
- **Applications** — applications live within a tenant.
- **Configuration** — password rules, JWT defaults, email templates, themes, MFA policy,
  issuer, and more are tenant-level defaults.

#### When to use multiple tenants

| Scenario | Recommendation |
|----------|----------------|
| One product, one user pool | Single (default) tenant. |
| B2B SaaS, isolate each customer's users | One tenant per customer (or use Entities/orgs if you need shared login). |
| Separate prod-like staging inside one instance | Separate tenants, though separate instances are cleaner. |

#### Creating a tenant via the API

```bash
curl -X POST http://localhost:9011/api/tenant \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "tenant": {
      "name": "Acme Corp",
      "issuer": "acme.example.com",
      "jwtConfiguration": {
        "timeToLiveInSeconds": 3600,
        "refreshTokenTimeToLiveInMinutes": 43200
      },
      "passwordValidationRules": {
        "minLength": 12,
        "requireMixedCase": true,
        "requireNonAlpha": true,
        "requireNumber": true,
        "breachDetection": { "enabled": true }
      }
    }
  }'
```

#### Targeting a tenant on requests

When more than one tenant exists, most API calls require you to specify which tenant they act
against, using the `X-FusionAuth-TenantId` header:

```bash
curl http://localhost:9011/api/user?email=jane@acme.com \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "X-FusionAuth-TenantId: 8f8e..."
```

An API key can be **scoped to a single tenant**, in which case the header is implied and the
key cannot touch other tenants — a good least-privilege practice.

### Applications

An **application** represents a relying party: a SPA, a server-rendered web app, a mobile app,
or a backend API. Each application has its own:

- **Client ID** (the application's `id`) and **client secret**.
- **OAuth configuration**: authorized redirect URLs, logout URL, enabled grant types,
  PKCE policy.
- **Roles**: application-scoped authorization labels.
- **JWT configuration**: optionally overriding tenant defaults (see chapter 6).

#### Creating an application

```bash
curl -X POST http://localhost:9011/api/application \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "application": {
      "name": "Acme Dashboard",
      "oauthConfiguration": {
        "authorizedRedirectURLs": [
          "https://app.acme.com/oauth-callback"
        ],
        "logoutURL": "https://app.acme.com/",
        "enabledGrants": ["authorization_code", "refresh_token"],
        "requireRegistration": true,
        "proofKeyForCodeExchangePolicy": "Required",
        "clientAuthenticationPolicy": "Required"
      },
      "roles": [
        { "name": "admin", "isDefault": false, "isSuperRole": true },
        { "name": "user",  "isDefault": true }
      ]
    }
  }'
```

The response contains the generated `application.id` (your **client_id**) and
`application.oauthConfiguration.clientSecret`.

#### Key OAuth configuration fields

| Field | Meaning |
|-------|---------|
| `authorizedRedirectURLs` | Exact-match allowlist of callback URIs. Wildcards are discouraged. |
| `enabledGrants` | Which OAuth grants are permitted (e.g. `authorization_code`, `refresh_token`, `client_credentials`). |
| `proofKeyForCodeExchangePolicy` | `Required`, `NotRequired`, or `Required for public clients`. Require PKCE for SPAs/mobile. |
| `clientAuthenticationPolicy` | Whether a client secret is required (`Required`, `NotRequired`, `NotRequiredWhenUsingPKCE`). |
| `requireRegistration` | If true, users must be registered to the app to log in. |
| `logoutURL` | Where FusionAuth redirects after logout. |

### Roles and Registrations

Roles are **defined on the application** but **assigned through a registration**. A registration
is the user↔application link:

```bash
curl -X POST http://localhost:9011/api/user/registration/${USER_ID} \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "registration": {
      "applicationId": "'"${APP_ID}"'",
      "roles": ["admin", "user"]
    }
  }'
```

These roles flow into the JWT (commonly as the `roles` claim) so your app can authorize
requests without calling FusionAuth on every request.

### Groups: Authorization at Scale

Instead of assigning roles per user, create a **group**, attach **Application Role mappings**,
and add users to the group. Adding a user to the group grants them the mapped roles in the
mapped application. This is ideal for "all members of the Engineering group get the `editor`
role in the Wiki app."

```bash
curl -X POST http://localhost:9011/api/group \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "group": {
      "name": "Engineering",
      "roleIds": ["<editor-role-id-in-wiki-app>"]
    }
  }'
```

### Mapping Tenants, Apps, and Identity Providers

A single tenant can host many applications. Login flows, password policies, and themes are
inherited from the tenant but can be overridden per application where supported. **Identity
providers** (Google, SAML, OIDC) are configured at the system level and then enabled
per-application, so you can let App A use Google login while App B does not.

### Key Takeaways

- A **tenant** isolates users, applications, and config; use one per customer for B2B
  isolation, otherwise the default tenant.
- Specify `X-FusionAuth-TenantId` (or use a tenant-scoped API key) once multiple tenants
  exist.
- An **application** is a relying party with its own client ID/secret, redirect allowlist,
  enabled grants, PKCE policy, and roles.
- Roles are **defined on the application** and **assigned via registrations** (or via group
  role mappings).
- Use **groups** with application role mappings to manage authorization at scale.
- Enforce **PKCE** and exact-match redirect URLs to harden OAuth from the start.
