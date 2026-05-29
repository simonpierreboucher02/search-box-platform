# NextAuth.js (Auth.js)
## 1. Introduction and Fundamentals

NextAuth.js is one of the most widely used open-source authentication libraries in the JavaScript ecosystem. Starting with version 5, the project was rebranded as **Auth.js** to reflect its expansion beyond Next.js into other frameworks such as SvelteKit, Express, and SolidStart. The Next.js integration is now published as the `next-auth` package (currently in the v5 line), while the framework-agnostic core lives in `@auth/core`.

This first chapter explains what Auth.js is, the problems it solves, and the mental model you need before writing any configuration.

### 1.1 What Auth.js Solves

Authentication is deceptively hard. A production-grade auth system needs to handle OAuth flows, secure cookie management, CSRF protection, session persistence, token rotation, and database integration. Auth.js abstracts all of this behind a small, declarative API.

Core capabilities:

- **OAuth / OIDC sign-in** with 80+ built-in providers (Google, GitHub, Apple, Microsoft Entra ID, etc.).
- **Credentials** authentication (username/password against your own backend).
- **Passwordless / magic links** via email providers (Nodemailer, Resend).
- **Sessions** using either encrypted JWTs or a database.
- **Database adapters** for Prisma, Drizzle, and many other ORMs/databases.
- **Built-in security**: signed/encrypted cookies, CSRF tokens, `HttpOnly` cookies.

### 1.2 NextAuth.js v4 vs Auth.js v5

Version 5 was a significant redesign. The biggest change is a single, universal `auth()` function and a centralized configuration file.

| Concept | NextAuth.js v4 | Auth.js v5 (`next-auth`) |
|---|---|---|
| Config location | `app/api/auth/[...nextauth]/route.ts` | Root `auth.ts` |
| Session access (server) | `getServerSession(authOptions)` | `auth()` |
| Session access (middleware) | `withAuth` wrapper | `auth()` |
| Sign in/out (server) | client-only helpers | `signIn` / `signOut` exports |
| Env var prefix | `NEXTAUTH_*` | `AUTH_*` (with auto-inference) |
| Secret | `NEXTAUTH_SECRET` | `AUTH_SECRET` |

In v5 you call `NextAuth(config)` once and it returns everything you need:

```ts
// auth.ts
import NextAuth from "next-auth"
import GitHub from "next-auth/providers/github"

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub],
})
```

The four exports are:

- **`handlers`** — the `GET` and `POST` route handlers you re-export from the catch-all route.
- **`auth`** — the universal session accessor (Server Components, Route Handlers, middleware, Server Actions).
- **`signIn`** / **`signOut`** — server-side helpers usable in Server Actions and Route Handlers.

### 1.3 The Mental Model

Think of Auth.js as a state machine wrapped around cookies.

1. A user initiates sign-in through a **provider**.
2. Auth.js performs the flow (OAuth redirect, credential check, or magic-link email).
3. On success, Auth.js establishes a **session** (a JWT in a cookie, or a DB row referenced by a cookie).
4. On every request, `auth()` reads and validates that cookie and returns a **Session** object (or `null`).
5. **Callbacks** let you customize what goes into the token and session at each step.
6. An optional **adapter** persists users, accounts, and sessions to your database.

```
Provider  ─▶  Auth.js core  ─▶  Callbacks  ─▶  Session (cookie)
                   │
                   ▼
               Adapter (optional DB persistence)
```

### 1.4 Key Vocabulary

- **Provider** — a source of identity (Google, GitHub, Credentials, Email).
- **Session strategy** — `"jwt"` (default) or `"database"`.
- **Adapter** — the bridge between Auth.js and your database.
- **Callback** — a hook (`jwt`, `session`, `signIn`, `redirect`, `authorized`) that runs during the auth lifecycle.
- **Account** — the link between a user and a specific provider, storing OAuth tokens.
- **Verification Token** — a short-lived token used for magic-link / email flows.

### 1.5 Why JWT Sessions Are the Default

When no adapter is configured, Auth.js uses the **JWT strategy**. The session lives entirely in an encrypted, signed cookie — no database round-trip is required to read it. This makes Auth.js trivial to deploy on serverless and edge platforms. Adding an adapter switches the default to the **database strategy** (covered in Chapter 5), which trades a little speed for server-side session control (e.g. instant revocation).

### 1.6 Where Auth.js Fits in Next.js

In the **App Router**, Auth.js is designed for React Server Components. The same `auth()` function works in:

- Server Components (read the session and render conditionally).
- Route Handlers (`app/api/.../route.ts`).
- Server Actions (call `signIn` / `signOut`).
- Middleware (`middleware.ts`, renamed to `proxy.ts` in Next.js 16) for route-wide protection.

Client Components use the `useSession` hook from `next-auth/react`, wrapped in a `<SessionProvider>`.

### Key Takeaways

- **Auth.js v5** is the rebrand of **NextAuth.js**; the Next.js package is still `next-auth`.
- Configuration is centralized in a root **`auth.ts`** that exports `handlers`, `auth`, `signIn`, and `signOut`.
- The universal **`auth()`** function reads the session everywhere on the server.
- The default **JWT** session needs no database; adding an **adapter** enables database sessions.
- Environment variables now use the **`AUTH_`** prefix and can be auto-inferred per provider.
