# Keycloak
## 9. Tokens, Sessions & Security Hardening

This chapter goes deep on the security-critical runtime objects — **tokens**, **keys**, and **sessions** — and the hardening settings that protect them. Getting these right is the difference between a secure deployment and a vulnerable one.

### Token Types and Lifespans

| Token | Format | Typical lifespan | Use |
|-------|--------|------------------|-----|
| **Access token** | Signed JWT | 1–5 minutes | Authorize API calls |
| **ID token** | Signed JWT | Matches access token | Convey user identity to the client |
| **Refresh token** | Opaque/JWT | Minutes to hours | Obtain new access tokens |
| **Offline token** | Long-lived refresh | Days+ | Background access without active session |

Configure lifespans at the realm level (and override per client):

```bash
bin/kcadm.sh update realms/acme \
  -s accessTokenLifespan=300 \
  -s accessTokenLifespanForImplicitFlow=900 \
  -s ssoSessionIdleTimeout=1800 \
  -s ssoSessionMaxLifespan=36000 \
  -s offlineSessionIdleTimeout=2592000 \
  -s clientSessionIdleTimeout=0 \
  -s revokeRefreshToken=true \
  -s refreshTokenMaxReuse=0
```

**Principle: keep access tokens short.** A short-lived access token limits the blast radius of a leak; the refresh token (held by a confidential client or in secure storage) renews it transparently.

### Anatomy of an Access Token

```json
{
  "exp": 1764500300,
  "iat": 1764500000,
  "jti": "a3f1...",
  "iss": "https://auth.example.com/realms/acme",
  "aud": "orders-api",
  "sub": "f1c8e2a4-...-9b3d",
  "typ": "Bearer",
  "azp": "web-backend",
  "scope": "openid profile orders:read",
  "realm_access": { "roles": ["user", "auditor"] },
  "resource_access": {
    "orders-api": { "roles": ["orders:read"] }
  },
  "preferred_username": "alice"
}
```

Resource servers must validate: **signature** (against the realm JWKS), **`iss`** (the expected realm), **`aud`** (this API), and **`exp`** (not expired). Trusting an unvalidated token is the most common Keycloak integration vulnerability.

### Audience and Scope Hardening

By default an access token may not carry the right **`aud`** for downstream APIs. Add an **Audience mapper** (or audience resolve via client scope) so each API can assert `aud` contains its own client ID, and have each API reject tokens whose audience does not include it.

```bash
# Add an audience mapper to a client scope so tokens target "orders-api"
bin/kcadm.sh create client-scopes/$SCOPE/protocol-mappers/models -r acme \
  -s name=orders-audience \
  -s protocol=openid-connect \
  -s protocolMapper=oidc-audience-mapper \
  -s 'config."included.client.audience"=orders-api' \
  -s 'config."access.token.claim"=true'
```

### Signing Keys and Rotation

Each realm has a set of **keys** used to sign tokens. Keycloak supports active, passive, and disabled key states so you can **rotate** without breaking in-flight tokens: a new key becomes active for signing while the previous key stays passive for verification until its tokens expire.

```bash
# Inspect realm keys
bin/kcadm.sh get keys -r acme

# Best practices:
# - Use RS256 or ES256 (asymmetric) so resource servers verify with public keys
# - Rotate signing keys periodically; never use symmetric HS* for cross-service tokens
```

### Sessions

A **session** represents an authenticated user across clients. Keycloak tracks **user sessions** (the SSO session) and **client sessions** (per application within it). Key controls:

- **SSO Session Idle**: logout after inactivity.
- **SSO Session Max**: absolute lifetime regardless of activity.
- **Offline sessions**: for `offline_access`, surviving browser closure.

Short, bounded sessions reduce risk and free resources. Provide explicit logout and use **OIDC Back-Channel Logout** so all clients are notified when a session ends.

```bash
# Enable back-channel logout for a client
bin/kcadm.sh update clients/$CID -r acme \
  -s 'attributes."backchannel.logout.session.required"=true' \
  -s 'attributes."backchannel.logout.url"=https://app.example.com/logout'
```

### Refresh Token Rotation

Set `revokeRefreshToken=true` with `refreshTokenMaxReuse=0` so each refresh issues a new refresh token and invalidates the old one. Reuse of a consumed refresh token then signals theft and revokes the session — a strong defense for public clients.

### Security Hardening Checklist

| Area | Hardening action |
|------|------------------|
| **TLS** | Terminate HTTPS end-to-end (client → proxy → Keycloak → DB); disable weak ciphers. |
| **Hostname** | Set a fixed `hostname`; never rely on the request Host header. |
| **Admin** | Replace the bootstrap admin; require MFA for all admins; restrict admin console exposure. |
| **Clients** | Use confidential clients with rotated secrets or `private_key_jwt`/mTLS; enforce PKCE. |
| **Redirects** | Exact, non-wildcard redirect URIs and web origins. |
| **Tokens** | Short access-token lifespan; correct `aud`; refresh-token rotation. |
| **Keys** | Asymmetric signing (RS256/ES256); periodic rotation. |
| **Brute force** | Enable brute-force protection (chapter 7). |
| **Headers** | Configure HSTS, X-Frame-Options/CSP via realm security headers. |
| **Consent** | Require consent for third-party clients. |

```bash
# Require consent and restrict full scope for a third-party client
bin/kcadm.sh update clients/$CID -r acme \
  -s consentRequired=true \
  -s fullScopeAllowed=false
```

**Disable `fullScopeAllowed`** on clients so a token only carries roles explicitly mapped to that client — avoid leaking every realm role into every token.

### Auditing with Events

Enable **login** and **admin** events so security activity is recorded and can be shipped to a SIEM:

```bash
bin/kcadm.sh update events/config -r acme \
  -s eventsEnabled=true \
  -s adminEventsEnabled=true \
  -s adminEventsDetailsEnabled=true \
  -s 'enabledEventTypes=["LOGIN","LOGIN_ERROR","LOGOUT","CODE_TO_TOKEN","REFRESH_TOKEN"]' \
  -s eventsExpiration=604800
```

A custom **Event Listener SPI** can forward events to external logging/alerting in real time.

### Key Takeaways

- Keep **access tokens short**; rely on **refresh tokens** (with rotation) for continuity.
- Validate **signature, `iss`, `aud`, and `exp`** on every token at the resource server — never trust unvalidated JWTs.
- Add **audience mappers** and disable **`fullScopeAllowed`** so tokens are scoped to their intended API and roles only.
- Sign with **asymmetric keys (RS256/ES256)** and **rotate** them using active/passive key states.
- Bound **sessions** with idle/max timeouts and implement **back-channel logout**.
- Apply the **hardening checklist** (TLS, fixed hostname, admin MFA, PKCE, exact redirects, brute-force) and enable **event auditing**.
