# Keycloak
## 5. OIDC & OAuth2 Flows

**OpenID Connect (OIDC)** is the recommended protocol for securing applications with Keycloak. It is an identity layer on top of **OAuth 2.0**: OAuth grants delegated authorization, OIDC adds authenticated identity via the **ID token**. This chapter covers the endpoints, the standard flows, and concrete request/response examples.

### OIDC Endpoints

Every realm publishes a discovery document that lists its endpoints:

```bash
curl -s https://auth.example.com/realms/acme/.well-known/openid-configuration | jq .
```

The most important endpoints:

| Endpoint | Path (under `/realms/acme/protocol/openid-connect`) | Purpose |
|----------|------------------------------------------------------|---------|
| **Authorization** | `/auth` | Starts interactive login, returns a code |
| **Token** | `/token` | Exchanges code/credentials for tokens |
| **UserInfo** | `/userinfo` | Returns claims for an access token |
| **JWKS** | `/certs` | Public keys for verifying token signatures |
| **Introspection** | `/token/introspect` | Validates a token (confidential clients) |
| **Logout** | `/logout` | Ends the SSO session |

### Authorization Code Flow with PKCE

This is the standard flow for browser SPAs, mobile apps, and server-rendered web apps. **PKCE (Proof Key for Code Exchange)** binds the authorization code to the client that requested it and is recommended for all client types per OAuth 2.1 (mandatory for public clients).

**Step 1 — generate a PKCE verifier and challenge:**

```bash
CODE_VERIFIER=$(openssl rand -base64 60 | tr -d '\n=+/' | cut -c1-64)
CODE_CHALLENGE=$(printf '%s' "$CODE_VERIFIER" \
  | openssl dgst -binary -sha256 | openssl base64 \
  | tr '+/' '-_' | tr -d '=\n')
```

**Step 2 — redirect the browser to the authorization endpoint:**

```text
https://auth.example.com/realms/acme/protocol/openid-connect/auth
  ?client_id=spa-frontend
  &response_type=code
  &scope=openid profile email
  &redirect_uri=https://spa.example.com/callback
  &state=xyz123
  &code_challenge=<CODE_CHALLENGE>
  &code_challenge_method=S256
```

Keycloak authenticates the user and redirects back with `?code=...&state=xyz123`.

**Step 3 — exchange the code for tokens:**

```bash
curl -s -X POST \
  https://auth.example.com/realms/acme/protocol/openid-connect/token \
  -d grant_type=authorization_code \
  -d client_id=spa-frontend \
  -d code="$AUTH_CODE" \
  -d redirect_uri=https://spa.example.com/callback \
  -d code_verifier="$CODE_VERIFIER"
```

```json
{
  "access_token": "eyJhbGciOiJSUzI1NiIs...",
  "expires_in": 300,
  "refresh_token": "eyJhbGciOiJIUzI1NiIs...",
  "id_token": "eyJhbGciOiJSUzI1NiIs...",
  "token_type": "Bearer",
  "scope": "openid profile email"
}
```

Confidential clients add `-d client_secret=...` (or use mTLS / private_key_jwt) instead of relying solely on PKCE.

### Client Credentials Flow

Used for **machine-to-machine** access where no user is involved — a backend job or service calling another service. The client authenticates with its own credentials and receives an access token tied to its **service account**.

```bash
curl -s -X POST \
  https://auth.example.com/realms/acme/protocol/openid-connect/token \
  -d grant_type=client_credentials \
  -d client_id=web-backend \
  -d client_secret="$CLIENT_SECRET"
```

There is no refresh token and no user identity; the token's `sub` is the service account.

### Device Authorization Flow

For input-constrained devices (TVs, CLIs), Keycloak supports the **Device Authorization Grant**. The device shows a code and a URL; the user approves on a second device.

```bash
# 1. Device requests a code
curl -s -X POST \
  https://auth.example.com/realms/acme/protocol/openid-connect/auth/device \
  -d client_id=device-client
# -> { "device_code": "...", "user_code": "ABCD-EFGH",
#      "verification_uri": "https://auth.example.com/realms/acme/device", ... }

# 2. Device polls the token endpoint until the user approves
curl -s -X POST \
  https://auth.example.com/realms/acme/protocol/openid-connect/token \
  -d grant_type=urn:ietf:params:oauth:grant-type:device_code \
  -d client_id=device-client \
  -d device_code="$DEVICE_CODE"
```

### Resource Owner Password Credentials (Discouraged)

The **Direct Access Grant** (`grant_type=password`) trades a username/password directly for tokens. It defeats SSO, MFA, and consent and is discouraged; OAuth 2.1 removes it. Enable only for legacy migration.

### Choosing a Flow

| Application type | Recommended flow |
|------------------|------------------|
| Browser SPA | Authorization Code + PKCE (public client) |
| Mobile / native app | Authorization Code + PKCE (public client) |
| Server-rendered web app | Authorization Code + PKCE (confidential client) |
| Backend-to-backend service | Client Credentials |
| TV / CLI / limited input | Device Authorization |

### Using and Validating Tokens

Resource servers (APIs) verify the **access token** signature against the realm JWKS, or call the **introspection** endpoint for a server-side check (confidential clients only):

```bash
curl -s -X POST \
  https://auth.example.com/realms/acme/protocol/openid-connect/token/introspect \
  -u web-backend:$CLIENT_SECRET \
  -d token="$ACCESS_TOKEN"
# -> {"active": true, "sub": "...", "scope": "openid profile", "exp": ...}
```

Fetch user claims with the access token:

```bash
curl -s https://auth.example.com/realms/acme/protocol/openid-connect/userinfo \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### Refreshing and Logout

```bash
# Refresh
curl -s -X POST \
  https://auth.example.com/realms/acme/protocol/openid-connect/token \
  -d grant_type=refresh_token \
  -d client_id=spa-frontend \
  -d refresh_token="$REFRESH_TOKEN"

# Logout (revoke the session by refresh token)
curl -s -X POST \
  https://auth.example.com/realms/acme/protocol/openid-connect/logout \
  -d client_id=spa-frontend \
  -d refresh_token="$REFRESH_TOKEN"
```

### Key Takeaways

- **OIDC = OAuth 2.0 + identity**; the **ID token** carries authenticated user claims, the **access token** authorizes API calls.
- Discover endpoints via `/.well-known/openid-configuration`.
- Use **Authorization Code flow with PKCE** for all interactive apps (mandatory for public clients).
- Use **Client Credentials** for machine-to-machine and **Device Authorization** for constrained devices.
- Avoid the **Resource Owner Password** grant; it is legacy and removed in OAuth 2.1.
- Validate tokens via **JWKS signature verification** or the **introspection** endpoint; fetch claims from **UserInfo**.
