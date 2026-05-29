# Auth0
## 6. Access Tokens, ID Tokens & Validation

Tokens are the currency of an Auth0 integration. Using the wrong token for the wrong purpose — or skipping validation — is the most common security mistake. This chapter explains the token types, their structure, how to **validate** them correctly, and how **refresh tokens** keep sessions alive securely.

### The three token types

| Token | Audience | Purpose | Consumed by |
|-------|----------|---------|-------------|
| **ID token** | Your application (`client_id`) | Proves *who* the user is; carries identity claims | Your app (client) |
| **Access token** | Your API (`audience`) | Authorizes calls to a protected API | Your API (resource server) |
| **Refresh token** | — (opaque string) | Obtains new access/ID tokens without re-login | Token endpoint only |

Two rules prevent most mistakes:

1. **Never** send the **ID token** to your API for authorization. It is meant for the client; its audience is your client ID, not your API.
2. **Never** read the **access token** claims in your client to make UI decisions about the user's identity — use the ID token / `getUser()` for that. The access token is for the API.

### JWT structure

ID tokens, and access tokens issued for a custom API audience, are **JWTs**: three base64url segments separated by dots — `header.payload.signature`.

```json
// Header
{ "alg": "RS256", "typ": "JWT", "kid": "abc123..." }
```

```json
// Access token payload (example)
{
  "iss": "https://acme-dev.us.auth0.com/",
  "sub": "auth0|64f1c2...",
  "aud": ["https://api.acme.com"],
  "iat": 1716960000,
  "exp": 1716963600,
  "scope": "openid profile read:orders",
  "permissions": ["read:orders", "write:orders"],
  "azp": "YOUR_CLIENT_ID"
}
```

```json
// ID token payload (example)
{
  "iss": "https://acme-dev.us.auth0.com/",
  "sub": "auth0|64f1c2...",
  "aud": "YOUR_CLIENT_ID",
  "exp": 1716963600,
  "iat": 1716960000,
  "email": "ada@acme.com",
  "name": "Ada Lovelace",
  "email_verified": true
}
```

> If you request login **without** an API `audience`, Auth0 returns an **opaque** access token (a random string, not a JWT) usable only against `/userinfo`. To get a verifiable JWT access token, always pass your API audience.

### Signing algorithm: use RS256

Auth0 recommends **RS256** (asymmetric). Auth0 signs with a **private key**; anyone can verify with the matching **public key**, published at:

```
https://acme-dev.us.auth0.com/.well-known/jwks.json
```

This means your API never holds a secret — it only needs the public JWKS. Avoid **HS256** (symmetric) for APIs, because every party that verifies must also hold the shared secret that can *mint* tokens.

### Validating an access token (the must-dos)

Your API must validate every incoming token before trusting it. Use battle-tested middleware/libraries — do not parse JWTs by hand. Always check:

1. **Signature** against the tenant's JWKS (match the `kid`).
2. **`exp`** — not expired.
3. **`iss`** — equals `https://acme-dev.us.auth0.com/` (note the trailing slash).
4. **`aud`** — includes your API identifier `https://api.acme.com`.
5. **`alg`** — is `RS256`; reject `none` and unexpected algorithms.
6. **Scopes / permissions** for the specific operation.

Node / Express example using the official `express-oauth2-jwt-bearer`:

```js
const express = require('express');
const { auth, requiredScopes } = require('express-oauth2-jwt-bearer');

const app = express();

// Validates signature (via JWKS), iss, aud, exp, alg automatically
const checkJwt = auth({
  audience: 'https://api.acme.com',
  issuerBaseURL: 'https://acme-dev.us.auth0.com/',
  tokenSigningAlg: 'RS256'
});

app.get('/orders', checkJwt, requiredScopes('read:orders'), (req, res) => {
  res.json({ sub: req.auth.payload.sub, orders: [] });
});

app.use((err, req, res, next) => {
  res.status(err.status || 401).json({ error: err.message });
});

app.listen(4000);
```

Spring Boot, ASP.NET, Python (PyJWT / Authlib), and Go all have equivalent JWKS-aware validators.

### Validating an ID token

The client SDK validates the ID token for you (signature, `iss`, `aud == client_id`, `exp`, and the `nonce` to prevent replay). If you ever validate manually, check the same claims and the **`nonce`** you sent in the authorization request.

### Token lifetimes

| Token | Typical default | Guidance |
|-------|-----------------|----------|
| Access token | 5–60 min (per-API setting; default 24h, lower it) | Short — limits damage if leaked |
| ID token | Short-lived | For initial authentication only |
| Refresh token | Days–weeks; effectively unbounded for active users with rotation | Long but revocable |

Keep access tokens **short** so a stolen token expires quickly, and rely on refresh tokens (with rotation) to maintain sessions.

### Refresh tokens and rotation

Request a refresh token with the `offline_access` scope. **Refresh Token Rotation** issues a brand-new refresh token on every use and immediately invalidates the previous one. If a stolen token is replayed after the legitimate client already rotated, Auth0 detects the reuse (**automatic reuse detection**) and revokes the entire token family — containing the breach.

Enable rotation per application (Dashboard → application → **Refresh Token Rotation**). It is strongly recommended for **public clients** (SPA, native).

```bash
curl --request POST \
  --url 'https://acme-dev.us.auth0.com/oauth/token' \
  --header 'content-type: application/x-www-form-urlencoded' \
  --data grant_type=refresh_token \
  --data 'client_id=YOUR_CLIENT_ID' \
  --data 'refresh_token=v1.OLD_TOKEN'
# Response includes a NEW refresh_token; the old one is now invalid.
```

### Where to store tokens

- **SPA**: keep access/ID tokens **in memory**; if you must persist a refresh token, rely on rotation. Avoid `localStorage` (XSS-readable).
- **Server web apps**: store tokens server-side in a session keyed by an **httpOnly, Secure, SameSite** cookie — JavaScript cannot read it, defeating the common XSS theft vector.
- **Native**: OS secure storage (Keychain / Keystore).

### Custom claims

Add custom data to tokens via a post-login Action, using a **namespaced** claim name (a URL you control) to avoid collisions with standard OIDC claims:

```js
exports.onExecutePostLogin = async (event, api) => {
  const ns = 'https://acme.com/';
  api.idToken.setCustomClaim(`${ns}roles`, event.authorization?.roles || []);
  api.accessToken.setCustomClaim(`${ns}tenant`, event.user.app_metadata?.tenant);
};
```

### Key Takeaways

- **ID token = identity (for your app); access token = authorization (for your API); refresh token = renewal.** Don't mix them up.
- Pass an API **`audience`** at login to receive a **JWT** access token (otherwise it's opaque).
- Use **RS256**; verify tokens against the tenant **JWKS** — never hard-code secrets in your API.
- Validate **signature, `exp`, `iss`, `aud`, `alg`**, and scopes on every request; use vetted middleware, not hand-rolled parsing.
- Keep access tokens **short-lived**; use **refresh token rotation** with reuse detection for public clients.
- Store tokens in **memory** (SPA), **httpOnly cookies / server session** (web), or **secure OS storage** (native).
- Add custom data with **namespaced** custom claims via Actions.
