# Supabase Auth
## 8. Server-Side Auth & SSR (Next.js)

Single-page apps store the session in `localStorage`, but server-rendered frameworks need the session available on the **server** — in Server Components, Route Handlers, Server Actions, and middleware. Supabase solves this with the **`@supabase/ssr`** package, which stores the session in **HTTP-only cookies** that travel with every request. This chapter implements the recommended Next.js (App Router) setup; the same patterns apply to SvelteKit, Remix, and other SSR frameworks.

### Why SSR Auth Is Different

Cookies, not `localStorage`, are the transport. A request to a Server Component arrives with the auth cookies; the server reads them to identify the user. But because **Server Components cannot write cookies**, expired tokens cannot be refreshed there — so **middleware** is responsible for refreshing tokens and writing the updated cookies on every request.

> The legacy `@supabase/auth-helpers-nextjs` package is **deprecated**. Use `@supabase/ssr`. `createServerClient` runs on the server; `createBrowserClient` runs in the client.

### Installation

```bash
npm install @supabase/ssr @supabase/supabase-js
```

### The Browser Client

For Client Components, create a singleton-style browser client:

```ts
// utils/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

### The Server Client

For Server Components, Route Handlers, and Server Actions. It bridges Supabase's session to Next.js cookies via `getAll` / `setAll`:

```ts
// utils/supabase/server.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Called from a Server Component — safe to ignore;
            // middleware will refresh the session instead.
          }
        },
      },
    }
  )
}
```

### The Middleware — Token Refresh

Middleware runs on every matched request and is where token refresh happens. It must:

1. Refresh the expired access token by calling **`supabase.auth.getUser()`**.
2. Pass the refreshed token to Server Components via `request.cookies.set`.
3. Pass the refreshed token to the browser via `response.cookies.set`.

```ts
// utils/supabase/middleware.ts
import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // IMPORTANT: do not run code between createServerClient and getUser().
  // getUser() revalidates the token and triggers refresh + cookie writes.
  const { data: { user } } = await supabase.auth.getUser()

  // Optional: redirect unauthenticated users away from protected routes
  if (!user && !request.nextUrl.pathname.startsWith('/login')) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
```

```ts
// middleware.ts (project root)
import { type NextRequest } from 'next/server'
import { updateSession } from '@/utils/supabase/middleware'

export async function middleware(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
```

### Reading the User in a Server Component

```tsx
// app/dashboard/page.tsx
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export default async function Dashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()  // verified!

  if (!user) redirect('/login')

  return <h1>Welcome, {user.email}</h1>
}
```

> **Always use `getUser()` on the server, never `getSession()`.** `getUser()` revalidates the token against the Auth server (or via JWKS); `getSession()` trusts the cookie blindly and could accept a forged session.

### Sign-in via a Server Action

```ts
// app/login/actions.ts
'use server'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export async function login(formData: FormData) {
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  })
  if (error) redirect('/login?error=' + encodeURIComponent(error.message))
  redirect('/dashboard')
}
```

### The OAuth / Magic-Link Callback Route

For SSR, the PKCE `code` is exchanged in a **Route Handler**, which can write cookies:

```ts
// app/auth/callback/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/dashboard'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(`${origin}${next}`)
  }
  return NextResponse.redirect(`${origin}/auth/auth-code-error`)
}
```

### Querying Data with RLS Server-Side

The server client carries the user's JWT, so RLS applies exactly as on the client:

```tsx
const supabase = await createClient()
const { data: todos } = await supabase
  .from('todos')
  .select('*')              // RLS limits this to the user's own rows
  .order('inserted_at', { ascending: false })
```

### Cookie & Security Notes

- Session cookies are **HTTP-only**, so JavaScript cannot read them — mitigating XSS token theft.
- The middleware `matcher` should exclude static assets to avoid needless refreshes.
- Keep the **service_role** key out of any client-rendered code path; SSR runs server code, but Server Components can still leak values into the client bundle if imported there.
- For the **Pages Router** or other frameworks, the same `getAll`/`setAll` cookie adapter pattern applies — only the cookie API differs.

### Key Takeaways

- Use **`@supabase/ssr`** (not the deprecated auth-helpers); `createServerClient` for server, `createBrowserClient` for client.
- Sessions live in **HTTP-only cookies**; **middleware refreshes tokens** because Server Components can't write cookies.
- In middleware, call **`getUser()`** right after creating the client and do nothing in between, so refresh + cookie writes happen.
- **Always verify with `getUser()` server-side**; never trust `getSession()` in middleware or Server Components.
- Exchange the OAuth/magic-link **`code` in a Route Handler** (`exchangeCodeForSession`), which can persist cookies.
