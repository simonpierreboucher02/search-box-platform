# Clerk
## 2. Setup and API Keys

Before writing any auth code you need a **Clerk application**, your **API keys**, and the SDK installed. This document walks through creating an instance, understanding the key types, configuring environment variables, and verifying the install — for a **Next.js App Router** project.

### Creating a Clerk Application

1. Sign up at the Clerk Dashboard and create a new **application**.
2. Choose the sign-in options you want (email, phone, username, Google, GitHub, etc.). These can be changed later.
3. Clerk provisions a **development instance** automatically. A separate **production instance** is created when you deploy to a production domain.

Each instance has its own keys. Development keys use `_test_` prefixes and target Clerk's shared development domain; production keys use `_live_` prefixes and require a verified domain.

### Understanding the Keys

Clerk uses two primary keys plus, optionally, a JWT public key and a webhook signing secret.

| Key | Prefix | Visibility | Used for |
|-----|--------|------------|----------|
| **Publishable key** | `pk_test_` / `pk_live_` | Public (browser) | Initializing the frontend SDK |
| **Secret key** | `sk_test_` / `sk_live_` | Private (server only) | Calling the Backend API, verifying requests |
| **JWT public key** (PEM) | `-----BEGIN PUBLIC KEY-----` | Public | Networkless token verification at the edge |
| **Webhook signing secret** | `whsec_` | Private (server only) | Verifying inbound webhooks |

> **Security rule:** The secret key and webhook signing secret must never appear in client-side code, in `NEXT_PUBLIC_*` variables, or in your git history. Only the publishable key and JWT public key are safe to expose.

### Installing the SDK

For a Next.js project:

```bash
npm install @clerk/nextjs
# or
pnpm add @clerk/nextjs
# or
yarn add @clerk/nextjs
```

For a plain React (Vite) project use `@clerk/clerk-react`; for a framework-agnostic backend use `@clerk/backend`.

### Configuring Environment Variables

Create a `.env.local` file at the project root. The `NEXT_PUBLIC_` prefix exposes the publishable key to the browser bundle; the secret key has no prefix and stays server-side.

```bash
# .env.local
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxxxxxxxxxxxxxxxxxxxxxxx
CLERK_SECRET_KEY=sk_test_REPLACE_WITH_YOUR_KEY
```

Optional but recommended variables let you control redirect behavior and where the sign-in/sign-up pages live:

```bash
# Where Clerk's components redirect for auth
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up

# Where to send users after auth (fallbacks if no redirect_url is present)
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/dashboard
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/onboarding
```

Add `.env.local` to `.gitignore` (Next.js does this by default) so secrets never get committed.

### Wrapping the App with ClerkProvider

The `<ClerkProvider>` context provider must wrap your application so that hooks and components have access to session state. In the App Router, this lives in the **root layout**.

```tsx
// app/layout.tsx
import { ClerkProvider } from '@clerk/nextjs'

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body>{children}</body>
      </html>
    </ClerkProvider>
  )
}
```

`<ClerkProvider>` automatically reads `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` from the environment, so you usually do not pass it explicitly. You can override props such as `appearance` or `publishableKey` if needed.

### Adding the Middleware

Clerk needs middleware to attach auth context to requests. Create `middleware.ts` at the project root (or inside `src/`). At minimum:

```ts
// middleware.ts
import { clerkMiddleware } from '@clerk/nextjs/server'

export default clerkMiddleware()

export const config = {
  matcher: [
    // Skip Next.js internals and all static files
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
}
```

By default `clerkMiddleware()` does **not** protect any route — it only makes auth state available. Route protection is configured explicitly (covered in documents 04 and 06).

### Verifying the Install

Add a quick test to your home page to confirm everything is wired:

```tsx
// app/page.tsx
import { SignedIn, SignedOut, SignInButton, UserButton } from '@clerk/nextjs'

export default function Home() {
  return (
    <header>
      <SignedOut>
        <SignInButton />
      </SignedOut>
      <SignedIn>
        <UserButton />
      </SignedIn>
    </header>
  )
}
```

Run `npm run dev`. You should see a sign-in button when logged out and a user avatar when logged in. If the components throw, the most common causes are a missing `<ClerkProvider>`, an absent `middleware.ts`, or a mistyped key.

### Development vs Production Keys

| | Development | Production |
|---|-------------|------------|
| Key prefix | `pk_test_`, `sk_test_` | `pk_live_`, `sk_live_` |
| Domain | Clerk dev domain | Your verified domain |
| Email/SMS | Test/template mode | Real delivery |
| Bot protection | Relaxed | Enforced |

Always swap to `_live_` keys (set as production environment variables in your host) before going live. See document 10 for the full production checklist.

### Key Takeaways

- Create a Clerk app to get a **development instance**; a **production instance** is provisioned at deploy time.
- The **publishable key** is public; the **secret key** and **webhook signing secret** are server-only and must never be exposed.
- Install `@clerk/nextjs`, set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` in `.env.local`.
- Wrap the root layout in `<ClerkProvider>` and add `middleware.ts` with `clerkMiddleware()`.
- `clerkMiddleware()` provides auth context but protects nothing by default — protection is opt-in.
