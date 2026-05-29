# FusionAuth
## 1. Introduction and Fundamentals

FusionAuth is a complete **authentication and user management (CIAM)** platform that you
download and run yourself or consume as a managed cloud service. Unlike many competitors,
the **same binary** powers the free Community edition and the paid plans, and there is no
artificial user cap. It is built to be developer-first, API-complete, and deployable in any
environment that can run a JVM and a database.

This first chapter establishes the mental model you need before installing anything: the core
objects, how they nest, and where FusionAuth sits in your architecture.

### What FusionAuth Provides

- **Standards-based authentication**: OAuth 2.0, OpenID Connect (OIDC), SAML v2 (as both
  IdP and SP).
- **User management**: registration, profile storage, password hashing, account lockout,
  search.
- **Authorization primitives**: roles, groups, application registrations, and Fine-Grained
  Authorization (FGA).
- **Security features**: MFA (TOTP, SMS, email, WebAuthn/passkeys), breached-password
  detection, advanced threat detection, rate limiting.
- **Extensibility**: JavaScript **lambdas**, **webhooks**, themeable hosted login pages, and
  a comprehensive REST API with official client libraries.

As of 2026 the current release line is **1.66.x**, with recent releases adding phone number
as a first-class identity, **Lambda Secrets**, **DPoP** (Demonstrating Proof-of-Possession),
and an **MFA Lambda** for granular challenge control.

### The Object Model

FusionAuth's data model is hierarchical. Understanding the nesting prevents most
beginner confusion.

```
System (one FusionAuth instance)
└── Tenant            (logical isolation boundary; default tenant exists)
    ├── Application    (a thing users log in to: web app, mobile app, API)
    │   ├── Roles      (application-scoped: admin, user, editor)
    │   └── OAuth config (redirect URIs, grants, client secret)
    ├── Users          (belong to a tenant)
    │   └── Registrations (a user's membership in an application + their roles)
    └── Groups         (collections of users, can map to application roles)
```

| Concept | Definition |
|---------|------------|
| **Tenant** | An isolation boundary. Users, applications, and configuration live inside a tenant. Use multiple tenants for SaaS multi-customer isolation. |
| **Application** | Anything a user authenticates to. Each application has its own OAuth client ID, redirect URIs, and roles. |
| **User** | A person (or machine identity) with credentials and a profile. A user belongs to exactly one tenant. |
| **Registration** | The link between a **user** and an **application**, carrying application-specific roles and data. A user with no registration can still exist. |
| **Group** | A named collection of users, optionally mapped to application roles for bulk authorization. |
| **Entity** | A non-user actor (a device, a service, an organization) used for machine-to-machine and FGA scenarios. |

### Identity-First, Not Application-First

A key insight: in FusionAuth a **user exists independently of any application**. A person can
sign up once and then be registered to many applications under the same tenant. This is the
CIAM model — one identity, many relying parties — versus a per-app username/password silo.

### Where FusionAuth Fits

FusionAuth is the **Identity Provider (IdP)**. Your applications are **relying parties** that
delegate login to it.

```
                 ┌────────────────────┐
   Browser ────▶ │  Your Web App      │
      │          └─────────┬──────────┘
      │  redirect to login │ OAuth Authorization Code
      ▼                    ▼
  ┌───────────────────────────────────┐
  │            FusionAuth              │
  │  hosted login • token issuance     │
  │  user store • MFA • webhooks       │
  └───────────────────────────────────┘
```

Your app never sees the user's password. It receives **tokens** (an ID token, an access
token) after a standards-compliant OAuth exchange.

### Editions

| Edition | Cost | Notes |
|---------|------|-------|
| **Community** | Free, self-hosted | Full auth, unlimited users, no paid features (e.g. advanced MFA UI, SAML may differ by version). |
| **Cloud** | Subscription | Managed hosting, SLAs, paid features unlocked via license. |
| **Self-hosted licensed** | Subscription | Run your own infra, unlock paid features with a license key. |

You can start fully free and add a license later without migrating data.

### A Minimal First Interaction

Once running, the REST API is the canonical interface. Every Admin UI action maps to an API
call. A trivial "is it alive" check:

```bash
curl -s http://localhost:9011/api/status | jq .
```

Creating a tenant-scoped object always uses an **API key** in the `Authorization` header
(note: no `Bearer` prefix for API keys):

```bash
curl -X POST http://localhost:9011/api/application \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{ "application": { "name": "My First App" } }'
```

### How to Read This Guide

The chapters follow a fundamentals-to-production path:

1. Fundamentals (this chapter)
2. Installation & setup (Docker, Kickstart)
3. Tenants & applications
4. OAuth2/OIDC flows & hosted login
5. Users, registrations & the User API
6. JWT, tokens & signing keys
7. Lambdas & customization (themes)
8. The client API & SDKs
9. Webhooks, MFA & security
10. Production best practices

### Key Takeaways

- FusionAuth is a self-hostable, API-complete CIAM and IdP platform; one binary spans free
  and paid tiers.
- The object hierarchy is **Tenant → Application + Users → Registrations**, with Groups and
  Entities as supporting concepts.
- Users exist independently of applications; **registrations** connect them.
- Your apps are relying parties that receive tokens; FusionAuth holds the credentials.
- The current 2026 line is 1.66.x with phone-identity, Lambda Secrets, DPoP, and the MFA
  Lambda among recent additions.
- The REST API (authenticated by API keys) is the source of truth; the Admin UI is a client
  of it.
