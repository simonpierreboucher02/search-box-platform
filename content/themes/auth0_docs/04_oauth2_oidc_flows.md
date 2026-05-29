# Auth0
## 4. OAuth 2.0 / OIDC Flows

Auth0 implements the **OAuth 2.0** authorization framework and the **OpenID Connect (OIDC)** identity layer built on top of it. Understanding the flows (grant types) lets you pick the right one for each application and reason about security. This chapter covers the two flows you will use most — **Authorization Code with PKCE** and **Client Credentials** — plus the supporting endpoints.

### OAuth 2.0 vs OpenID Connect

These are complementary:

- **OAuth 2.0** is about **authorization** — granting an application limited access to a resource (an API) on a user's behalf. Its product is an **access token**. OAuth alone tells you *what an app can do*, not *who the user is*.
- **OIDC** is a thin identity layer on OAuth that adds the **ID token** — a signed JWT containing the user's identity claims (`sub`, `email`, `name`). Request it by including the `openid` scope.

A single login can produce both: an **ID token** (authenticate the user in your app) and an **access token** (authorize calls to your API).

### Choosing a flow

| Application | Flow (grant type) | Why |
|-------------|-------------------|-----|
| SPA (browser) | **Authorization Code + PKCE** | Public client, no secret; PKCE prevents code interception |
| Native / mobile / CLI | **Authorization Code + PKCE** | Public client on an untrusted device |
| Regular Web App (server) | **Authorization Code** | Confidential client; secret kept server-side |
| Backend service / daemon | **Client Credentials** | No user; app acts as itself |
| Browserless / input-constrained device | **Device Authorization** | TV / IoT user enters a code on a phone |

> Legacy flows like **Implicit** and **Resource Owner Password (ROPC)** still exist but are discouraged. Implicit is superseded by Authorization Code + PKCE; ROPC bypasses Universal Login and SSO and should be avoided.

### Authorization Code flow with PKCE

This is the default flow for almost all user-facing applications. **PKCE** (Proof Key for Code Exchange, RFC 7636) extends Authorization Code to work securely with **public clients** that cannot hold a secret. It prevents **authorization code interception** attacks, and the upcoming **OAuth 2.1** spec makes PKCE mandatory for all clients.

How PKCE works:

1. The client generates a random **`code_verifier`**.
2. It hashes the verifier with SHA-256 to produce a **`code_challenge`** and sends the challenge with the `/authorize` request.
3. When exchanging the code at `/oauth/token`, the client sends the original **`code_verifier`**. Auth0 hashes it and compares — proving the same client that started the flow is finishing it.

**Step 1 — authorization request** (browser redirect):

```
GET https://acme-dev.us.auth0.com/authorize?
  response_type=code
  &client_id=YOUR_CLIENT_ID
  &redirect_uri=https://app.acme.com/callback
  &scope=openid%20profile%20email%20offline_access
  &audience=https://api.acme.com
  &state=xyzABC123
  &code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM
  &code_challenge_method=S256
```

- `state` is an opaque, random value you generate and verify on return (CSRF protection).
- `offline_access` requests a **refresh token**.

**Step 2 — Auth0 redirects back** with a code:

```
https://app.acme.com/callback?code=AUTHZ_CODE&state=xyzABC123
```

Verify `state` matches what you sent.

**Step 3 — token exchange** (back channel; SPA does this with `fetch`, server with the secret):

```bash
curl --request POST \
  --url 'https://acme-dev.us.auth0.com/oauth/token' \
  --header 'content-type: application/x-www-form-urlencoded' \
  --data grant_type=authorization_code \
  --data 'client_id=YOUR_CLIENT_ID' \
  --data 'code=AUTHZ_CODE' \
  --data 'redirect_uri=https://app.acme.com/callback' \
  --data 'code_verifier=ORIGINAL_RANDOM_VERIFIER'
```

A confidential (Regular Web) app additionally sends `client_secret`.

**Response:**

```json
{
  "access_token": "eyJhbGciOiJSUzI1NiIs...",
  "id_token": "eyJhbGciOiJSUzI1NiIs...",
  "refresh_token": "v1.Mf...",
  "scope": "openid profile email offline_access read:orders",
  "expires_in": 86400,
  "token_type": "Bearer"
}
```

Generating the verifier/challenge (Node):

```js
import crypto from 'crypto';

const base64url = (buf) =>
  buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');

const codeVerifier = base64url(crypto.randomBytes(32));
const codeChallenge = base64url(
  crypto.createHash('sha256').update(codeVerifier).digest()
);
```

In real apps the SDK handles all of this; the example shows the underlying mechanics.

### Client Credentials flow

For **machine-to-machine** scenarios — backend services, daemons, scheduled jobs — where the app acts on its own behalf with no user present. There is no `openid` scope and no ID token; you only get an **access token** for an API audience.

```bash
curl --request POST \
  --url 'https://acme-dev.us.auth0.com/oauth/token' \
  --header 'content-type: application/json' \
  --data '{
    "grant_type": "client_credentials",
    "client_id": "YOUR_M2M_CLIENT_ID",
    "client_secret": "YOUR_M2M_CLIENT_SECRET",
    "audience": "https://api.acme.com"
  }'
```

The permissions in the resulting token are bounded by the **Client Grant** you configured (chapter 2). For stronger security than a shared secret, use **private-key JWT** (`private_key_jwt`) client authentication.

### Refresh Token flow

When you requested `offline_access`, you receive a **refresh token** to obtain new access tokens without re-prompting the user:

```bash
curl --request POST \
  --url 'https://acme-dev.us.auth0.com/oauth/token' \
  --header 'content-type: application/x-www-form-urlencoded' \
  --data grant_type=refresh_token \
  --data 'client_id=YOUR_CLIENT_ID' \
  --data 'refresh_token=v1.Mf...'
```

For public clients, enable **Refresh Token Rotation**: each use issues a new refresh token and immediately invalidates the old one, mitigating token theft. Details in chapter 6.

### Device Authorization flow

For browserless or input-constrained devices. The device polls `/oauth/token` while the user authorizes on another device:

```bash
# 1. Device requests a code
curl --request POST --url 'https://acme-dev.us.auth0.com/oauth/device/code' \
  --data 'client_id=YOUR_CLIENT_ID' --data 'scope=openid profile' \
  --data 'audience=https://api.acme.com'
# Returns device_code, user_code, verification_uri — user visits it and enters user_code.
```

### Key OIDC endpoints

| Endpoint | Purpose |
|----------|---------|
| `/.well-known/openid-configuration` | Discovery document |
| `/authorize` | Start interactive login |
| `/oauth/token` | Exchange code / refresh / client credentials |
| `/userinfo` | Fetch user claims with an access token |
| `/.well-known/jwks.json` | Public keys to verify token signatures |
| `/oidc/logout` | End the session |

### Key Takeaways

- **OAuth 2.0 → authorization (access token)**; **OIDC → identity (ID token)** via the `openid` scope; a login can yield both.
- Use **Authorization Code + PKCE** for SPA, native, and (with a secret) web apps; **Client Credentials** for M2M.
- **PKCE** binds the token exchange to the client that started the flow and is mandatory under OAuth 2.1.
- Always send and verify a random **`state`** value to prevent CSRF.
- Request `offline_access` for **refresh tokens**; enable **rotation** for public clients.
- Avoid **Implicit** and **ROPC**; use Device Authorization for input-constrained devices.
- Discovery (`/.well-known/openid-configuration`) and **JWKS** drive standards-based interop.
