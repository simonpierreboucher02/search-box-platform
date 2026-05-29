# Authentik
## 5. OAuth2 / OIDC Provider

The **OAuth 2.0 / OpenID Connect (OIDC)** provider is authentik's most-used integration. It turns authentik into an **OpenID Provider (OP)** that modern web apps, mobile apps, APIs, and SPAs can delegate login to. This chapter covers grant types, endpoints, client configuration, scopes, signing, and a complete worked example.

### OAuth2 vs. OIDC

- **OAuth 2.0** is an *authorization* framework: it issues **access tokens** that let a client call APIs on a user's behalf.
- **OpenID Connect** is an *authentication* layer on top of OAuth2: it adds the **ID token** (a signed JWT proving who the user is) and standard `userinfo`/discovery endpoints.

authentik implements both: when a client requests the `openid` scope, it gets full OIDC behavior.

### Supported Grant Types

authentik supports all standard OAuth 2.0 flows:

| Grant | When to use |
|-------|-------------|
| **Authorization Code** | Server-backed web apps (most common; use with PKCE) |
| **Authorization Code + PKCE** | SPAs and mobile/native apps |
| **Implicit** | Legacy browser apps (discouraged) |
| **Hybrid** | OIDC scenarios needing both code and tokens |
| **Client Credentials** | Machine-to-machine (no user) |
| **Device Code** | Input-constrained devices (TVs, CLIs) |
| **Refresh Token** | Long-lived sessions via `offline_access` |

### Provider Endpoints

All endpoints live under `/application/o/`. The discovery document is the easiest way for clients to auto-configure.

| Purpose | Path |
|---------|------|
| OpenID configuration (discovery) | `/application/o/<slug>/.well-known/openid-configuration` |
| Authorization | `/application/o/authorize/` |
| Token | `/application/o/token/` |
| UserInfo | `/application/o/userinfo/` |
| JWKS (public keys) | `/application/o/<slug>/jwks/` |
| Token introspection | `/application/o/introspect/` |
| Token revocation | `/application/o/revoke/` |
| Device authorization | `/application/o/device/` |
| End session (logout) | `/application/o/<slug>/end-session/` |

Replace `<slug>` with your application's slug.

### Client Types

| Type | Auth method | Example |
|------|-------------|---------|
| **Confidential** | Authenticates with `client_secret` | Server-side web apps |
| **Public** | No secret; relies on PKCE | SPAs, mobile, native |

### Creating an OAuth2 Provider

In the admin UI: **Applications → Providers → Create → OAuth2/OpenID Provider**. Key settings:

| Setting | Description |
|---------|-------------|
| **Authorization flow** | Flow run to grant access (implicit- or explicit-consent) |
| **Client type** | Confidential or Public |
| **Client ID / Client Secret** | Generated credentials |
| **Redirect URIs/Origins** | Allowed callback URLs (now supports strict matching & regex) |
| **Signing Key** | Certificate used to sign ID tokens (asymmetric, RS256) |
| **Scopes** | Scope mappings exposed to this client |
| **Subject mode** | What the `sub` claim contains (user ID, username, email, UPN) |
| **Token validity** | Access/refresh/ID token lifetimes |

> **Redirect URIs** are security-critical. Prefer exact URLs; use regex only when necessary and anchor it carefully.

### Standard Scopes

authentik ships scope **property mappings** for the common OIDC scopes:

| Scope | Claims provided |
|-------|-----------------|
| `openid` | Required for OIDC; enables ID token |
| `profile` | `name`, `preferred_username`, `nickname`, `groups` |
| `email` | `email`, `email_verified` |
| `offline_access` | Requests a **refresh token** |
| `entitlements` | Application entitlements claim |
| `goauthentik.io/api` | Lets the token call the authentik API as the user |

By default applications only receive an **access token**. To get a **refresh token**, the client must request `offline_access` and the provider must permit it.

### Custom Claims via Scope Mappings

A **Scope Mapping** is a type of property mapping whose return value is merged into the access and ID tokens. Create one under **Customization → Property Mappings → Create → Scope Mapping**.

```python
# Scope name: "department" — adds a custom claim
return {
    "department": request.user.attributes.get("department", "unknown"),
    "is_admin": ak_is_group_member(request.user, name="admins"),
}
```

Attach the mapping to the provider's **Scopes** list; the client requests it by its **scope name**.

### Worked Example: Authorization Code Flow

#### 1. Browser is redirected to authorize

```
GET /application/o/authorize/?response_type=code
  &client_id=YOUR_CLIENT_ID
  &redirect_uri=https://app.example.com/callback
  &scope=openid%20profile%20email%20offline_access
  &state=xyz
  &code_challenge=BASE64URL_SHA256
  &code_challenge_method=S256
```

#### 2. Exchange the code for tokens

```bash
curl -X POST https://auth.example.com/application/o/token/ \
  -d grant_type=authorization_code \
  -d code=RECEIVED_CODE \
  -d redirect_uri=https://app.example.com/callback \
  -d client_id=YOUR_CLIENT_ID \
  -d client_secret=YOUR_CLIENT_SECRET \
  -d code_verifier=ORIGINAL_PKCE_VERIFIER
```

Response:

```json
{
  "access_token": "eyJhbGciOiJSUzI1Ni␣...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "id_token": "eyJhbGciOiJSUzI1Ni␣...",
  "refresh_token": "eyJhbGciOi␣...",
  "scope": "openid profile email offline_access"
}
```

#### 3. Fetch the user profile

```bash
curl https://auth.example.com/application/o/userinfo/ \
  -H "Authorization: Bearer ACCESS_TOKEN"
```

```json
{
  "sub": "f7c1e4d2-...",
  "preferred_username": "jdoe",
  "email": "jdoe@example.com",
  "email_verified": true,
  "name": "Jane Doe",
  "groups": ["admins", "grafana-users"]
}
```

#### 4. Refresh the access token

```bash
curl -X POST https://auth.example.com/application/o/token/ \
  -d grant_type=refresh_token \
  -d refresh_token=YOUR_REFRESH_TOKEN \
  -d client_id=YOUR_CLIENT_ID \
  -d client_secret=YOUR_CLIENT_SECRET
```

### Token Signing and Encryption

- **Signing**: By default ID tokens are signed asymmetrically (RS256) with the provider's **Signing Key**; clients verify via the **JWKS** endpoint. If no key is set, authentik falls back to symmetric signing with the `client_secret`.
- **Encryption**: Optionally encrypt the JWT using `RSA-OAEP-256` (key management) with `A256CBC-HS512` (content encryption) for clients that require encrypted tokens.

### Machine-to-Machine (Client Credentials)

For service-to-service calls with no user, use a **service account** and the client credentials grant:

```bash
curl -X POST https://auth.example.com/application/o/token/ \
  -d grant_type=client_credentials \
  -d client_id=YOUR_CLIENT_ID \
  -d client_secret=YOUR_CLIENT_SECRET \
  -d scope=openid
```

authentik also supports **JWT-based client authentication** (federated trust), where an external JWT is exchanged for an authentik token.

### Key Takeaways

- The OAuth2/OIDC provider makes authentik a full **OpenID Provider**, supporting **authorization code (+PKCE), client credentials, device code, hybrid, and refresh** grants.
- Clients auto-configure from `/application/o/<slug>/.well-known/openid-configuration`.
- Choose **Confidential** (secret) or **Public** (PKCE) client types, and lock down **redirect URIs**.
- Request `offline_access` to obtain **refresh tokens**; add **Scope Mappings** for custom claims.
- ID tokens are **RS256-signed**, verifiable via the **JWKS** endpoint, with optional **JWT encryption**.
