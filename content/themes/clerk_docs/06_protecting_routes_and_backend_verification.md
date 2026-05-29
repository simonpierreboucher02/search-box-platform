# Clerk
## 6. Protecting Routes and Backend Verification

Authentication is only useful if you enforce it. This document covers how to **protect routes** at every layer of a Next.js app — pages, Route Handlers, Server Actions — and how to **verify tokens** on a standalone backend that does not run Clerk middleware. The guiding principle is **defense in depth**: never rely on a single check.

### The Layers of Protection

| Layer | Mechanism | Guarantees |
|-------|-----------|------------|
| Middleware | `auth.protect()` | Fast reject before the request reaches your code |
| Server Component | `auth()` + redirect | Page-level gate |
| Route Handler | `auth()` + 401 | API-level gate |
| Server Action | `auth()` + throw | Mutation-level gate |
| Standalone backend | `authenticateRequest()` / `verifyToken()` | Verifies tokens outside Next.js |

Middleware is a convenience and a performance optimization; the **authoritative** check belongs in the handler that performs the sensitive work.

### Protecting a Server Component

Read `auth()` and redirect unauthenticated users. This is the page-level gate.

```tsx
// app/dashboard/page.tsx
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'

export default async function DashboardPage() {
  const { userId } = await auth()
  if (!userId) redirect('/sign-in')

  return <h1>Private dashboard for {userId}</h1>
}
```

Clerk also provides `redirectToSignIn()` from `auth()`, which sends users to your configured sign-in URL with the correct return path.

### Protecting a Route Handler

In an App Router Route Handler, reject unauthenticated requests with a `401`. For machine-to-machine concerns, returning a generic status avoids leaking resource existence.

```ts
// app/api/notes/route.ts
import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

export async function GET() {
  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const notes = await db.notes.findMany({ where: { userId } })
  return NextResponse.json(notes)
}
```

Always scope queries by `userId` (or `orgId`) so an authenticated user can only ever reach their own data.

### Protecting a Server Action

Server Actions run on the server in response to form submissions or client calls. They must verify auth before mutating anything.

```ts
// app/actions.ts
'use server'
import { auth } from '@clerk/nextjs/server'

export async function deleteNote(noteId: string) {
  const { userId } = await auth()
  if (!userId) throw new Error('Unauthorized')

  await db.notes.delete({ where: { id: noteId, userId } })
}
```

### Authorization with has()

Beyond "is the user signed in?", you often need "is the user allowed?". The `has()` helper checks **roles** and **permissions** (usually organization-scoped).

```ts
import { auth } from '@clerk/nextjs/server'

export async function GET() {
  const { has, userId } = await auth()
  if (!userId) return new Response('Unauthorized', { status: 401 })

  if (!has({ role: 'org:admin' })) {
    return new Response('Forbidden', { status: 403 })
  }
  if (!has({ permission: 'org:billing:manage' })) {
    return new Response('Forbidden', { status: 403 })
  }

  // proceed with admin/billing action
}
```

`auth.protect()` is a shorthand that throws (or redirects) instead of you branching manually:

```ts
const { userId } = await auth.protect()                 // require auth
await auth.protect({ role: 'org:admin' })               // require role
await auth.protect((has) => has({ permission: 'org:invoices:read' }))
```

### Verifying Tokens on a Standalone Backend

When your API is **not** a Next.js app (e.g., an Express service, a worker, or a different language), it cannot use `auth()`. Instead the client sends the session token as a Bearer header and the backend verifies it with the `@clerk/backend` SDK.

There are two approaches.

#### authenticateRequest()

`authenticateRequest()` takes a standard `Request` and returns the authenticated state. It is **networkless** when you provide `jwtKey` (the PEM public key); otherwise it fetches the JWKS over the network once and caches it.

```ts
import { createClerkClient } from '@clerk/backend'

const clerkClient = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY,
  jwtKey: process.env.CLERK_JWT_KEY, // PEM public key -> networkless
})

export async function handler(request: Request) {
  const { isAuthenticated, toAuth } = await clerkClient.authenticateRequest(
    request,
    { authorizedParties: ['https://app.example.com'] },
  )

  if (!isAuthenticated) {
    return new Response('Unauthorized', { status: 401 })
  }

  const { userId, orgId } = toAuth()
  return Response.json({ userId, orgId })
}
```

#### verifyToken()

If you already extracted the raw JWT yourself, `verifyToken()` verifies just the token string.

```ts
import { verifyToken } from '@clerk/backend'

const token = request.headers.get('Authorization')?.replace('Bearer ', '')

const payload = await verifyToken(token!, {
  jwtKey: process.env.CLERK_JWT_KEY,        // networkless
  authorizedParties: ['https://app.example.com'],
})

console.log(payload.sub) // the user ID
```

| Helper | Input | Best for |
|--------|-------|----------|
| `authenticateRequest()` | A full `Request` | Frameworks where you pass the request object |
| `verifyToken()` | A raw JWT string | When you control header parsing yourself |

### Networkless Verification

Providing `jwtKey` (your instance's **PEM public key**, from the Dashboard's JWT public key section) lets the backend verify tokens **locally** with no round trip to Clerk. This is essential for edge and serverless workloads where latency matters. Store the key in an environment variable rather than in code.

> Trade-off: locally verified JWTs cannot be **instantly revoked** — they remain valid until expiry (the short ~60s lifetime limits exposure). If you need immediate revocation, perform a network verification or check session status against the Backend API.

### Always Set authorizedParties

In production, pass `authorizedParties` (your allowed origins) to verification helpers. This prevents tokens minted for one origin from being replayed against another, mitigating certain CSRF-style attacks.

### Key Takeaways

- Apply **defense in depth**: middleware is a fast first check, but the handler doing the work must re-verify auth.
- Use `auth()` in Server Components, Route Handlers, and Server Actions; redirect or return `401`/`403` accordingly.
- Use `has()` (or `auth.protect()`) for **role/permission** authorization, not just authentication.
- On standalone backends use `authenticateRequest()` or `verifyToken()` from `@clerk/backend`.
- Provide `jwtKey` for **networkless** verification and always set `authorizedParties` in production.
