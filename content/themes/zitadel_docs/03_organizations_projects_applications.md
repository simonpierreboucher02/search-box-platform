# Zitadel
## 3. Organizations, Projects & Applications

This chapter explains Zitadel's central building blocks — **organizations**, **projects**, and **applications** — and how they fit together to model your software's security context.

### 3.1 Organizations (Tenants)

An **organization** is a **tenant** inside an instance. It is the container for **users**, **service accounts**, **domains**, and **projects**, and each org maintains its own user pool and policies. Multi-tenant SaaS is typically modeled as *one organization per customer*.

Key properties:

- Each org has a unique **organization ID** and a **primary domain**.
- Org admins (e.g. role `ORG_OWNER`) manage users, projects, and policies for their org only.
- The instance's default org (often named *ZITADEL*) holds platform-level administrators.

Create an organization with the v2 API:

```bash
curl -X POST https://my-instance.zitadel.cloud/v2/organizations \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "name": "Acme Corp" }'
```

```json
{
  "organizationId": "287654321987654321",
  "createdAdmins": []
}
```

### 3.2 Projects (Security Contexts)

A **project** is the **vessel that holds applications and roles** and defines the security context for a single software solution. Crucially, **all applications within a project share the same roles, grants, and role assignments** — define a role like `admin` once on the project and it applies to your web app, mobile app, and APIs alike.

Create a project inside an org:

```bash
curl -X POST https://my-instance.zitadel.cloud/v2beta/projects \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-zitadel-orgid: 287654321987654321" \
  -H "Content-Type: application/json" \
  -d '{ "name": "Customer Portal" }'
```

Useful project options:

| Option | Effect |
|--------|--------|
| **Assert Roles on Authentication** | Include the user's project roles as claims in tokens |
| **Check Roles on Authentication** | User must have at least one project role to log in |
| **Check for Project on Authentication** | User's org must have access (grant) to the project |
| **Private Labeling** | Which org's branding the login UI shows |

### 3.3 Granted Projects (Delegation)

You can let **another organization use your project** via a **project grant**. The granted org can then assign the roles *you* defined to *their* users without your involvement — the foundation of B2B delegated administration (covered further in chapter 7).

```bash
# Grant project to another org with a subset of roles
curl -X POST "https://my-instance.zitadel.cloud/management/v1/projects/$PROJECT_ID/grants" \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-zitadel-orgid: $OWNER_ORG_ID" \
  -H "Content-Type: application/json" \
  -d '{ "grantedOrgId": "311111111111111111", "roleKeys": ["reader", "writer"] }'
```

### 3.4 Roles on a Project

Roles are simple key/display-name/group tuples defined at the project level:

```bash
curl -X POST "https://my-instance.zitadel.cloud/management/v1/projects/$PROJECT_ID/roles" \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-zitadel-orgid: $ORG_ID" \
  -H "Content-Type: application/json" \
  -d '{ "roleKey": "admin", "displayName": "Administrator", "group": "management" }'
```

Roles only become effective when **authorized** (assigned) to a user — see chapter 7.

### 3.5 Applications — The Entry Points

**Applications** are how clients connect to a project. Users log in to a frontend app, or your backend validates tokens for an API. Zitadel offers **five application types**, each mapping to a real-world architecture and protocol:

| Type | Use case | Protocol / auth |
|------|----------|-----------------|
| **Web** | Server-side web app (Java, .NET, Node) | OIDC, confidential client (secret or JWT) |
| **Native** | Mobile / desktop / CLI | OIDC + **PKCE**, public client |
| **User Agent** | SPA (React, Angular, Vue) | OIDC + **PKCE**, public client |
| **API** | Backend / resource server | OAuth 2.0 token validation (JWT or introspection) |
| **SAML** | Enterprise SSO via SAML 2.0 | SAML 2.0 service provider |

#### Choosing auth method per type

- **Web** apps are *confidential* — they can hold a client secret. Prefer **Code + PKCE**, and use **Private Key JWT** (no shared secret) for the strongest option.
- **SPA / Native** apps are *public* — they cannot keep a secret, so they **must** use **Authorization Code + PKCE**.
- **API** apps validate incoming access tokens via **JWT** profile (offline, using JWKS) or **token introspection** (online).

### 3.6 Creating an OIDC Application

Create a web application configured for the authorization-code + PKCE flow:

```bash
curl -X POST \
  "https://my-instance.zitadel.cloud/management/v1/projects/$PROJECT_ID/apps/oidc" \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-zitadel-orgid: $ORG_ID" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Portal Web",
    "redirectUris": ["https://app.example.com/auth/callback"],
    "postLogoutRedirectUris": ["https://app.example.com/"],
    "responseTypes": ["OIDC_RESPONSE_TYPE_CODE"],
    "grantTypes": ["OIDC_GRANT_TYPE_AUTHORIZATION_CODE"],
    "appType": "OIDC_APP_TYPE_WEB",
    "authMethodType": "OIDC_AUTH_METHOD_TYPE_BASIC",
    "devMode": false,
    "accessTokenType": "OIDC_TOKEN_TYPE_JWT"
  }'
```

```json
{
  "appId": "299999999999999999",
  "clientId": "299999999999999999@portal",
  "clientSecret": "GeneratedSecretShownOnce",
  "noneCompliant": false
}
```

> The **clientSecret** is returned only once at creation — store it securely.

### 3.7 Putting It Together — A Worked Model

For a B2B SaaS named *Portal*:

1. Create one **project** "Customer Portal" in your own org.
2. Add a **User-Agent app** (the SPA), an **API app** (the backend), and define roles `admin`, `member`.
3. For each customer, create an **organization**; **grant** the project to it.
4. Customer org owners **authorize** their users with `admin`/`member` roles.
5. Tokens issued to those users carry the project roles as claims — your API enforces them.

```
Your Org ──owns──► Project "Customer Portal" (roles: admin, member)
   │                   ├── App: SPA (User Agent)
   │                   └── App: Backend (API)
   └──grants project──► Customer Org A ──authorizes──► users (admin/member)
```

### Key Takeaways

- **Organizations** are tenants holding users, domains, and projects; model one org per customer for SaaS.
- A **project** is a security context that **shares roles and authorizations across all its applications**.
- **Project grants** delegate a project (and a subset of roles) to another org for B2B self-service.
- Zitadel has **five application types**: **Web, Native, User Agent, API, SAML**.
- **Public** clients (SPA/Native) must use **Authorization Code + PKCE**; **API** apps validate tokens via JWT or introspection.
- A client **secret** is shown only once at creation — capture it immediately.
