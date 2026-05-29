# FusionAuth
## 6. JWT, Tokens and Signing Keys

FusionAuth issues several kinds of tokens. Understanding their formats, lifetimes, signing, and
verification is essential for building a secure system that doesn't call FusionAuth on every
request. This chapter covers the **access token**, **ID token**, **refresh token**, signing
keys in **Key Master**, and how to verify JWTs.

### Token Types

| Token | Format | Purpose | Audience |
|-------|--------|---------|----------|
| **Access token** | Signed JWT | Authorize API calls | Your resource servers |
| **ID token** | Signed JWT (OIDC) | Describe the authenticated user | Your client app |
| **Refresh token** | Opaque string | Obtain new access tokens | Token endpoint only |

Access and ID tokens are **JWTs** (JSON Web Tokens): a Base64URL header, payload, and
signature, dot-separated.

### Anatomy of a FusionAuth Access Token

Decoded payload (illustrative):

```json
{
  "aud": "e9fdb985-9173-4e01-9d73-ac2d60d1dc8e",
  "exp": 1748534400,
  "iat": 1748530800,
  "iss": "acme.example.com",
  "sub": "00000000-0000-0000-0000-000000000001",
  "jti": "3dd6c...uuid",
  "authenticationType": "PASSWORD",
  "email": "john@example.com",
  "email_verified": true,
  "applicationId": "e9fdb985-9173-4e01-9d73-ac2d60d1dc8e",
  "roles": ["admin", "user"],
  "scope": "openid profile email",
  "tid": "8f8e...tenantId"
}
```

| Claim | Meaning |
|-------|---------|
| `iss` | Issuer — set on the tenant. |
| `sub` | The user's UUID. |
| `aud` | The application (client) ID. |
| `exp` / `iat` | Expiry / issued-at (Unix seconds). |
| `roles` | Application roles from the user's registration. |
| `tid` | Tenant ID. |
| `authenticationType` | How the user authenticated (e.g. `PASSWORD`, `REFRESH_TOKEN`). |

You can add custom claims with a **JWT Populate lambda** (see chapter 7).

### Configuring Token Lifetimes

JWT settings live on the **tenant** and may be **overridden per application**.

```bash
curl -X PATCH http://localhost:9011/api/tenant/${TENANT_ID} \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "tenant": {
      "jwtConfiguration": {
        "timeToLiveInSeconds": 3600,
        "refreshTokenTimeToLiveInMinutes": 43200,
        "refreshTokenExpirationPolicy": "SlidingWindow"
      }
    }
  }'
```

To use application-specific JWT settings, enable them on the application:

```bash
curl -X PATCH http://localhost:9011/api/application/${APP_ID} \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "application": {
      "jwtConfiguration": {
        "enabled": true,
        "timeToLiveInSeconds": 900,
        "accessTokenKeyId": "<signing-key-id>",
        "idTokenKeyId": "<signing-key-id>"
      }
    }
  }'
```

If `jwtConfiguration.enabled` is false on the application, the **tenant** configuration is
used.

### Refresh Token Expiration Policies

The refresh token lifetime is configurable with three policies:

| Policy | Behavior |
|--------|----------|
| **Fixed** | Expires a fixed time after it was originally issued (default). |
| **SlidingWindow** | Expiry recalculated from the last time it was used — stays alive with activity. |
| **SlidingWindow with maximum lifetime** | Sliding, but capped at an absolute maximum from first issue. |

Sliding windows improve UX for active users while still forcing eventual re-authentication.

### Signing Keys (Key Master)

Keys are managed in **Key Master**. FusionAuth supports several signing algorithms:

| Family | Algorithms | Notes |
|--------|-----------|-------|
| **RSA** | RS256, RS384, RS512 | Asymmetric; public key in JWKS. Common default. |
| **ECDSA** | ES256, ES384, ES512 | Asymmetric, smaller keys. |
| **EdDSA** | Ed25519 | Modern asymmetric. |
| **HMAC** | HS256, HS384, HS512 | Symmetric; the secret is shared, so harder to verify safely across services. |

Prefer an **asymmetric** algorithm (RSA/ECDSA/EdDSA) so resource servers verify with the
**public key** without holding a secret. Generate a key:

```bash
curl -X POST http://localhost:9011/api/key/generate \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{ "key": { "algorithm": "RS256", "name": "Access Token Signing Key", "length": 2048 } }'
```

Then reference its `id` as `accessTokenKeyId` / `idTokenKeyId` in the application or tenant JWT
config.

### Verifying a JWT in Your Service

Fetch the public keys from JWKS and verify the signature, `iss`, `aud`, and `exp`:

```
GET http://localhost:9011/.well-known/jwks.json
```

Example with Node and `jose`:

```javascript
import { createRemoteJWKSet, jwtVerify } from 'jose';

const JWKS = createRemoteJWKSet(
  new URL('http://localhost:9011/.well-known/jwks.json')
);

export async function verify(token) {
  const { payload } = await jwtVerify(token, JWKS, {
    issuer: 'acme.example.com',
    audience: 'e9fdb985-9173-4e01-9d73-ac2d60d1dc8e',
  });
  return payload;   // throws if signature/claims invalid
}
```

Local verification means **no network call to FusionAuth per request** — fast and resilient.

### Validating / Introspecting Tokens Server-to-Server

If you prefer FusionAuth to validate:

```bash
# RFC 7662 introspection
curl -X POST http://localhost:9011/oauth2/introspect \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "client_id=APP_ID" \
  -d "token=ACCESS_TOKEN"
```

### Key Rotation

Because public keys are published via JWKS with a `kid`, you can **rotate** signing keys: add a
new key, switch the application/tenant to it, and verifiers automatically pick up the new key
from JWKS while old tokens remain valid until they expire.

### Key Takeaways

- Access and ID tokens are **JWTs**; refresh tokens are **opaque** strings used only at the
  token endpoint.
- JWT lifetime/signing is set on the **tenant** and optionally overridden **per application**;
  enable `jwtConfiguration.enabled` to use app-specific settings.
- Refresh tokens support **Fixed**, **SlidingWindow**, and **SlidingWindow with max lifetime**
  policies.
- Use **asymmetric** signing (RSA/ECDSA/EdDSA) so services verify with the JWKS **public key**,
  no shared secret.
- Verify JWTs **locally** against JWKS (check signature, `iss`, `aud`, `exp`) to avoid
  per-request calls; use `/oauth2/introspect` when server-side validation is preferred.
- Publish a `kid` via JWKS to enable smooth **key rotation**.
