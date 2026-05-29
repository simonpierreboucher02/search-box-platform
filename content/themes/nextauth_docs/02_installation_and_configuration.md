# NextAuth.js (Auth.js)
## 2. Installation and Configuration

This chapter walks through a complete Auth.js v5 setup in a Next.js App Router project: installing the package, generating a secret, creating the root `auth.ts`, wiring the catch-all route handler, and adding the session provider for client components.

### 2.1 Installing the Package

Install the Next.js integration. With Auth.js v5 you only need the `next-auth@beta` / v5 package for the core flow; provider and adapter packages are added as needed.

```bash
npm install next-auth@beta
# or
pnpm add next-auth@beta
# or
yarn add next-auth@beta
```

> The `@beta` tag tracks the v5 release line. Pin an exact version in production once you have validated it.

### 2.2 Generating AUTH_SECRET

Auth.js requires a cryptographically random secret used to **encrypt JWTs and sign cookies**. The CLI generates one and writes it to your `.env`:

```bash
npx auth secret
```

This appends `AUTH_SECRET` to `.env.local`. You can also generate it manually:

```bash
openssl rand -base64 33
```

Add it to your environment file:

```bash
# .env.local
AUTH_SECRET="your-generated-secret-value"
```

### 2.3 The Root auth.ts File

Create `auth.ts` (or `src/auth.ts`) at the project root. This is the single source of truth for your auth configuration.

```ts
// auth.ts
import NextAuth from "next-auth"
import GitHub from "next-auth/providers/github"

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub],
})
```

Auth.js v5 **auto-infers** provider credentials from environment variables prefixed with `AUTH_`. For GitHub it expects:

```bash
# .env.local
AUTH_GITHUB_ID="your-client-id"
AUTH_GITHUB_SECRET="your-client-secret"
```

The naming convention is `AUTH_{PROVIDER}_{ID|SECRET}`, where `{PROVIDER}` is the uppercase form of the provider's `id`. Because of this, you usually do not pass `clientId`/`clientSecret` explicitly.

### 2.4 The Catch-All Route Handler

Auth.js needs HTTP endpoints to handle OAuth callbacks, sign-in, sign-out, CSRF tokens, and session reads. Re-export the generated `handlers` from a catch-all App Router route:

```ts
// app/api/auth/[...nextauth]/route.ts
import { handlers } from "@/auth"

export const { GET, POST } = handlers
```

This single line exposes all the routes under `/api/auth/*` (e.g. `/api/auth/signin`, `/api/auth/callback/github`, `/api/auth/session`).

### 2.5 Recommended File Structure

```
my-app/
├── auth.ts                              # NextAuth() call + exports
├── auth.config.ts                       # (optional) edge-safe config
├── middleware.ts                        # (or proxy.ts on Next.js 16+)
├── app/
│   ├── api/
│   │   └── auth/
│   │       └── [...nextauth]/
│   │           └── route.ts             # re-exports handlers
│   └── layout.tsx
└── .env.local
```

### 2.6 Splitting Config with auth.config.ts

Middleware runs on the **Edge runtime**, which cannot use Node-only code such as database adapters or `bcrypt`. The recommended pattern is to keep an edge-safe base config separate from the full config:

```ts
// auth.config.ts
import type { NextAuthConfig } from "next-auth"
import GitHub from "next-auth/providers/github"

export default {
  providers: [GitHub],
} satisfies NextAuthConfig
```

```ts
// auth.ts
import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"
import authConfig from "./auth.config"

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  ...authConfig,
})
```

Middleware then imports only the edge-safe portion:

```ts
// middleware.ts
import NextAuth from "next-auth"
import authConfig from "./auth.config"

export const { auth } = NextAuth(authConfig)
export default auth
```

### 2.7 Adding the SessionProvider (Client Components)

Server Components use `auth()` directly, but Client Components that call `useSession` need the React context provider:

```tsx
// app/providers.tsx
"use client"

import { SessionProvider } from "next-auth/react"

export function Providers({ children }: { children: React.ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>
}
```

```tsx
// app/layout.tsx
import { Providers } from "./providers"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
```

### 2.8 Reading the Session

Once configured, verify everything works:

```tsx
// app/page.tsx (Server Component)
import { auth } from "@/auth"

export default async function Home() {
  const session = await auth()
  return <pre>{JSON.stringify(session, null, 2)}</pre>
}
```

### 2.9 Environment Variable Reference

| Variable | Purpose |
|---|---|
| `AUTH_SECRET` | Required. Encrypts JWTs and signs cookies. |
| `AUTH_URL` | Optional. Canonical URL; auto-detected from headers in most cases. |
| `AUTH_TRUST_HOST` | Set to `true` behind a reverse proxy / non-Vercel host. |
| `AUTH_{PROVIDER}_ID` | OAuth client ID for a provider. |
| `AUTH_{PROVIDER}_SECRET` | OAuth client secret for a provider. |

### Key Takeaways

- Install with **`npm install next-auth@beta`** and generate a secret via **`npx auth secret`**.
- The root **`auth.ts`** calls `NextAuth()` and exports `handlers`, `auth`, `signIn`, `signOut`.
- The catch-all route **`app/api/auth/[...nextauth]/route.ts`** re-exports `handlers` as `GET`/`POST`.
- Split config into **`auth.config.ts`** so middleware stays edge-safe.
- Wrap client components in **`<SessionProvider>`**; use **`auth()`** on the server.
