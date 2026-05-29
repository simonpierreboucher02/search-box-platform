# NextAuth.js (Auth.js)
## 7. Callbacks, JWT and Session Customization

**Callbacks** are the extension points of Auth.js. They are async functions that run at key moments in the auth lifecycle, letting you control what data ends up in the token and session, who is allowed to sign in, and where users are redirected. This chapter covers each callback and the standard pattern for adding custom fields.

### 7.1 The Callback Lifecycle

```
signIn  ─▶  jwt  ─▶  session
   │                    │
   ▼                    ▼
allow/deny         exposed to client
```

| Callback | When it runs | Purpose |
|---|---|---|
| `signIn` | After provider verification | Allow or deny the sign-in |
| `jwt` | On token creation and update (JWT strategy) | Shape the token |
| `session` | Whenever the session is read | Shape the client-facing session |
| `redirect` | On redirects after sign-in/out | Control redirect targets |
| `authorized` | In middleware | Gate routes (see Chapter 8) |

### 7.2 The signIn Callback

Return `true` to allow, `false` to deny. Use it to enforce verified emails, allowlists, or ban checks:

```ts
callbacks: {
  async signIn({ user, account, profile }) {
    if (account?.provider === "google" && !profile?.email_verified) {
      return false
    }
    const banned = await isBanned(user.email)
    return !banned
  },
}
```

### 7.3 The jwt Callback

The `jwt` callback runs whenever a JWT is **created** (at sign-in) or **updated** (when the session is accessed). Whatever you return is encrypted into the token and forwarded to the `session` callback.

> Important: the `user` argument is only present on the **first** call (sign-in). On later calls only `token` is available, so persist data onto `token` the first time.

```ts
callbacks: {
  async jwt({ token, user, account }) {
    // First sign-in: copy fields from the user object
    if (user) {
      token.id = user.id
      token.role = user.role
    }
    // Persist the provider access token if you need it later
    if (account) {
      token.accessToken = account.access_token
    }
    return token
  },
}
```

### 7.4 The session Callback

Data added to the token is **not automatically exposed** to the client. You must explicitly forward it in the `session` callback:

```ts
callbacks: {
  async session({ session, token }) {
    // JWT strategy: read from token
    if (token) {
      session.user.id = token.id as string
      session.user.role = token.role as string
    }
    return session
  },
}
```

> With the **database** strategy the `session` callback receives a `user` argument (the DB user) instead of `token`:

```ts
async session({ session, user }) {
  session.user.id = user.id
  session.user.role = (user as any).role
  return session
}
```

### 7.5 The redirect Callback

Control where users land after auth actions. Returning a relative or same-origin URL is allowed; anything else falls back to the base URL:

```ts
callbacks: {
  async redirect({ url, baseUrl }) {
    if (url.startsWith("/")) return `${baseUrl}${url}`
    if (new URL(url).origin === baseUrl) return url
    return baseUrl
  },
}
```

### 7.6 TypeScript: Augmenting the Types

Adding custom fields like `role` requires telling TypeScript about them via module augmentation. Create `types/next-auth.d.ts`:

```ts
import { DefaultSession } from "next-auth"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      role: string
    } & DefaultSession["user"]
  }

  interface User {
    role: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    role: string
  }
}
```

Now `session.user.role` and `token.role` are fully typed everywhere.

### 7.7 Full End-to-End Example

```ts
// auth.ts
import NextAuth from "next-auth"
import Google from "next-auth/providers/google"

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  session: { strategy: "jwt" },
  callbacks: {
    async signIn({ profile }) {
      return Boolean(profile?.email_verified)
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id!
        token.role = (user as any).role ?? "user"
      }
      return token
    },
    async session({ session, token }) {
      session.user.id = token.id as string
      session.user.role = token.role as string
      return session
    },
  },
})
```

### 7.8 Updating the Session Client-Side

The `useSession` hook returns an `update` function to refresh the session after a change (e.g. a role upgrade), which re-invokes the `jwt` callback with a `trigger: "update"` flag:

```tsx
const { update } = useSession()
await update({ role: "admin" })
```

```ts
async jwt({ token, trigger, session }) {
  if (trigger === "update" && session?.role) {
    token.role = session.role
  }
  return token
}
```

### 7.9 Common Pitfalls

- Forgetting to forward token data in the `session` callback — the field exists on the token but never reaches the client.
- Reading `user` on every `jwt` call — it is only present at sign-in.
- Mixing up `token` (JWT strategy) vs `user` (database strategy) in the `session` callback.

### Key Takeaways

- Callbacks run in order: **`signIn` → `jwt` → `session`** (plus `redirect`).
- The **`jwt`** callback shapes the token; `user` is only available at first sign-in.
- Data must be **explicitly forwarded** from `jwt` to `session` to reach the client.
- In the **database** strategy, the `session` callback gets `user`, not `token`.
- Use **module augmentation** in `next-auth.d.ts` to type custom fields like `role`.
