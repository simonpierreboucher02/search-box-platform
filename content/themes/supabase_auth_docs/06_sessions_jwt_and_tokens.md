# Supabase Auth
## 6. Sessions, JWT & Access/Refresh Tokens

Every authenticated interaction with Supabase is mediated by a **session**: a short-lived access token (a JWT) plus a long-lived refresh token. Understanding how these are issued, stored, verified, and refreshed is essential to building secure apps and avoiding the classic `getSession` vs `getUser` mistake. This chapter dissects the token lifecycle.

### Anatomy of a Session

A session object returned by supabase-js looks like this:

```json
{
  "access_token": "eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6Im...",
  "token_type": "bearer",
  "expires_in": 3600,
  "expires_at": 1735689600,
  "refresh_token": "v1.Mr8xK2...",
  "user": { "id": "uuid", "email": "jane@example.com", "...": "..." }
}
```

- The **access token** is a JWT, sent in the `Authorization: Bearer` header on every API call.
- The **refresh token** is an opaque, single-use string used to obtain a new token pair.

### Inside the Access Token (JWT Claims)

Decoding the access token reveals its claims:

```json
{
  "sub": "9f8b...-uuid",          // the user's id -> auth.uid()
  "aud": "authenticated",         // audience
  "role": "authenticated",        // Postgres role applied to requests
  "email": "jane@example.com",
  "phone": "",
  "session_id": "b1c2...",
  "aal": "aal1",                  // authenticator assurance level
  "app_metadata": { "provider": "email", "providers": ["email"] },
  "user_metadata": { "full_name": "Jane Doe" },
  "iat": 1735686000,
  "exp": 1735689600               // expiry (iat + expires_in)
}
```

| Claim | Meaning |
|-------|---------|
| `sub` | The user UUID; surfaced in SQL as `auth.uid()` |
| `role` | Postgres role (`authenticated` / `anon`) |
| `aal` | `aal1` (single factor) or `aal2` (MFA verified) |
| `app_metadata` | Set by the server; **trustworthy** for authorization |
| `user_metadata` | Set by the user; **never trust** for authorization |
| `exp` | Expiry timestamp |

> **Critical security rule:** `user_metadata` is end-user editable. Never base RLS or authorization decisions on it. Use `app_metadata` (server-controlled) instead.

### Token Lifetimes

| Token | Default lifetime | Reuse |
|-------|------------------|-------|
| Access token (JWT) | ~1 hour (configurable, 5 min–1 week) | Reusable until `exp` |
| Refresh token | Effectively long-lived | **Single use** — each refresh issues a new one |

A refresh token can be exchanged **only once** to obtain a new access + refresh token pair. This rotation enables **refresh-token reuse detection**: if an old token is replayed, Supabase can revoke the session, mitigating token theft.

### Symmetric vs. Asymmetric Signing Keys

Supabase signs JWTs with either a shared **HS256** secret (legacy) or **asymmetric keys** (RS256 by default, with ECC/Ed25519 options). Asymmetric signing is the modern default:

- New projects created after **1 May 2025** use an **RSA asymmetric key** by default.
- From **1 October 2025**, all new projects use **asymmetric JWTs** by default.

The benefit: tokens can be verified **locally** using the public key, without a round-trip to the Auth server. The public keys are published at a JWKS discovery endpoint:

```
https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json
```

supabase-js caches this JWKS and verifies tokens via the WebCrypto API.

### `getSession()` vs `getUser()` — the Key Distinction

This is the single most common security pitfall.

```ts
// FAST but UNVERIFIED: reads from local storage / cookie cache.
const { data: { session } } = await supabase.auth.getSession()

// SECURE: validates the token against the Auth server (or via JWKS).
const { data: { user } } = await supabase.auth.getUser()
```

| Method | Behaviour | Use where |
|--------|-----------|-----------|
| `getSession()` | Reads the token from local storage without contacting the server (unless expired) | Client UIs where convenience matters |
| `getUser()` | Sends the token for verification (or verifies locally via JWKS) | **All server-side / trust-sensitive code** |

**Never trust `getSession()` inside server code** (middleware, API routes, Server Components). A forged cookie would pass `getSession()` but fail `getUser()`. Always authenticate the user with `getUser()` on the server.

### Verifying Claims Locally with `getClaims()`

The `getClaims()` method parses and verifies a Supabase-issued JWT and returns its claims. With asymmetric keys it verifies locally using the cached JWKS — fast and offline-friendly.

```ts
const { data, error } = await supabase.auth.getClaims()
if (data) {
  console.log(data.claims.sub)   // user id
  console.log(data.claims.role)  // authenticated
  console.log(data.claims.aal)   // aal1 / aal2
}
```

`getClaims()` is meant **only** for JWTs issued by Supabase Auth.

### Token Refresh

In browsers with `autoRefreshToken: true`, supabase-js sets a timer and refreshes the access token shortly before it expires, then emits a `TOKEN_REFRESHED` event. On app startup it refreshes the token from storage behind the scenes.

```ts
// Manually refresh (rarely needed in browsers)
const { data, error } = await supabase.auth.refreshSession()

// Non-browser environments (e.g. server workers) must drive refresh manually:
supabase.auth.startAutoRefresh()  // begin the refresh loop
supabase.auth.stopAutoRefresh()   // stop it
```

If a tab regains focus after sleeping, supabase-js refreshes proactively to recover from an expired access token.

### Setting and Reading Sessions Manually

When you control token transport yourself (e.g. transferring a session between contexts):

```ts
// Inject a known session
await supabase.auth.setSession({
  access_token: '...',
  refresh_token: '...',
})

// Retrieve the current session synchronously from memory/storage
const { data: { session } } = await supabase.auth.getSession()
```

### Storing the Access Token Efficiently

It is best practice to **extract the access token once and keep it in memory** for reuse rather than calling `getSession()` repeatedly. Frequent `getSession()` calls add overhead; cache the JWT and refresh your cached copy on the `TOKEN_REFRESHED` event.

```ts
let accessToken: string | null = null
supabase.auth.onAuthStateChange((_e, session) => {
  accessToken = session?.access_token ?? null
})
```

### Session Storage by Platform

| Platform | Default storage |
|----------|-----------------|
| Browser SPA | `localStorage` |
| Next.js / SSR | HTTP-only cookies (via `@supabase/ssr`) |
| React Native | `AsyncStorage` (passed as `storage`) |
| Node server | In-memory; usually no persistence |

### Key Takeaways

- A session is an **access token (JWT) + a single-use refresh token**; access tokens expire (~1 h) and rotate.
- JWT claims drive authorization — trust **`app_metadata`**, never **`user_metadata`**.
- New projects default to **asymmetric JWT signing**, enabling **local verification** via the JWKS endpoint.
- **`getSession()` is unverified** (storage read); **`getUser()`/`getClaims()` are verified** — always use the verified ones server-side.
- Let `autoRefreshToken` handle rotation in browsers; use `startAutoRefresh()` in non-browser runtimes and cache the token in memory.
