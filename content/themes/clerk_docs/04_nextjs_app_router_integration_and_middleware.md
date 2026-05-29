# Clerk
## 4. Next.js App Router Integration and Middleware

The **App Router** is Next.js's modern routing model built on React Server Components. Clerk integrates deeply with it through three layers: the `<ClerkProvider>` context, the `clerkMiddleware()` request handler, and server helpers like `auth()`. This document focuses on the middleware — the request-level gatekeeper that powers route protection.

### The Three Integration Layers

| Layer | File | Role |
|-------|------|------|
| Provider | `app/layout.tsx` | Supplies session context to components and hooks |
| Middleware | `middleware.ts` | Attaches auth to every request; enforces protection |
| Server helpers | Server Components, Route Handlers, Server Actions | Read and verify auth on the server |

### clerkMiddleware Basics

`clerkMiddleware()` runs on the Next.js Edge/Node middleware layer for matched requests. It decrypts the session cookie, validates the token, and makes the `auth` object available downstream. **By default it protects nothing** — every route is public until you opt in.

```ts
// middleware.ts
import { clerkMiddleware } from '@clerk/nextjs/server'

export default clerkMiddleware()

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
```

The `matcher` ensures the middleware runs for application routes and API routes while skipping Next.js internals and static assets — important for performance.

### Defining Protected Routes with createRouteMatcher

`createRouteMatcher()` builds a reusable predicate from an array of path patterns. You then use it inside the middleware callback to decide what to protect. This avoids repeating route logic.

```ts
// middleware.ts
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isProtectedRoute = createRouteMatcher([
  '/dashboard(.*)',
  '/settings(.*)',
  '/api/private(.*)',
])

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    await auth.protect()
  }
})

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
```

Patterns use path-to-regexp syntax; `(.*)` matches any nested sub-path.

### auth.protect()

Inside the middleware callback, `auth.protect()` enforces authentication. If the user is not signed in:

- For **page requests**, it redirects to your sign-in URL.
- For **API requests**, it returns a `404` (Clerk's default to avoid leaking the existence of protected resources).

You can also require authorization, not just authentication:

```ts
export default clerkMiddleware(async (auth, req) => {
  // Require an admin role on admin routes
  if (createRouteMatcher(['/admin(.*)'])(req)) {
    await auth.protect((has) => has({ role: 'org:admin' }))
  }
})
```

`auth.protect()` returns the auth object and throws/redirects on failure, so any code after it can assume an authenticated user.

### The Inverse Pattern: Public Allowlist

Sometimes it is cleaner to protect everything except a small set of public routes. Invert the matcher:

```ts
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isPublicRoute = createRouteMatcher([
  '/',
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/api/webhooks(.*)', // webhooks must stay public
])

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    await auth.protect()
  }
})
```

> **Always keep webhook endpoints public.** Inbound webhooks have no Clerk session; protecting them would reject Clerk's own delivery requests. They are secured by signature verification instead (see doc 09).

### Reading auth() Inside Middleware

The middleware callback receives an `auth` function. Calling it (`const { userId } = await auth()`) gives you the current auth state, which you can use for custom logic such as redirects or rewrites.

```ts
export default clerkMiddleware(async (auth, req) => {
  const { userId, redirectToSignIn } = await auth()

  // Custom: force onboarding for signed-in users without metadata
  if (userId && req.nextUrl.pathname === '/dashboard') {
    // (custom checks could go here)
  }

  if (!userId && createRouteMatcher(['/dashboard(.*)'])(req)) {
    return redirectToSignIn()
  }
})
```

### Combining with Organizations

The middleware is also where you can enforce that an **active organization** is selected before allowing access to org-scoped routes:

```ts
export default clerkMiddleware(async (auth, req) => {
  const { userId, orgId } = await auth()

  if (createRouteMatcher(['/orgs/(.*)'])(req)) {
    await auth.protect()
    if (!orgId) {
      const url = new URL('/select-org', req.url)
      return Response.redirect(url)
    }
  }
})
```

### Where Middleware Fits in the Request Lifecycle

```text
Request
  │
  ▼
clerkMiddleware()  ── validates session cookie, builds auth object
  │                   ── optionally calls auth.protect() (fast reject)
  ▼
Route Handler / Server Component
  │                   ── re-read auth() and verify (defense in depth)
  ▼
Response
```

Middleware is the **first, fast** line of defense. It is not the only one: a correctly designed app re-checks auth in the handler that actually performs sensitive work (covered in doc 06).

### Common Middleware Pitfalls

| Pitfall | Fix |
|---------|-----|
| Middleware not running | Ensure `middleware.ts` is at project root or `src/`, and `matcher` includes your routes |
| Webhooks return 404 | Add the webhook path to the public allowlist |
| Static assets hit middleware | Tighten the `matcher` to exclude `_next` and file extensions |
| `auth()` is `undefined` | Confirm `clerkMiddleware()` is exported as default and the request matched |

### Key Takeaways

- `clerkMiddleware()` lives in `middleware.ts` and attaches auth context to matched requests but **protects nothing by default**.
- Use `createRouteMatcher()` to declare which routes are protected (or which are public, inverted).
- `auth.protect()` enforces authentication (and optionally roles/permissions) — redirecting pages, 404-ing APIs.
- Keep **webhook endpoints public**; they are secured by signature verification, not sessions.
- Treat middleware as the **fast first check**, and always re-verify in the handler doing sensitive work.
