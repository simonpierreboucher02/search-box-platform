# Authentik
## 1. Introduction and Fundamentals

**authentik** is an open-source **Identity Provider (IdP)** and **Single Sign-On (SSO)** platform that lets you centralize authentication, authorization, and user management for all of your applications. It is a self-hosted alternative to commercial products such as Okta, Auth0, Microsoft Entra ID (Azure AD), and Keycloak. This first chapter introduces the core philosophy, terminology, and architecture you will rely on throughout the rest of this knowledge base.

### What authentik Is

authentik acts as the **central authority for identity** in your infrastructure. Instead of each application maintaining its own login form, password database, and session logic, applications delegate authentication to authentik. A user logs in once, and authentik issues the tokens or assertions that downstream applications trust.

- It speaks every major protocol: **OAuth 2.0 / OpenID Connect (OIDC)**, **SAML 2.0**, **LDAP**, **RADIUS**, **SCIM**, and **Kerberos**.
- It can be both a **provider** (apps trust authentik) and a **source consumer** (authentik trusts upstream IdPs and directories).
- Its **flow engine** makes the entire login experience programmable, so you can build custom enrollment, recovery, and MFA journeys without writing application code.

### Why Use an Identity Provider

Running authentication per-application creates duplicated effort and security risk. A dedicated IdP centralizes the hardest parts of identity.

| Concern | Without an IdP | With authentik |
|---------|----------------|----------------|
| Passwords | Stored in every app DB | Stored once, hardened centrally |
| MFA | Per-app, inconsistent | Enforced uniformly via stages |
| Onboarding/offboarding | Manual, error-prone | One place to grant/revoke access |
| Audit | Scattered logs | Centralized event log |
| Protocol support | Each app reimplements | One IdP, many protocols |

### Editions and Licensing

authentik is developed by **Authentik Security, Inc.** and is released under the **MIT license** for the open-source core. There are two main tiers:

- **authentik (open source)** — the full self-hosted core, free forever, covering flows, providers, sources, outposts, and the API.
- **authentik Enterprise** — adds support, plus enterprise features such as RAC (Remote Access Control), advanced reporting, and (as of 2026) the **Account Lockdown** panic button and device-based **conditional access** connectors (Fleet, Google Chrome Device Trust).

> As of mid-2026 the current release line is **authentik 2026.5**, which moved the project to a **three-month release cadence**. Versions are date-based: `YYYY.M.patch` (for example `2026.5.2`).

### Core Building Blocks

The authentik mental model rests on a small set of nouns. Understanding how they connect is the key to everything else.

#### Applications and Providers

- A **Provider** is the protocol-level integration (OAuth2, SAML, Proxy, LDAP, RADIUS, SCIM). It defines *how* an external service talks to authentik.
- An **Application** is the user-facing object shown on the **User Library** dashboard. Each application is linked to exactly one provider and carries the access policies.

#### Flows, Stages, and Policies

- A **Flow** is an ordered sequence of steps describing a user journey (login, enrollment, recovery, logout, unenrollment).
- A **Stage** is a single step within a flow (prompt for password, validate an authenticator, send an email).
- A **Policy** is a yes/no gate, evaluated dynamically, that decides whether a stage/flow is shown or whether access is granted.
- **Bindings** glue policies to flows/stages and stages to flows, with an explicit **order**.

#### Sources

A **Source** connects authentik to an external user directory or upstream IdP, enabling social login (Google, GitHub, Discord), enterprise directory sync (Active Directory, FreeIPA over LDAP), or federation (OAuth/SAML/SCIM/Kerberos).

#### Outposts

An **Outpost** is a separate deployment component that authentik manages. It runs the **Proxy**, **LDAP**, or **RADIUS** provider logic close to your applications, enabling forward authentication and protocol bridging.

### High-Level Architecture

A running authentik instance is composed of a handful of cooperating services.

```
                 ┌─────────────────────────────┐
   Browser ────► │  authentik server (Python/   │
   App ─────────►│  Go) — UI, API, flow engine  │
                 └──────────────┬──────────────┘
                                │
        ┌───────────────┬───────┴────────┬───────────────┐
        ▼               ▼                ▼               ▼
  ┌───────────┐  ┌────────────┐   ┌────────────┐  ┌────────────┐
  │ PostgreSQL│  │   Redis     │   │  worker    │  │  Outposts  │
  │ (state)   │  │ (cache/queue│   │ (tasks,    │  │ (proxy/    │
  │           │  │  sessions)  │   │  blueprints│  │  ldap/     │
  └───────────┘  └────────────┘   └────────────┘  │  radius)   │
                                                   └────────────┘
```

- **server** — serves the web UI (the React-based admin and user interface), the REST API, and the embedded outpost. It also runs the **flow interpreter**.
- **worker** — executes background tasks: sending email, scheduled jobs, blueprint application, and source synchronization. In 2026.5 the worker starts via a **Rust entrypoint**, cutting roughly 200 MB of memory per container.
- **PostgreSQL** — the system of record for all configuration and user data.
- **Redis** — caching, task queue (via the worker), and session storage.

### A Typical Login, Step by Step

1. A user opens `https://app.example.com` (an application protected by authentik).
2. The app redirects the browser to authentik's **authorization** or **authentication flow**.
3. authentik runs the bound **flow** — identification, password, then an MFA **authenticator validation** stage.
4. **Policies** evaluate at each step (for example, "require MFA if the user is in group `admins`").
5. On success, the flow's final stage issues the protocol artifact: an **OAuth2 token**, a **SAML assertion**, or sets the proxy session.
6. The user is redirected back to the application, now authenticated.

### Key Terminology Reference

| Term | Meaning |
|------|---------|
| **akadmin** | The default built-in superuser created on first setup |
| **Brand** (formerly Tenant) | Per-domain branding and default-flow configuration |
| **Embedded outpost** | The proxy/LDAP outpost that ships inside the server container |
| **Property mapping** | Expression that shapes claims/attributes sent to apps |
| **Expression** | Python snippet used in policies and mappings |
| **Blueprint** | YAML file describing configuration-as-code |
| **Token** | API token or app password issued to a user/service account |

### Key Takeaways

- authentik is a self-hosted **IdP/SSO** covering OAuth2/OIDC, SAML, LDAP, RADIUS, SCIM, and Kerberos.
- The core is **MIT-licensed and free**; **Enterprise** adds support and advanced features.
- Releases are **date-based** (e.g., `2026.5`) on a **three-month cadence**.
- The mental model is: **Applications** link to **Providers**; **Flows** orchestrate **Stages** gated by **Policies**; **Sources** bring users in; **Outposts** extend authentik to your edge.
- The runtime is **server + worker + PostgreSQL + Redis**, optionally extended by **outposts**.
