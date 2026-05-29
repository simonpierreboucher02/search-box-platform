# NextAuth.js (Auth.js)
## 10. Production Best Practices

Shipping Auth.js to production involves environment configuration, deployment-platform quirks, OAuth callback management, and operational concerns like session lifetime and error handling. This final chapter consolidates the practices that keep an Auth.js deployment secure and reliable.

### 10.1 Environment Variables for Production

Set these in your hosting platform's environment configuration (never in committed files):

```bash
# Required everywhere
AUTH_SECRET="<openssl rand -base64 33 output>"

# Required behind a proxy or on non-Vercel hosts
AUTH_TRUST_HOST=true

# Optional: canonical URL (auto-detected from headers in most cases)
AUTH_URL="https://app.example.com"

# Per-provider (auto-inferred)
AUTH_GOOGLE_ID="..."
AUTH_GOOGLE_SECRET="..."
```

### 10.2 trustHost and Proxies

By default Auth.js distrusts the `Host` header to prevent host-header injection. When running **behind a reverse proxy** (Nginx, a load balancer) or in **Docker**, you must opt in so Auth.js trusts `X-Forwarded-Host` / `X-Forwarded-Proto` to auto-detect the URL:

```ts
export const { handlers, auth } = NextAuth({
  trustHost: true, // or set AUTH_TRUST_HOST=true
  providers: [/* ... */],
})
```

On **Vercel**, host detection works automatically, so this is usually unnecessary there.

### 10.3 OAuth Callback URLs per Environment

Each environment needs its callback URL registered with the provider:

| Environment | Callback URL example |
|---|---|
| Local | `http://localhost:3000/api/auth/callback/google` |
| Preview | `https://pr-123.example.vercel.app/api/auth/callback/google` |
| Production | `https://app.example.com/api/auth/callback/google` |

Preview/branch deployments have changing URLs; either register wildcard-friendly providers, use a fixed preview alias, or restrict OAuth to production.

### 10.4 Session and Token Lifetime

Tune lifetimes to your risk profile:

```ts
session: {
  strategy: "jwt",
  maxAge: 60 * 60 * 24 * 30, // 30 days
  updateAge: 60 * 60 * 24,   // refresh daily
},
```

- Shorter `maxAge` reduces the window of a stolen token but increases re-auth friction.
- For high-security apps, prefer the **database strategy** so sessions can be revoked instantly.

### 10.5 Refresh Token Rotation

When you store an OAuth `access_token` to call provider APIs, it will expire. Implement rotation in the `jwt` callback using the stored `refresh_token`:

```ts
async jwt({ token, account }) {
  if (account) {
    token.accessToken = account.access_token
    token.refreshToken = account.refresh_token
    token.expiresAt = account.expires_at
  }
  // Still valid
  if (Date.now() < (token.expiresAt as number) * 1000) return token

  // Expired: refresh it
  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: process.env.AUTH_GOOGLE_ID!,
        client_secret: process.env.AUTH_GOOGLE_SECRET!,
        grant_type: "refresh_token",
        refresh_token: token.refreshToken as string,
      }),
    })
    const tokens = await res.json()
    if (!res.ok) throw tokens
    token.accessToken = tokens.access_token
    token.expiresAt = Math.floor(Date.now() / 1000 + tokens.expires_in)
    if (tokens.refresh_token) token.refreshToken = tokens.refresh_token
  } catch {
    token.error = "RefreshTokenError"
  }
  return token
}
```

Surface `token.error` in the session so the UI can prompt a re-login.

### 10.6 Custom Pages

Replace the default Auth.js UI with your own branded pages:

```ts
export const { handlers, auth } = NextAuth({
  pages: {
    signIn: "/login",
    error: "/auth/error",
    verifyRequest: "/auth/verify-request", // magic-link "check your email"
  },
  providers: [/* ... */],
})
```

### 10.7 Error Handling

Auth errors surface as query parameters on your error page and as thrown `AuthError` subclasses in Server Actions. Map common cases to friendly messages:

```ts
import { AuthError } from "next-auth"

try {
  await signIn("credentials", formData)
} catch (error) {
  if (error instanceof AuthError) {
    switch (error.type) {
      case "CredentialsSignin":
        return { error: "Invalid email or password." }
      default:
        return { error: "Something went wrong." }
    }
  }
  throw error // re-throw redirects
}
```

### 10.8 Edge vs Node Runtime

- Keep **adapters, `bcrypt`, and DB drivers** in `auth.ts` (Node runtime).
- Keep middleware importing only **`auth.config.ts`** (edge-safe).
- This split avoids "module not found" / runtime errors at the edge and prevents leaking Node-only secrets.

### 10.9 Migrating from v4 to v5

| v4 | v5 |
|---|---|
| `getServerSession(authOptions)` | `auth()` |
| `NEXTAUTH_SECRET` | `AUTH_SECRET` |
| `NEXTAUTH_URL` | `AUTH_URL` (often unneeded) |
| `authOptions` in route file | root `auth.ts` exporting `handlers` |
| `withAuth` middleware | `export { auth as middleware }` |

Run the official codemod where available and update environment variable names.

### 10.10 Production Checklist

- [ ] `AUTH_SECRET` is long, random, and set in the platform's env (not committed).
- [ ] `AUTH_TRUST_HOST=true` if behind a proxy / Docker / non-Vercel host.
- [ ] All OAuth callback URLs registered for prod (and preview) environments.
- [ ] `auth.config.ts` is edge-safe; adapter lives only in `auth.ts`.
- [ ] Session `maxAge` and strategy chosen deliberately.
- [ ] Refresh-token rotation implemented if calling provider APIs.
- [ ] Custom `pages` configured and branded.
- [ ] `AuthError` handled gracefully in sign-in flows.
- [ ] Every Route Handler and Server Action re-checks the session/role.
- [ ] HTTPS enforced; secure cookies confirmed in production.

### Key Takeaways

- Set a strong **`AUTH_SECRET`**, and **`AUTH_TRUST_HOST=true`** behind proxies or in Docker.
- Register **OAuth callback URLs** for every environment.
- Implement **refresh-token rotation** in the `jwt` callback when storing provider access tokens.
- Maintain the **edge/Node split** (`auth.config.ts` vs `auth.ts`) to avoid runtime errors.
- When migrating from v4, switch to **`auth()`**, rename env vars to **`AUTH_*`**, and centralize config in `auth.ts`.
