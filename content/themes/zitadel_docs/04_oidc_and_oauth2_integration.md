# Zitadel
## 4. OIDC & OAuth2 Integration

Zitadel is a **certified OpenID Connect provider** and supports the full set of **OAuth 2.0** flows. This chapter shows how to authenticate users and protect APIs using standard protocols, with concrete request/response examples.

### 4.1 Discovery & Endpoints

Every Zitadel instance publishes an OIDC discovery document. Use it to configure any compliant client library:

```bash
curl https://my-instance.zitadel.cloud/.well-known/openid-configuration
```

| Endpoint | Path |
|----------|------|
| Issuer | `https://my-instance.zitadel.cloud` |
| Authorization | `/oauth/v2/authorize` |
| Token | `/oauth/v2/token` |
| UserInfo | `/oidc/v1/userinfo` |
| JWKS (keys) | `/oauth/v2/keys` |
| Introspection | `/oauth/v2/introspect` |
| Revocation | `/oauth/v2/revoke` |
| End Session | `/oidc/v1/end_session` |
| Device Auth | `/oauth/v2/device_authorization` |

### 4.2 Authorization Code Flow with PKCE (Recommended)

This is the recommended flow for **web, SPA, and native** apps. PKCE protects the code exchange even for public clients.

**Step 1 — redirect the user to the authorization endpoint:**

```
https://my-instance.zitadel.cloud/oauth/v2/authorize
  ?client_id=299999999999999999@portal
  &redirect_uri=https://app.example.com/auth/callback
  &response_type=code
  &scope=openid%20profile%20email%20offline_access
  &code_challenge=BASE64URL_SHA256_OF_VERIFIER
  &code_challenge_method=S256
  &state=xyz123
```

**Step 2 — exchange the returned `code` for tokens:**

```bash
curl -X POST https://my-instance.zitadel.cloud/oauth/v2/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=authorization_code" \
  -d "code=THE_RETURNED_CODE" \
  -d "redirect_uri=https://app.example.com/auth/callback" \
  -d "client_id=299999999999999999@portal" \
  -d "code_verifier=ORIGINAL_RANDOM_VERIFIER"
```

```json
{
  "access_token": "eyJhbGciOi...",
  "token_type": "Bearer",
  "expires_in": 43199,
  "id_token": "eyJhbGciOi...",
  "refresh_token": "RefreshTokenValue",
  "scope": "openid profile email offline_access"
}
```

Confidential web apps add their secret via HTTP Basic auth (`-u "client_id:client_secret"`) instead of relying on PKCE alone.

### 4.3 Scopes & Custom Claims

Standard scopes (`openid`, `profile`, `email`, `address`, `phone`, `offline_access`) work as usual. Zitadel adds **reserved scopes** to control token contents:

| Scope | Effect |
|-------|--------|
| `urn:zitadel:iam:org:project:roles` | Include the user's project roles in the token |
| `urn:zitadel:iam:org:projects:roles` | Include roles for all granted projects |
| `urn:zitadel:iam:org:id:{orgID}` | Force authentication within a specific org |
| `urn:zitadel:iam:org:domain:primary:{domain}` | Restrict login to a domain |
| `urn:zitadel:iam:user:metadata` | Include user metadata claims |

A decoded token with roles looks like:

```json
{
  "sub": "271000000000000001",
  "urn:zitadel:iam:org:project:roles": {
    "admin": { "287654321987654321": "acme.example.com" }
  },
  "urn:zitadel:iam:user:resourceowner:id": "287654321987654321"
}
```

### 4.4 Validating Tokens in Your API

Two validation strategies for an **API** application:

**1) JWT (offline) — validate signature against JWKS:**

```bash
# Fetch signing keys once, cache them, verify token signature + claims locally
curl https://my-instance.zitadel.cloud/oauth/v2/keys
```

Verify `iss`, `aud`, `exp`, and signature with any JWT library — no round trip per request.

**2) Token Introspection (online) — ask Zitadel if a token is active:**

```bash
curl -X POST https://my-instance.zitadel.cloud/oauth/v2/introspect \
  -u "API_CLIENT_ID:API_CLIENT_SECRET" \
  -d "token=eyJhbGciOi..."
```

```json
{
  "active": true,
  "sub": "271000000000000001",
  "client_id": "299999999999999999@portal",
  "exp": 1735689600,
  "urn:zitadel:iam:org:project:roles": { "admin": { "287654...": "acme.example.com" } }
}
```

Introspection reflects revocation immediately; JWT validation is faster but tokens stay valid until expiry. Choose based on your latency vs. revocation needs.

### 4.5 Refresh Tokens

Request `offline_access` to receive a **refresh_token**, then exchange it for fresh access tokens:

```bash
curl -X POST https://my-instance.zitadel.cloud/oauth/v2/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=refresh_token" \
  -d "refresh_token=RefreshTokenValue" \
  -d "client_id=299999999999999999@portal" \
  -d "scope=openid profile offline_access"
```

### 4.6 Device Authorization Grant

For input-constrained devices (smart TVs, CLIs, IoT), use the **device flow**. Zitadel supports this in v4.

```bash
# 1) Device requests codes
curl -X POST https://my-instance.zitadel.cloud/oauth/v2/device_authorization \
  -d "client_id=299999999999999999@portal" -d "scope=openid profile"
```

```json
{
  "device_code": "DEV-CODE",
  "user_code": "WDJB-MJHT",
  "verification_uri": "https://my-instance.zitadel.cloud/device",
  "verification_uri_complete": "https://my-instance.zitadel.cloud/device?user_code=WDJB-MJHT",
  "expires_in": 300,
  "interval": 5
}
```

```bash
# 2) Device polls the token endpoint until the user approves
curl -X POST https://my-instance.zitadel.cloud/oauth/v2/token \
  -d "grant_type=urn:ietf:params:oauth:grant-type:device_code" \
  -d "device_code=DEV-CODE" \
  -d "client_id=299999999999999999@portal"
```

### 4.7 Logout

End the user's session via the OIDC end-session endpoint:

```
https://my-instance.zitadel.cloud/oidc/v1/end_session
  ?id_token_hint=THE_ID_TOKEN
  &post_logout_redirect_uri=https://app.example.com/
  &client_id=299999999999999999@portal
```

### 4.8 Using Standard Libraries

Because Zitadel is certified, point any compliant library at the issuer and it works — e.g. `oidc-client-ts` (browser), `openid-client` (Node), Spring Security, ASP.NET, or Zitadel's own SDKs. Always prefer a maintained, certified library over hand-rolling token handling.

### Key Takeaways

- Zitadel is a **certified OIDC provider**; configure clients from `/.well-known/openid-configuration`.
- Use **Authorization Code + PKCE** for web, SPA, and native apps; add a secret/JWT for confidential web apps.
- Reserved scopes like `urn:zitadel:iam:org:project:roles` inject **roles and metadata** into tokens.
- Validate API tokens via **JWT/JWKS** (fast, offline) or **introspection** (immediate revocation).
- Request **`offline_access`** for refresh tokens; use the **device grant** for input-limited devices.
- Prefer **certified OIDC/OAuth libraries** and the official SDKs over custom token code.
