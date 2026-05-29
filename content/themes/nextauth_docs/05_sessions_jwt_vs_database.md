# NextAuth.js (Auth.js)
## 5. Sessions: JWT vs Database Strategy

A **session** keeps a user logged in across requests. Auth.js supports two session strategies, and choosing the right one shapes your performance, scalability, and security model. This chapter compares them in depth.

### 5.1 What a Session Is

When a user signs in, Auth.js issues a session and stores a reference in an **`HttpOnly`, signed, secure cookie**. `HttpOnly` prevents client-side JavaScript from reading the cookie, mitigating XSS-based token theft. On every request, `auth()` reads this cookie to reconstruct the `Session` object.

The difference between the strategies is **where the session data actually lives**.

### 5.2 The JWT Strategy (Default)

With `strategy: "jwt"`, the entire session payload is encoded into an **encrypted JSON Web Token** stored in the cookie itself. No database is consulted to read the session.

```ts
// auth.ts
export const { handlers, auth } = NextAuth({
  session: { strategy: "jwt" },
  providers: [/* ... */],
})
```

**How it works:**

1. On sign-in, the `jwt` callback builds a token.
2. The token is encrypted (JWE) and signed, then placed in the session cookie.
3. On each request, the cookie is decrypted and validated locally.

**Pros:** fast (no DB round-trip), cheap, trivially horizontally scalable, ideal for serverless/edge.

**Cons:** you **cannot forcibly expire a token before its built-in expiry** without maintaining a server-side blocklist; token size is limited by cookie size (~4KB); changes to user data are not reflected until the token refreshes.

### 5.3 The Database Strategy

With `strategy: "database"` (the default when an **adapter** is configured for OAuth/Email), Auth.js creates a **session row** in your database. The cookie holds only an opaque session ID pointing to that row.

```ts
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"

export const { handlers, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "database" },
  providers: [/* ... */],
})
```

**How it works:**

1. On sign-in, a session record is written to the `Session` table.
2. The cookie stores the session token (an opaque ID).
3. On each request, Auth.js looks up the session in the database.
4. On sign-out, the row is deleted — instantly invalidating the session.

**Pros:** sessions are **revocable server-side at any time**; you can list active sessions, force logout, and store unlimited data.

**Cons:** a database read on every authenticated request; harder to use on the edge; requires an adapter.

### 5.4 Side-by-Side Comparison

| Aspect | JWT strategy | Database strategy |
|---|---|---|
| Storage | Encrypted cookie | DB row + opaque cookie |
| DB required | No | Yes (adapter) |
| Read cost | Local decrypt | DB query per request |
| Revocation | Hard (needs blocklist) | Instant (delete row) |
| Edge-friendly | Yes | Limited |
| Max size | ~4KB (cookie) | Effectively unlimited |
| Default when | No adapter | Adapter present (OAuth/Email) |
| Credentials provider | Supported | **Not supported** |

### 5.5 Session Lifetime Configuration

Control how long sessions last and how often JWTs refresh:

```ts
export const { handlers, auth } = NextAuth({
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60,   // refresh once per day on activity
  },
})
```

- **`maxAge`** — total session lifetime in seconds.
- **`updateAge`** — how often the session is rotated/extended when active (JWT strategy).

### 5.6 Reading the Session

**Server-side** (works for both strategies):

```ts
import { auth } from "@/auth"

const session = await auth()
if (session?.user) {
  console.log(session.user.email)
}
```

**Client-side** with the hook:

```tsx
"use client"
import { useSession } from "next-auth/react"

export function Profile() {
  const { data: session, status } = useSession()
  if (status === "loading") return <p>Loading…</p>
  if (!session) return <p>Not signed in</p>
  return <p>Hello {session.user?.name}</p>
}
```

### 5.7 Forcing JWT Revocation

Because JWTs cannot be revoked natively, a common pattern is to store a `sessionVersion` on the user and compare it inside the `jwt` callback — bumping the version invalidates all existing tokens:

```ts
callbacks: {
  async jwt({ token, user }) {
    if (user) token.version = user.sessionVersion
    // on each call, optionally re-check the version against the DB
    return token
  },
}
```

### 5.8 Choosing a Strategy

- Pick **JWT** for serverless/edge deployments, social-only login, and maximum performance.
- Pick **database** when you need instant revocation, session listing, admin "force logout", or you are already running a database adapter and do not use the Credentials provider.

### Key Takeaways

- Sessions are stored in **`HttpOnly`, signed, secure cookies** regardless of strategy.
- **JWT** keeps everything in the cookie — fast, edge-friendly, but hard to revoke early.
- **Database** stores sessions in a table — instantly revocable but adds a query per request.
- Adding an **adapter** switches the default to the database strategy (except Credentials, which is JWT-only).
- Tune lifetime with **`maxAge`** and **`updateAge`**.
