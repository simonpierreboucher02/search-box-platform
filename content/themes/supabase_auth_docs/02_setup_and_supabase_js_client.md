# Supabase Auth
## 2. Setup & the supabase-js Client

Before authenticating users you must create a Supabase project, collect your project URL and API keys, and initialise the **`supabase-js`** client. This chapter covers installation, configuration, and the auth-related client options you will rely on throughout the rest of the guide. All examples use **supabase-js v2**, the current major version, which ships a rebuilt, fully async Auth library.

### Creating a Project & Finding Your Keys

In the Supabase dashboard create a project, then open **Project Settings → API**. You need:

| Value | Where it is used | Secret? |
|-------|------------------|---------|
| **Project URL** | `https://<project-ref>.supabase.co` | No |
| **`anon` / publishable key** | Browser & mobile clients | No (public) |
| **`service_role` / secret key** | Server-side admin code only | **Yes** |

Store these in environment variables. A leading `NEXT_PUBLIC_` / `VITE_` / `EXPO_PUBLIC_` prefix exposes a value to the client bundle — apply it only to the URL and anon key, never the service role key.

```bash
# .env.local
NEXT_PUBLIC_SUPABASE_URL=https://abcdefgh.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...   # safe to expose
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...        # server only, never exposed
```

### Installing supabase-js

```bash
npm install @supabase/supabase-js
```

For server-side rendering frameworks (Next.js, SvelteKit, Remix) you will also install the cookie-aware helper package, covered in chapter 8:

```bash
npm install @supabase/ssr
```

> The older `@supabase/auth-helpers-*` packages are **deprecated**. All new work should use `@supabase/ssr`.

### Initialising the Client

```ts
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
```

The single `createClient` call returns a client whose `.auth` namespace exposes every authentication method (`signUp`, `signInWithPassword`, `signInWithOAuth`, `signOut`, `getUser`, …) and whose query builder (`.from()`, `.rpc()`, `.storage`) automatically attaches the current session's JWT.

### Auth Client Configuration Options

The third argument to `createClient` accepts an `auth` configuration object. The defaults are tuned for single-page browser apps; you will override them for server, mobile, and SSR contexts.

```ts
const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,   // refresh the JWT before it expires
    persistSession: true,     // store the session across reloads
    detectSessionInUrl: true, // parse OAuth/magic-link tokens from the URL
    flowType: 'pkce',         // recommended; 'implicit' is legacy
    storage: undefined,       // custom storage (e.g. AsyncStorage on RN)
    storageKey: 'sb-auth',    // localStorage key for the persisted session
  },
})
```

| Option | Default | Purpose |
|--------|---------|---------|
| `autoRefreshToken` | `true` | Automatically exchanges the refresh token before the access token expires. |
| `persistSession` | `true` | Persists the session to `storage` (localStorage in browsers). |
| `detectSessionInUrl` | `true` | Reads tokens from redirect URLs after OAuth / magic links. |
| `flowType` | `'pkce'` | PKCE is the secure default for the OAuth/magic-link flow. |
| `storage` | `localStorage` | Pluggable storage backend. |

### PKCE vs. Implicit Flow

**PKCE** (Proof Key for Code Exchange) is the recommended `flowType`. The client generates a code verifier, the provider returns a one-time `code` in the redirect URL, and the client exchanges it for a session via `exchangeCodeForSession`. This is more secure than the legacy **implicit** flow (which puts tokens directly in the URL fragment) and is required for server-side auth.

```ts
// After an OAuth or magic-link redirect lands on your callback route:
const { data, error } = await supabase.auth.exchangeCodeForSession(
  window.location.href
)
```

### A Server-Side Admin Client

For privileged operations (chapter 9) create a separate client with the service role key. Disable session persistence and auto-refresh because there is no end-user session to maintain.

```ts
import { createClient } from '@supabase/supabase-js'

export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!, // never ship to the client
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
)
```

### Listening for Auth State Changes

`onAuthStateChange` is the cornerstone of reactive UIs. It fires whenever the session changes and lets you update state, redirect, or sync cookies.

```ts
const { data: { subscription } } = supabase.auth.onAuthStateChange(
  (event, session) => {
    switch (event) {
      case 'INITIAL_SESSION': /* hydrate from storage */ break
      case 'SIGNED_IN':       /* user logged in */ break
      case 'SIGNED_OUT':      /* clear app state */ break
      case 'TOKEN_REFRESHED': /* new access token */ break
      case 'USER_UPDATED':    /* email/metadata changed */ break
      case 'PASSWORD_RECOVERY': /* show reset form */ break
    }
    console.log('Auth event:', event, session?.user?.id)
  }
)

// Always clean up the subscription
subscription.unsubscribe()
```

> **Important:** do not call other `supabase.auth.*` methods *inside* the callback synchronously — defer them with `setTimeout(() => {...}, 0)` to avoid deadlocks, because the callback runs while the auth lock is held.

### React Example: A Minimal Session Hook

```tsx
import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import type { Session } from '@supabase/supabase-js'

export function useSession() {
  const [session, setSession] = useState<Session | null>(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session)
    )
    return () => subscription.unsubscribe()
  }, [])

  return session
}
```

### Verifying the Setup

A quick smoke test that the client is wired correctly:

```ts
const { data, error } = await supabase.auth.getSession()
if (error) console.error('Auth not reachable:', error.message)
else console.log('Current session:', data.session) // null if not signed in
```

### Key Takeaways

- Use **supabase-js v2** and a single `createClient` call; the `.auth` namespace holds every auth method.
- Expose only the **URL and anon key** to clients; keep the **service_role key** server-side.
- Configure `auth` options per environment — defaults suit browsers, but servers should disable `persistSession` and `autoRefreshToken`.
- Prefer the **PKCE flow** (`flowType: 'pkce'`) for OAuth and magic links.
- **`onAuthStateChange`** drives reactive UIs; clean up the subscription and avoid synchronous auth calls inside the callback.
