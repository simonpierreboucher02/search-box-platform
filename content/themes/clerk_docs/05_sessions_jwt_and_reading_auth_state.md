# Clerk
## 5. Sessions, JWT, and Reading Auth State

Every authenticated request in Clerk is backed by a **session** and a short-lived **JWT session token**. Understanding how that token is issued, what it contains, and how to read it on both the client and server is the heart of working with Clerk. This document covers session tokens, customizing claims, JWT templates, and the hooks and helpers used to read auth state.

### What a Session Is

A **session** represents an authenticated period for one user on one device. When a user signs in, Clerk creates a session and the frontend stores a session cookie. The cookie holds a **JWT session token** that:

- is **short-lived** (default lifetime around 60 seconds),
- is **automatically refreshed** by the Clerk frontend before it expires,
- is **signed** by Clerk so backends can verify it without calling Clerk on every request.

The short lifetime is a security feature: even if a token leaks, it expires almost immediately, and sessions can be revoked server-side.

### Anatomy of the Session Token

The session token is a standard JWT with **default claims** that Clerk always includes and cannot be overridden:

| Claim | Meaning |
|-------|---------|
| `sub` | The user ID (`user_...`) |
| `iss` | Issuer — your Clerk Frontend API URL |
| `iat` | Issued-at timestamp |
| `exp` | Expiry timestamp |
| `nbf` | Not-before timestamp |
| `jti` | Unique token ID |
| `azp` | Authorized party (origin) |

As of the **session token v2** format, organization-related data is grouped under a structured `o` claim (organization id, slug, role, and permissions) rather than spread across flat keys. You can upgrade an instance to v2 from the Clerk Dashboard.

### Default Claims vs Custom Claims

You can enrich the session token with **custom claims** so your backend gets the data it needs without an extra lookup. This is done in the Dashboard under session token customization. After accounting for Clerk's default claims, the session cookie supports up to roughly **1.2 KB** of custom claims — keep them small.

Example of adding public metadata and a derived field to the token:

```json
{
  "metadata": "{{user.public_metadata}}",
  "email": "{{user.primary_email_address}}",
  "fullName": "{{user.full_name}}"
}
```

These values are then available on the server via `sessionClaims`.

### JWT Templates

A **JWT template** is a named, reusable token shape used when you call `getToken({ template: '...' })`. Templates are how you integrate Clerk with third parties that expect their own claim structure (for example a database provider, an analytics tool, or a custom backend). You define the template's claims in the Dashboard and reference user/org variables.

```json
{
  "aud": "my-supabase-project",
  "role": "authenticated",
  "user_id": "{{user.id}}",
  "org_role": "{{org.role}}"
}
```

The session token (no template) is what powers normal app auth; **named templates** are for integrations.

### Reading Auth State on the Client

Use Clerk's React hooks inside **Client Components** (`'use client'`).

```tsx
'use client'
import { useUser, useAuth } from '@clerk/nextjs'

export function Profile() {
  const { isLoaded, isSignedIn, user } = useUser()
  const { userId, sessionId, getToken } = useAuth()

  if (!isLoaded) return <p>Loading…</p>
  if (!isSignedIn) return <p>Not signed in</p>

  async function callApi() {
    const token = await getToken() // session token
    await fetch('/api/data', {
      headers: { Authorization: `Bearer ${token}` },
    })
  }

  return (
    <div>
      <p>Hello, {user.firstName}</p>
      <p>User ID: {userId}</p>
      <button onClick={callApi}>Call API</button>
    </div>
  )
}
```

| Hook | Returns |
|------|---------|
| `useAuth()` | `userId`, `sessionId`, `orgId`, `getToken()`, `has()`, `isSignedIn` |
| `useUser()` | `user` object, `isLoaded`, `isSignedIn` |
| `useSession()` | The active `session` object |
| `useClerk()` | The Clerk instance (for `signOut()`, `openSignIn()`, etc.) |

`getToken()` returns the raw session JWT; pass a `template` option to get a templated token.

### Reading Auth State on the Server

In **Server Components**, **Route Handlers**, and **Server Actions**, use the server helpers from `@clerk/nextjs/server`.

```tsx
// app/dashboard/page.tsx  (Server Component)
import { auth, currentUser } from '@clerk/nextjs/server'

export default async function Dashboard() {
  const { userId, sessionClaims, redirectToSignIn } = await auth()

  if (!userId) return redirectToSignIn()

  // Full user object (network call to Clerk)
  const user = await currentUser()

  return (
    <div>
      <h1>Welcome {user?.firstName}</h1>
      <pre>{JSON.stringify(sessionClaims, null, 2)}</pre>
    </div>
  )
}
```

| Helper | Cost | Use when |
|--------|------|----------|
| `auth()` | Cheap (reads verified token) | You need `userId`, `orgId`, `sessionClaims`, `has()` |
| `currentUser()` | Network call | You need the full user profile (name, email, metadata) |

Prefer `auth()` for authorization decisions and only call `currentUser()` when you genuinely need profile fields — it makes a request to Clerk's Backend API.

### Accessing sessionClaims

The custom claims you added in the Dashboard appear on `sessionClaims`:

```tsx
const { sessionClaims } = await auth()
const role = sessionClaims?.metadata?.role
const email = sessionClaims?.email
```

For type safety, you can declare a global `CustomJwtSessionClaims` interface so `sessionClaims` is strongly typed across your codebase.

```ts
// types/globals.d.ts
export {}

declare global {
  interface CustomJwtSessionClaims {
    metadata?: { role?: 'admin' | 'member' }
    email?: string
  }
}
```

### getToken for Calling Your Own API

When your frontend calls a separate backend, attach the session token as a Bearer header. On the receiving side, verify it (see doc 06).

```tsx
const token = await getToken()
const res = await fetch('https://api.example.com/me', {
  headers: { Authorization: `Bearer ${token}` },
})
```

### Key Takeaways

- A **session** is backed by a short-lived (~60s), auto-refreshed, signed **JWT session token** stored in a cookie.
- **Default claims** (`sub`, `iss`, `exp`, etc.) are always present; **custom claims** can be added in the Dashboard up to ~1.2 KB.
- **JWT templates** produce custom-shaped tokens for third-party integrations via `getToken({ template })`.
- On the client use `useAuth()` / `useUser()`; on the server use `auth()` (cheap) and `currentUser()` (network call).
- Read enriched data from `sessionClaims`, and type it with a `CustomJwtSessionClaims` interface.
