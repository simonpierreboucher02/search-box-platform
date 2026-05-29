# Auth0
## 1. Introduction & Fundamentals

Auth0 is a cloud-based **identity platform** (now part of **Okta**) that provides authentication and authorization as a service. Instead of building and maintaining your own login system, password storage, multi-factor authentication, social logins, and security infrastructure, you delegate these concerns to Auth0 and integrate via standard protocols (**OAuth 2.0** and **OpenID Connect**).

This first chapter establishes the core mental model: **tenants**, **applications**, **APIs**, and the **connections** that supply users. Every later chapter builds on these primitives.

### Why a dedicated identity platform

Authentication looks simple ("check a username and password") but correctly implementing it is hard: password hashing, breach detection, brute-force protection, MFA, social and enterprise federation, session management, token issuance and validation, and ongoing compliance (SOC 2, ISO 27001, GDPR). Auth0 centralizes all of this behind a **centralized authentication server** that your apps redirect to.

Key benefits:

- **Standards-based**: speaks OAuth 2.0 and OpenID Connect (OIDC), so any compliant client library works.
- **Extensible**: serverless **Actions** let you inject custom logic into login and token flows.
- **Multi-protocol federation**: database users, social providers (Google, GitHub, Apple), and enterprise IdPs (SAML, OIDC, AD/LDAP) all funnel into one identity layer.
- **Managed security**: bot detection, breached-password detection, suspicious IP throttling, and MFA are configuration toggles.

### The tenant

A **tenant** is the top-level isolation boundary for your Auth0 account. It is a logically isolated container holding your applications, APIs, users, connections, Actions, logs, and settings. Nothing is shared across tenants.

Each tenant has a unique **domain** of the form:

```
your-tenant.us.auth0.com
your-tenant.eu.auth0.com
your-tenant.au.auth0.com
```

The region (`us`, `eu`, `au`, `jp`) determines where your data is hosted. This domain is the **issuer** (`iss`) of every token Auth0 mints, and it is the base URL for the Authentication API and OIDC discovery document:

```
https://your-tenant.us.auth0.com/.well-known/openid-configuration
```

**Best practice:** create at least one tenant per environment. A common layout:

| Tenant | Purpose |
|--------|---------|
| `acme-dev.us.auth0.com` | Local development and testing |
| `acme-staging.us.auth0.com` | Pre-production QA |
| `acme.us.auth0.com` | Production |

Tenant configuration can be exported and promoted between environments using the **Deploy CLI** or **Terraform**, keeping environments consistent.

### Applications (Clients)

An **Application** (historically called a **Client**) represents a single piece of software that delegates authentication to Auth0. Every app you register gets a **Client ID** (public identifier) and, for confidential apps, a **Client Secret**.

Auth0 defines four application types, each mapping to an appropriate OAuth flow:

| Type | Examples | Confidential? | Typical flow |
|------|----------|---------------|--------------|
| **Single-Page App (SPA)** | React, Angular, Vue | No (public) | Authorization Code + PKCE |
| **Regular Web App** | Next.js, Express, Django, Rails | Yes | Authorization Code |
| **Native** | iOS, Android, desktop, CLI | No (public) | Authorization Code + PKCE |
| **Machine to Machine (M2M)** | Backend services, daemons, scripts | Yes | Client Credentials |

The type you choose determines which grant types are enabled and how secrets are handled. We cover application setup in chapter 2.

### APIs (Resource Servers)

An **API** in Auth0 (the OAuth term is **Resource Server**) represents a protected backend resource that you want to secure with access tokens. Each API has:

- A unique **Identifier** (the **audience**, or `aud`), conventionally a URL such as `https://api.acme.com`. It is just an identifier — it does not need to be a real, reachable URL.
- A **signing algorithm** (use **RS256**).
- A set of **permissions** (scopes) such as `read:orders`, `write:orders`.

When an application requests a token by passing `audience=https://api.acme.com`, Auth0 issues a JWT **access token** scoped to that API. Your backend then validates the token and checks its scopes/permissions.

### Connections

A **connection** is a source of users. Auth0 supports several categories:

- **Database connections**: users stored in Auth0 (or in your own database via a custom database connection).
- **Social connections**: Google, Facebook, GitHub, Apple, Microsoft, and dozens more.
- **Enterprise connections**: SAML, OIDC, Azure AD / Entra ID, Google Workspace, ADFS, LDAP.
- **Passwordless connections**: email magic links, SMS one-time codes.

A connection is enabled per-application. The same user can authenticate through multiple connections, and **account linking** can merge those identities.

### How a login works end to end

A high-level flow that ties the primitives together:

1. Your **application** redirects the browser to Auth0's **`/authorize`** endpoint (on your **tenant** domain).
2. Auth0 presents **Universal Login** and authenticates the user against an enabled **connection**.
3. **Actions** (post-login) may run to enrich the token or enforce policy.
4. Auth0 redirects back to your app with an authorization code.
5. Your app exchanges the code for an **ID token** (who the user is) and, if an **API** audience was requested, an **access token** (what they can do).
6. Your app calls your **API** with the access token; the API validates it.

```text
Browser ──▶ /authorize ──▶ Universal Login ──▶ Connection (DB/Social/Enterprise)
   ▲                                                    │
   │                                            Actions (post-login)
   └────── redirect with code ◀─────────────────────────┘
App ──▶ /oauth/token ──▶ { id_token, access_token, refresh_token }
App ──▶ Your API (Bearer access_token) ──▶ validate + authorize
```

### Authentication API vs Management API

Auth0 exposes two distinct HTTP APIs you will use:

- **Authentication API**: end-user facing. Drives login, logout, token exchange, password reset, signup, and OIDC discovery. Endpoints like `/authorize`, `/oauth/token`, `/userinfo`.
- **Management API**: administrative. Programmatically create users, configure connections, manage roles, read logs. Base path `https://your-tenant.us.auth0.com/api/v2/`. Covered in chapter 9.

### The Dashboard and tooling

- **Auth0 Dashboard**: the web UI for configuring everything.
- **Auth0 CLI** (`auth0`): scriptable management and local testing.
- **Deploy CLI / Terraform provider**: infrastructure-as-code for tenant configuration.
- **SDKs / Quickstarts**: per-framework libraries that implement the flows correctly so you write minimal auth code.

### Key Takeaways

- A **tenant** is the isolated container for everything; its domain is the token **issuer**. Use one tenant per environment (dev/staging/prod).
- An **Application** is a piece of software that delegates auth; its type (SPA, Regular Web, Native, M2M) dictates the OAuth flow.
- An **API (Resource Server)** is a protected backend identified by an **audience**; access tokens are scoped to it.
- A **connection** is a source of users: database, social, enterprise, or passwordless.
- Login is a redirect-based flow to **Universal Login**; apps receive an **ID token** (identity) and **access token** (authorization).
- Two HTTP APIs: the **Authentication API** (end users) and the **Management API** (administration).
