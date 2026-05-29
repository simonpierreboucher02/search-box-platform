# NextAuth.js (Auth.js)
## 8. Protecting Pages, App Router and Middleware

Authentication is only useful if you can **enforce** it. Auth.js v5 offers several layers of protection: Server Components, Server Actions, Route Handlers, and middleware. This chapter shows how to gate access at each layer and which to use when.

### 8.1 The Universal auth() Accessor

The same `auth()` function reads the session in every server context: Server Components, Route Handlers, Server Actions, and middleware. It returns the `Session` object or `null`.

### 8.2 Protecting Server Components

The simplest protection: read the session and redirect if absent.

```tsx
// app/dashboard/page.tsx
import { auth } from "@/auth"
import { redirect } from "next/navigation"

export default async function Dashboard() {
  const session = await auth()
  if (!session?.user) {
    redirect("/login")
  }
  return <h1>Welcome, {session.user.name}</h1>
}
```

### 8.3 Protecting Server Actions

Every mutation should verify the session independently — never trust the client:

```ts
"use server"

import { auth } from "@/auth"

export async function deletePost(postId: string) {
  const session = await auth()
  if (!session?.user) throw new Error("Unauthorized")

  // ...perform the deletion
}
```

### 8.4 Protecting Route Handlers

Middleware protects **page routes**, but it does **not** automatically protect API routes unless they are in the matcher. Every Route Handler that returns user data or mutates state must check the session itself:

```ts
// app/api/profile/route.ts
import { auth } from "@/auth"
import { NextResponse } from "next/server"

export async function GET() {
  const session = await auth()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  return NextResponse.json({ user: session.user })
}
```

You can also wrap a handler with `auth` to inject the session via `req.auth`:

```ts
import { auth } from "@/auth"

export const GET = auth((req) => {
  if (!req.auth) {
    return Response.json({ error: "Unauthorized" }, { status: 401 })
  }
  return Response.json({ data: "secret" })
})
```

### 8.5 Route-Wide Protection with Middleware

Middleware runs **at the edge before** the request reaches a route, making it the right layer for protecting groups of routes. Export the `auth` function as the middleware:

```ts
// middleware.ts
export { auth as middleware } from "@/auth"

export const config = {
  // Run on everything except static assets and Next internals
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
```

> Next.js 16 note: `middleware.ts` was renamed to **`proxy.ts`**, and the exported function from `middleware` to **`proxy`**. The Auth.js usage is otherwise identical.

### 8.6 The authorized Callback

For declarative, centralized rules, use the `authorized` callback. It runs inside the Auth.js middleware and decides whether the request is allowed. Returning `false` redirects to the sign-in page; returning a `Response` lets you fully control the result.

```ts
// auth.config.ts
import type { NextAuthConfig } from "next-auth"

export default {
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user
      const isOnDashboard = nextUrl.pathname.startsWith("/dashboard")

      if (isOnDashboard) {
        return isLoggedIn // redirect unauthenticated users to login
      }
      if (isLoggedIn && nextUrl.pathname === "/login") {
        return Response.redirect(new URL("/dashboard", nextUrl))
      }
      return true
    },
  },
} satisfies NextAuthConfig
```

Pair this edge-safe config with middleware:

```ts
// middleware.ts
import NextAuth from "next-auth"
import authConfig from "./auth.config"

export const { auth: middleware } = NextAuth(authConfig)

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
}
```

### 8.7 Role-Based Page Gating

Combine `auth()` with the custom `role` field from Chapter 7:

```tsx
// app/admin/page.tsx
import { auth } from "@/auth"
import { redirect } from "next/navigation"

export default async function AdminPage() {
  const session = await auth()
  if (session?.user?.role !== "admin") {
    redirect("/")
  }
  return <h1>Admin dashboard</h1>
}
```

### 8.8 Client-Side Gating

For UX (not security), hide UI in client components with `useSession`:

```tsx
"use client"
import { useSession } from "next-auth/react"

export function AdminButton() {
  const { data: session } = useSession()
  if (session?.user?.role !== "admin") return null
  return <button>Manage users</button>
}
```

> Client checks are cosmetic only — always enforce on the server.

### 8.9 Layered Defense Summary

| Layer | Use for | Security level |
|---|---|---|
| Middleware / `authorized` | Coarse route-group gating, redirects | First line |
| Server Component `auth()` | Page-level access + redirect | Strong |
| Server Action `auth()` | Mutations | Required |
| Route Handler `auth()` | API endpoints | Required |
| Client `useSession` | UI hints | Cosmetic only |

### Key Takeaways

- **`auth()`** is the universal session accessor across all server contexts.
- Middleware (`middleware.ts` / `proxy.ts` on Next.js 16) protects route **groups** at the edge.
- Middleware does **not** protect API routes automatically — check the session in each Route Handler.
- The **`authorized`** callback gives declarative, centralized route rules.
- **Always enforce on the server**; client-side `useSession` checks are cosmetic.
