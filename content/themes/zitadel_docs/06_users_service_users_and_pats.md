# Zitadel
## 6. Users, Service Users & PATs

Zitadel models two kinds of identities: **human users** who log in interactively, and **machine users** (also called **service accounts** or **service users**) used for machine-to-machine (M2M) access. This chapter covers creating both, the authentication options for service accounts including **Personal Access Tokens (PATs)**, and user lifecycle/metadata.

### 6.1 Human Users

A human user belongs to one organization and authenticates with credentials plus optional MFA. Create one via the v2 User API:

```bash
curl -X POST https://my-instance.zitadel.cloud/v2/users/human \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "organization": { "orgId": "287654321987654321" },
    "profile": { "givenName": "Ada", "familyName": "Lovelace" },
    "email": { "email": "ada@example.com", "isVerified": true },
    "password": { "password": "Sup3rSecret!2026", "changeRequired": false }
  }'
```

```json
{ "userId": "271000000000000123", "details": { "sequence": "2" } }
```

Common human-user operations: set/reset password, send verification emails, register **passkeys (WebAuthn)** or **TOTP/OTP**, deactivate/reactivate, and lock accounts after failed attempts (driven by the lockout policy).

### 6.2 Multi-Factor & Passwordless

Zitadel supports **TOTP**, **OTP via SMS/email**, and **WebAuthn/passkeys**. MFA requirements are enforced through the **login policy** (force MFA, force MFA for local users, allowed second factors). Passkeys enable passwordless login. Example: start TOTP enrollment for a user:

```bash
curl -X POST \
  "https://my-instance.zitadel.cloud/v2/users/271000000000000123/totp" \
  -H "Authorization: Bearer $TOKEN"
```

### 6.3 Service Accounts (Machine Users)

A **service account** is a user of type **machine**. The terms *service user*, *machine user*, and *technical account* all refer to the same thing. They have **no password and no interactive login**; they authenticate non-interactively for APIs and automation.

Create a machine user:

```bash
curl -X POST https://my-instance.zitadel.cloud/v2/users/machine \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-zitadel-orgid: 287654321987654321" \
  -H "Content-Type: application/json" \
  -d '{
    "userName": "ci-deployer",
    "name": "CI Deployer",
    "description": "Used by GitHub Actions",
    "accessTokenType": "ACCESS_TOKEN_TYPE_JWT"
  }'
```

### 6.4 Authentication Options for Service Accounts

Service accounts support **three** auth methods, each with different trade-offs:

| Method | How it works | Best for |
|--------|--------------|----------|
| **Private Key JWT** | Account signs a JWT with its private key, exchanges it for an access token | Most secure; production M2M |
| **Client Credentials** | `client_id` + `client_secret` exchanged for a token | Simple OAuth M2M |
| **Personal Access Token (PAT)** | A ready-to-use opaque token sent directly as a Bearer header | Quick scripts, CI, no exchange step |

#### Private Key JWT (recommended)

1. Generate a key for the service account (returns a JSON key file with private key + key ID).
2. Sign a JWT assertion and exchange it at the token endpoint:

```bash
curl -X POST https://my-instance.zitadel.cloud/oauth/v2/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer" \
  -d "scope=openid urn:zitadel:iam:org:project:id:zitadel:aud" \
  -d "assertion=SIGNED_JWT_ASSERTION"
```

This avoids any long-lived shared secret and is the preferred production approach.

#### Client Credentials

```bash
curl -X POST https://my-instance.zitadel.cloud/oauth/v2/token \
  -u "ci-deployer@portal:CLIENT_SECRET" \
  -d "grant_type=client_credentials" \
  -d "scope=openid urn:zitadel:iam:org:project:id:zitadel:aud"
```

### 6.5 Personal Access Tokens (PATs)

A **PAT** is a **ready-to-use opaque token** placed directly in an `Authorization: Bearer` header — no token exchange required. **Only machine users (service accounts) can have PATs.** PATs are an alternative to private-key JWT and client credentials.

Create a PAT (the token value is returned **once**):

```bash
curl -X POST \
  "https://my-instance.zitadel.cloud/v2/users/271000000000000999/pats" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "expirationDate": "2026-12-31T23:59:59Z" }'
```

```json
{
  "tokenId": "271000000000001000",
  "token": "I0hQQ...opaque...value",
  "creationDate": "2026-05-29T10:00:00Z"
}
```

Use it directly:

```bash
curl https://my-instance.zitadel.cloud/v2/users/me \
  -H "Authorization: Bearer I0hQQ...opaque...value"
```

> **Security:** PATs are **long-lived opaque tokens**. Because no information can be extracted from them, they enable straightforward access — but if leaked, an attacker can use all of the account's permissions until the PAT **expires or is deleted**. Always set an **expiration**, rotate regularly (e.g. every 30 days), and store PATs in a secrets manager.

### 6.6 User Metadata

Attach arbitrary key/value **metadata** to users for app-specific data; values can be surfaced in tokens via the metadata scope.

```bash
curl -X POST \
  "https://my-instance.zitadel.cloud/management/v1/users/271000000000000123/metadata/department" \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-zitadel-orgid: $ORG_ID" \
  -H "Content-Type: application/json" \
  -d '{ "value": "ZW5naW5lZXJpbmc=" }'   # base64("engineering")
```

### 6.7 Listing & Lifecycle

The v2 API uses a search endpoint with filters and pagination:

```bash
curl -X POST https://my-instance.zitadel.cloud/v2/users \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "query": { "offset": "0", "limit": 50, "asc": true },
    "queries": [ { "organizationIdQuery": { "organizationId": "287654321987654321" } } ]
  }'
```

Lifecycle actions include **deactivate**, **reactivate**, **lock**, **unlock**, and **delete** — all auditable through the event store.

### Key Takeaways

- Zitadel has **human users** (interactive login + MFA) and **service accounts / machine users** (M2M, no password).
- Service accounts authenticate via **Private Key JWT** (recommended), **Client Credentials**, or **PATs**.
- **Only machine users can have PATs** — opaque, ready-to-use Bearer tokens with no exchange step.
- **PATs are long-lived**: always set expirations, rotate (~30 days), and vault them; revoke by deleting the token.
- Use **WebAuthn/passkeys, TOTP, and OTP** for MFA; enforce requirements via the login policy.
- Use **user metadata** for app-specific data and the v2 **search** endpoint for filtered, paginated listing.
