# Zitadel
## 1. Introduction & Fundamentals

**Zitadel** is an open-source **identity and access management (IAM)** platform that provides authentication, authorization, and identity infrastructure for applications and APIs. It combines a turnkey product (login UI, user management, multi-factor authentication) with a fully programmable, **API-first** core. Zitadel is built on **event sourcing** and is designed for **multi-tenancy** from the ground up, making it well suited for B2B SaaS, B2C, and internal enterprise scenarios.

As of mid-2026, the current major line is **Zitadel v4** (general availability), with releases such as **v4.15.0**. v4 introduced the self-hosted **Login UI v2** (now the default), the **resource-based v2 APIs**, **Service Ping**, official SDKs for Java, Python, PHP, and Ruby, and OAuth 2.0 **Device Authorization Grant**.

### 1.1 What Problem Zitadel Solves

Building secure authentication is hard: you need standards-compliant protocols, session handling, MFA, password policies, federation, audit trails, and tenant isolation. Zitadel provides all of this so teams avoid building (and maintaining) their own auth stack.

- **Authentication** — verify *who* a user is, via password, passkeys/WebAuthn, OTP, social login, or enterprise federation.
- **Authorization** — decide *what* a user may do, via roles, project grants, and delegated administration.
- **Identity infrastructure** — issue and validate **OIDC/OAuth 2.0** tokens and **SAML 2.0** assertions for your apps.

### 1.2 Standards & Certifications

Zitadel is a **certified OpenID Connect provider** and implements industry standards so you can integrate with any compliant library in any language without vendor lock-in:

| Standard | Purpose in Zitadel |
|----------|--------------------|
| **OpenID Connect 1.0** | User authentication, ID tokens, UserInfo |
| **OAuth 2.0** | Access tokens, scopes, API protection |
| **OAuth 2.0 PKCE** | Secure auth for SPAs and native apps |
| **OAuth 2.0 Device Grant** | Smart TVs, CLIs, IoT (limited input) |
| **SAML 2.0** | Enterprise SSO and federation |
| **JWT (RFC 7519)** | Token format, private-key-JWT auth |
| **SCIM 2.0** | User provisioning (where enabled) |

### 1.3 Core Concepts (the Object Model)

Zitadel organizes everything into a clear hierarchy. Understanding it is essential before any integration.

```
Instance (tenant boundary / virtual installation)
└── Organization (a "tenant" inside the instance)
    ├── Users (human) & Service Accounts (machine)
    ├── Domains
    └── Projects
        ├── Applications (Web, Native, User-Agent, API, SAML)
        └── Roles  ──►  granted to users via Authorizations
```

- **Instance** — a virtual Zitadel installation; the outermost isolation boundary. One physical deployment can host many instances (managed via the **System API**).
- **Organization** — a tenant within an instance. Holds users, domains, and projects. The default org created at setup is often called *ZITADEL* and contains the platform admins.
- **Project** — a security context that groups **applications** and defines **roles**. All apps in a project share the same roles and authorizations.
- **Application** — the entry point clients use: a frontend app users log into, or an API/backend that validates tokens.
- **User** — a human (type *human*) or machine (type *machine*, also called **service account**).
- **Role / Authorization** — a role defined on a project, assigned (authorized) to a user.

### 1.4 Architecture at a Glance

Zitadel is a single Go binary backed by **PostgreSQL**. State is persisted as an immutable, append-only stream of events (**event sourcing**), and read models ("projections") are derived from those events. This yields:

- A complete, tamper-evident **audit trail** of every change.
- Strong **eventual consistency** with point-in-time reconstruction.
- Horizontal scalability — stateless API nodes share one database.

```
        ┌─────────────┐   ┌─────────────┐
Clients │  API nodes  │…  │  API nodes  │  (stateless, Go)
        └──────┬──────┘   └──────┬──────┘
               └────────┬────────┘
                  ┌──────▼──────┐
                  │ PostgreSQL  │  (event store + projections)
                  └─────────────┘
```

### 1.5 Cloud vs. Self-Hosted

Zitadel offers two consumption models with identical core features:

| Aspect | **Zitadel Cloud** | **Self-Hosted** |
|--------|-------------------|-----------------|
| Operations | Fully managed by Zitadel | You run and patch it |
| Data residency | Selected regions | Your infrastructure |
| Database | Managed | You provide PostgreSQL |
| Cost model | Usage / subscription | Infra + Enterprise option |
| Best for | Fast start, no ops | Full control, compliance |

### 1.6 A First Look — Authenticating a Request

Every API call to Zitadel uses a **Bearer token** in the `Authorization` header. A quick public endpoint to confirm an instance is reachable is the OIDC discovery document:

```bash
curl https://my-instance.zitadel.cloud/.well-known/openid-configuration
```

```json
{
  "issuer": "https://my-instance.zitadel.cloud",
  "authorization_endpoint": "https://my-instance.zitadel.cloud/oauth/v2/authorize",
  "token_endpoint": "https://my-instance.zitadel.cloud/oauth/v2/token",
  "userinfo_endpoint": "https://my-instance.zitadel.cloud/oidc/v1/userinfo",
  "jwks_uri": "https://my-instance.zitadel.cloud/oauth/v2/keys",
  "end_session_endpoint": "https://my-instance.zitadel.cloud/oidc/v1/end_session"
}
```

### 1.7 The Console

The **Console** is Zitadel's web admin UI (served at the instance root domain). From it you create organizations, projects, applications, users, and policies — every action is also available through the APIs, so the Console is a convenience layer, not a requirement.

### Key Takeaways

- **Zitadel** is an open-source, API-first IAM platform built on **event sourcing** over **PostgreSQL**, with native **multi-tenancy**.
- The object model is **Instance → Organization → Project → Application/Roles → Users/Authorizations**.
- It is a **certified OpenID Connect** provider supporting **OIDC, OAuth 2.0, SAML 2.0**, device flow, and JWT-based auth.
- The current major line is **v4** with **Login UI v2** and **resource-based v2 APIs** as the modern default.
- Choose **Zitadel Cloud** for zero-ops or **self-hosting** for full control; both share the same feature set.
- All API access uses **Bearer tokens**; explore an instance via `/.well-known/openid-configuration`.
