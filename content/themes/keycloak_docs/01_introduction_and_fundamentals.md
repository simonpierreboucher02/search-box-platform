# Keycloak
## 1. Introduction & Fundamentals

Keycloak is an **open-source Identity and Access Management (IAM)** solution sponsored by Red Hat and incubated under the **Cloud Native Computing Foundation (CNCF)**. It provides **Single Sign-On (SSO)**, identity brokering, social login, user federation, and fine-grained authorization for modern applications and services. Instead of building authentication and user management into every application, you delegate these concerns to Keycloak and integrate via standard protocols.

This first chapter establishes the vocabulary and mental model you will use throughout the rest of this learning path.

### Why an Identity Provider?

A dedicated **Identity Provider (IdP)** centralizes security-sensitive logic that is easy to get wrong: password storage, brute-force protection, token issuance, MFA, and session management. The benefits are concrete:

- **Single Sign-On**: a user authenticates once and accesses many applications without re-entering credentials.
- **Standard protocols**: applications speak **OpenID Connect (OIDC)** and **SAML 2.0** instead of bespoke auth.
- **Centralized policy**: password rules, MFA requirements, and session limits are enforced in one place.
- **Federation**: existing user stores (LDAP, Active Directory) and external IdPs are reused.

### Core Concepts

The Keycloak data model is hierarchical. Understanding these objects is essential before configuring anything.

| Concept | Description |
|---------|-------------|
| **Realm** | An isolated security domain. Users, clients, roles, and configuration in one realm are invisible to other realms. |
| **Client** | An application or service that wants to use Keycloak for authentication or authorization. |
| **User** | An entity (person or service) that can log in. Owns credentials, attributes, roles, and group memberships. |
| **Role** | A named permission. Can be a **realm role** (global) or a **client role** (scoped to one client). |
| **Group** | A collection of users that can carry roles and attributes, supporting nested hierarchies. |
| **Identity Provider** | An external source of identity (another OIDC/SAML IdP or a social network) that Keycloak brokers. |
| **User Federation** | A connection to an external user store such as LDAP or Active Directory. |
| **Client Scope** | A reusable set of protocol mappers and roles shared across clients. |

#### The master realm

Every Keycloak server ships with a **master realm**. It exists solely to manage the server itself and the administrators who create and manage other realms. **Best practice: never place application users in the master realm.** Create dedicated realms for your applications and reserve `master` for top-level administration only.

### Protocols at a Glance

Keycloak supports two principal SSO protocols. You will rarely implement them by hand, but you must know which to choose.

- **OpenID Connect (OIDC)**: a thin identity layer on top of **OAuth 2.0**. JSON/JWT-based, REST-friendly, ideal for SPAs, mobile apps, and microservices. This is the default and recommended choice for new applications.
- **SAML 2.0**: an older XML-based standard still common in enterprise and government. Choose it when integrating legacy applications or partners that only speak SAML.

```text
Application  --OIDC/SAML-->  Keycloak  --LDAP/OIDC/SAML-->  External IdP / Directory
   (client)                  (broker)                        (source of truth)
```

### Tokens in Brief

When a user authenticates via OIDC, Keycloak issues three kinds of tokens. They are covered in depth in chapters 5 and 9, but the summary is:

- **Access token**: a signed **JWT** presented to APIs to prove authorization. Short-lived (minutes).
- **ID token**: a JWT carrying the authenticated user's identity claims, consumed by the client.
- **Refresh token**: used to obtain new access tokens without re-authenticating. Longer-lived.

```json
{
  "exp": 1764500000,
  "iat": 1764499700,
  "iss": "https://auth.example.com/realms/myrealm",
  "sub": "f1c8e2a4-...-9b3d",
  "typ": "Bearer",
  "azp": "web-app",
  "preferred_username": "alice",
  "realm_access": { "roles": ["user", "auditor"] }
}
```

### The Quarkus Distribution

Since **Keycloak 17**, the server is built on **Quarkus**, replacing the legacy WildFly distribution. As of 2026 the current line is the **Keycloak 26.x** series (26.6.0 released April 2026). The Quarkus distribution offers:

- Faster startup and lower memory footprint.
- A unified configuration model via the `kc.sh`/`kc.bat` launcher, environment variables, and `conf/keycloak.conf`.
- A **build/start** lifecycle: `kc.sh build` optimizes the server for a fixed set of features; `kc.sh start` runs it.

The legacy WildFly distribution is end-of-life; all new deployments should use the Quarkus distribution. Installation is the subject of chapter 2.

### Administration Surfaces

You interact with Keycloak through three complementary interfaces:

1. **Admin Console**: the web UI at `/admin` for interactive configuration.
2. **Admin CLI (`kcadm.sh`)**: a scriptable command-line client wrapping the Admin REST API.
3. **Admin REST API**: the programmatic interface used by the console and CLI, suitable for automation (chapter 8).

```bash
# Authenticate the Admin CLI against a local server
bin/kcadm.sh config credentials \
  --server http://localhost:8080 \
  --realm master \
  --user admin

# List all realms to confirm connectivity
bin/kcadm.sh get realms --fields realm,enabled
```

### A Typical Authentication Flow

To tie the concepts together, here is the canonical browser login using OIDC Authorization Code flow:

1. A user opens a protected application (an OIDC **client**).
2. The application redirects the browser to Keycloak's **authorization endpoint** in the application's **realm**.
3. Keycloak runs the configured **authentication flow** (username/password, then optional MFA).
4. On success Keycloak redirects back with a one-time **authorization code**.
5. The application exchanges the code at the **token endpoint** for an **ID token**, **access token**, and **refresh token**.
6. The application uses the access token to call protected APIs.

### Key Takeaways

- Keycloak is a CNCF open-source IAM platform providing SSO, federation, and authorization.
- The data model is hierarchical: **realm > clients/users/roles/groups**, with realms providing strong isolation.
- Reserve the **master realm** for server administration; create dedicated realms for applications.
- Keycloak speaks **OIDC** (preferred) and **SAML 2.0**; OIDC issues access, ID, and refresh tokens as JWTs.
- Modern Keycloak (26.x in 2026) runs on the **Quarkus distribution** with a build/start lifecycle.
- Administer via the **Admin Console**, the **`kcadm.sh` CLI**, or the **Admin REST API**.
