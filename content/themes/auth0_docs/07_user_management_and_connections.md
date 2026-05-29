# Auth0
## 7. User Management, Databases & Connections

Users in Auth0 come from **connections** — database, social, enterprise, or passwordless. This chapter covers how user identities are modeled, how to store and migrate database users, how to wire up social and enterprise federation, and how to manage profile data, metadata, and account linking.

### The user profile and `user_id`

Every authenticated user has a **normalized profile**. The canonical identifier is the **`user_id`** (the `sub` claim in tokens), which encodes the connection that produced it:

```
auth0|64f1c2ab...        ← database connection
google-oauth2|10934...   ← Google social
samlp|acme-okta|...      ← SAML enterprise
```

A profile aggregates one or more **identities** (each from a connection) plus standard claims (`email`, `name`, `picture`) and two metadata buckets.

### Metadata: `user_metadata` vs `app_metadata`

| Field | Who can change it | Use for |
|-------|-------------------|---------|
| **`user_metadata`** | The user (via your app) | Preferences: theme, language, display name |
| **`app_metadata`** | Your backend / Actions only | Authorization-relevant data: plan, tenant, internal flags |

`app_metadata` is never writable by end users — it is the safe place for data that affects access decisions. Both are returned by the Management API and can be projected into tokens via Actions (with namespaced claims).

### Connection types

#### Database connections

Users are stored in Auth0's secure database (passwords hashed with bcrypt). Configure under **Authentication → Database**. Options include:

- **Password policy** (length, complexity, dictionary checks).
- **Breached-password detection**.
- **Username support** in addition to email.
- A **custom database connection** to authenticate against *your* existing user store via Action-like scripts (login, get_user, create, verify, change_password, delete).

#### Social connections

OAuth/OIDC federation to consumer IdPs (Google, Apple, GitHub, Facebook, Microsoft, LinkedIn, and more) under **Authentication → Social**. For production, register your own developer keys with each provider rather than using Auth0's shared dev keys, which are rate-limited and meant only for testing.

#### Enterprise connections

For B2B / workforce scenarios: **SAML**, **OIDC**, **Azure AD / Entra ID**, **Google Workspace**, **ADFS**, **Ping**, and **LDAP/AD** (via the AD/LDAP Connector). Often combined with **Organizations** and **Home Realm Discovery** so each customer logs in through their own IdP.

#### Passwordless connections

**Email magic links** or **SMS / email one-time codes** — no password to store or breach. Increasingly replaced or complemented by **passkeys** (WebAuthn) for phishing-resistant, passwordless login.

### Organizations (B2B)

**Organizations** model your business customers within a single tenant. Each organization has its own members, enabled connections, branding, and roles. A user can belong to multiple organizations. Login is organization-aware via the `organization` parameter:

```
/authorize?...&organization=org_abc123
```

This powers multi-tenant SaaS where each customer company gets isolated membership and SSO.

### Creating and managing users

Most user operations go through the **Management API** (chapter 9). Create a user in a database connection:

```bash
curl --request POST \
  --url 'https://acme-dev.us.auth0.com/api/v2/users' \
  --header 'authorization: Bearer MGMT_API_TOKEN' \
  --header 'content-type: application/json' \
  --data '{
    "connection": "Username-Password-Authentication",
    "email": "ada@acme.com",
    "password": "S3cure-Passw0rd!",
    "email_verified": false,
    "app_metadata": { "plan": "pro", "tenant": "acme" }
  }'
```

Update metadata:

```bash
curl --request PATCH \
  --url 'https://acme-dev.us.auth0.com/api/v2/users/auth0%7C64f1c2ab' \
  --header 'authorization: Bearer MGMT_API_TOKEN' \
  --header 'content-type: application/json' \
  --data '{ "user_metadata": { "theme": "dark" } }'
```

Note the URL-encoded `user_id` (`auth0|...` → `auth0%7C...`).

Search users with **Lucene query syntax**:

```bash
curl --get 'https://acme-dev.us.auth0.com/api/v2/users' \
  --header 'authorization: Bearer MGMT_API_TOKEN' \
  --data-urlencode 'q=email:"ada@acme.com" AND app_metadata.plan:"pro"' \
  --data 'search_engine=v3'
```

### Account linking

A user who signs in with both email/password and Google would otherwise have two separate profiles. **Account linking** merges them into one profile with multiple identities under a single `user_id`. It is commonly automated by matching verified email in a post-login Action, or done explicitly via the Management API:

```bash
curl --request POST \
  --url 'https://acme-dev.us.auth0.com/api/v2/users/PRIMARY_USER_ID/identities' \
  --header 'authorization: Bearer MGMT_API_TOKEN' \
  --header 'content-type: application/json' \
  --data '{ "provider": "google-oauth2", "user_id": "SECONDARY_USER_ID" }'
```

Only ever auto-link on **verified** emails to avoid account-takeover.

### Importing and migrating users

Two main strategies:

1. **Bulk import**: use the **User Import/Export** extension or the Management API's bulk import job with a JSON file. Best when you can export password hashes (Auth0 supports importing bcrypt and other supported hashes), so users keep their passwords.
2. **Lazy migration (trickle)**: configure a **custom database connection** with an `import mode` login script that authenticates against your legacy system and silently imports each user into Auth0 on their first login. Users migrate gradually with zero password reset.

### Email verification and password reset

- Trigger a verification email via the Management API (`/api/v2/jobs/verification-email`) or automatically on signup.
- Initiate password reset through the Authentication API (`/dbconnections/change_password`) — Auth0 emails a secure reset link; you never handle the new password directly.

### Blocking, deleting, and sessions

- **Block** a user (`blocked: true`) to prevent login without deleting data.
- **Delete** removes the profile permanently.
- Revoke all of a user's sessions and refresh tokens via the Management API when offboarding or on suspected compromise.

### Key Takeaways

- The user **`user_id`** (the `sub` claim) encodes its connection and is the stable identifier across your system.
- Use **`app_metadata`** for authorization-relevant data (backend-only) and **`user_metadata`** for user-editable preferences.
- Connections come in four flavors: **database, social, enterprise, passwordless** — enabled per application.
- **Organizations** model B2B customers (members, connections, roles) within one tenant.
- **Account linking** merges multiple identities into one profile — only auto-link on **verified email**.
- Migrate users by **bulk import** (with password hashes) or **lazy trickle** via a custom database connection.
- Manage users primarily through the **Management API**; use Lucene search and remember to URL-encode `user_id`.
