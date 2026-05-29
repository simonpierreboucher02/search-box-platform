# FusionAuth
## 4. OAuth2/OIDC Flows and Hosted Login

FusionAuth is a standards-compliant **OAuth 2.0 Authorization Server** and **OpenID Connect
Provider**. The recommended way to authenticate users is to redirect them to FusionAuth's
**hosted login pages**, complete an OAuth flow, and receive tokens. This chapter covers the
endpoints, the grant types, the Authorization Code + PKCE flow step by step, and how hosted
login works.

### OAuth 2.0 vs OpenID Connect

- **OAuth 2.0** is an **authorization** framework: it issues **access tokens** for calling
  APIs.
- **OpenID Connect (OIDC)** layers **authentication** on top, adding an **ID token** (a JWT
  describing who logged in) and a standard `/oauth2/userinfo` endpoint.

FusionAuth gives you both at once: a single Authorization Code flow can return an ID token and
an access token.

### Core Endpoints

All OAuth endpoints are tenant- and application-aware. The base differs per deployment; below
assumes `http://localhost:9011`.

| Endpoint | Purpose |
|----------|---------|
| `/oauth2/authorize` | Start interactive login (renders the hosted login page). |
| `/oauth2/token` | Exchange a code (or refresh token, or client credentials) for tokens. |
| `/oauth2/userinfo` | OIDC UserInfo — claims about the authenticated user. |
| `/oauth2/logout` | End the FusionAuth session and redirect to the app. |
| `/oauth2/introspect` | RFC 7662 token introspection (validate/inspect a token). |
| `/.well-known/openid-configuration/{tenantId}` | OIDC Discovery document. |
| `/.well-known/jwks.json` | Public signing keys (JWKS) for verifying JWTs. |

The 2026 Discovery document advertises **PKCE** support so clients can configure themselves
automatically.

### Choosing a Grant Type

| Grant | Use it for |
|-------|------------|
| **Authorization Code (+ PKCE)** | Almost everything: web apps, SPAs, mobile, native. The default recommendation. |
| **Refresh Token** | Obtaining new access tokens without re-prompting the user. |
| **Client Credentials** | Machine-to-machine (no user), service-to-service API access. |
| **Device Authorization** | Input-constrained devices (TVs, CLIs). |

The **Implicit** and **Resource Owner Password** grants are discouraged for new development.

### Authorization Code Grant with PKCE — Step by Step

This is the canonical, most secure browser-based flow.

**1. Generate a PKCE verifier and challenge (client side):**

```bash
# code_verifier: 43-128 char random string
code_verifier=$(openssl rand -base64 60 | tr -d '\n=+/' | cut -c1-64)

# code_challenge = BASE64URL(SHA256(verifier))
code_challenge=$(printf '%s' "$code_verifier" \
  | openssl dgst -binary -sha256 \
  | openssl base64 | tr '+/' '-_' | tr -d '=')
```

**2. Redirect the user to `/oauth2/authorize`:**

```
http://localhost:9011/oauth2/authorize?
  client_id=APP_ID
  &response_type=code
  &redirect_uri=https://app.acme.com/oauth-callback
  &scope=openid%20profile%20email%20offline_access
  &state=RANDOM_ANTI_CSRF
  &code_challenge=CODE_CHALLENGE
  &code_challenge_method=S256
```

FusionAuth renders the **hosted login page**, the user authenticates (and does MFA if
required), then is redirected back:

```
https://app.acme.com/oauth-callback?code=AUTH_CODE&state=RANDOM_ANTI_CSRF
```

Always verify `state` matches what you sent.

**3. Exchange the code for tokens at `/oauth2/token`:**

```bash
curl -X POST http://localhost:9011/oauth2/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=authorization_code" \
  -d "client_id=APP_ID" \
  -d "client_secret=APP_SECRET" \
  -d "code=AUTH_CODE" \
  -d "redirect_uri=https://app.acme.com/oauth-callback" \
  -d "code_verifier=${code_verifier}"
```

**Response:**

```json
{
  "access_token": "eyJhbGciOiJSUzI1Ni<...>",
  "id_token": "eyJhbGciOiJSUzI1Ni<...>",
  "refresh_token": "Q1J...opaque...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "userId": "00000000-0000-0000-0000-000000000001"
}
```

### Refreshing Tokens

```bash
curl -X POST http://localhost:9011/oauth2/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=refresh_token" \
  -d "client_id=APP_ID" \
  -d "client_secret=APP_SECRET" \
  -d "refresh_token=Q1J...opaque..."
```

### Client Credentials (Machine-to-Machine)

```bash
curl -X POST http://localhost:9011/oauth2/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials" \
  -d "client_id=APP_ID" \
  -d "client_secret=APP_SECRET" \
  -d "scope=target-entity:ENTITY_ID:read,write"
```

This flow uses **Entities** and produces an access token with no user.

### Hosted Login Pages

**Hosted login pages** are every screen the user sees while FusionAuth runs the login
experience: the login form, registration, MFA challenge, password reset, email verification,
device flow, and passwordless. Benefits:

- Credentials never touch your application code.
- Security features (rate limiting, breach detection, MFA, CAPTCHA) are applied centrally.
- Pages are **themed** and customizable (see chapter 7).

The main login page is rendered when the browser hits `/oauth2/authorize`; it is a FreeMarker
template you can override.

#### Iframe protection

By default FusionAuth sends `X-Frame-Options: DENY` on login pages to prevent clickjacking. If
you legitimately need to embed login in an iframe, add the requesting origin to the
application's **authorized origins** configuration; FusionAuth then omits the header for that
origin.

### Logout

Send the user to `/oauth2/logout` to clear the FusionAuth SSO session:

```
http://localhost:9011/oauth2/logout?client_id=APP_ID&post_logout_redirect_uri=https://app.acme.com/
```

Also clear your application's own session/cookies. For OIDC, `id_token_hint` can be passed to
streamline single logout.

### DPoP (Modern Token Binding)

Recent versions support **DPoP (Demonstrating Proof-of-Possession)**, which binds access and
refresh tokens to a client-held key pair, mitigating token theft and replay. Enable it where
your clients can present a proof JWT per request.

### Key Takeaways

- Use the **Authorization Code grant with PKCE** for web, SPA, mobile, and native apps;
  reserve client credentials for machine-to-machine.
- The flow is: `authorize` → user logs in on hosted pages → callback with `code` → exchange at
  `/token` → receive `access_token`, `id_token`, `refresh_token`.
- Always validate `state` and use `S256` PKCE; require PKCE on public clients.
- **Hosted login pages** keep credentials out of your app and apply security centrally; they
  are themeable FreeMarker templates.
- Use Discovery (`/.well-known/openid-configuration/{tenantId}`) and JWKS for self-configuring
  clients and JWT verification.
- Consider **DPoP** to bind tokens to client keys against theft/replay.
