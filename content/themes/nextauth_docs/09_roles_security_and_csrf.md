# NextAuth.js (Auth.js)
## 9. Roles, Security and CSRF

Auth.js handles the hard cryptographic parts of authentication, but a secure application still depends on how you implement authorization and how you configure the surrounding environment. This chapter covers role-based access control (RBAC), the built-in security features, CSRF protection, and the cookie model.

### 9.1 Authentication vs Authorization

- **Authentication** — proving *who* a user is (handled by Auth.js).
- **Authorization** — deciding *what* they can do (your responsibility).

Auth.js gives you a trustworthy session; RBAC is built on top of it.

### 9.2 Implementing Role-Based Access Control

Store a `role` on the user, persist it through the token (Chapter 7), and check it at every protected boundary.

**Step 1 — assign a default role** (provider `profile` or adapter `createUser` / DB default):

```ts
GitHub({
  profile(profile) {
    return {
      id: profile.id.toString(),
      name: profile.name,
      email: profile.email,
      image: profile.avatar_url,
      role: "user",
    }
  },
})
```

**Step 2 — propagate it** through `jwt` and `session` callbacks (see Chapter 7).

**Step 3 — enforce it** with a reusable helper:

```ts
// lib/auth-guards.ts
import { auth } from "@/auth"

export async function requireRole(role: "user" | "admin" | "editor") {
  const session = await auth()
  if (!session?.user) throw new Error("Unauthorized")
  if (session.user.role !== role) throw new Error("Forbidden")
  return session
}
```

```ts
// usage in a Server Action
"use server"
import { requireRole } from "@/lib/auth-guards"

export async function banUser(id: string) {
  await requireRole("admin")
  // ...
}
```

### 9.3 Built-In Security Features

Auth.js ships secure defaults out of the box:

| Feature | Protection |
|---|---|
| **Signed/encrypted JWT** | Token integrity and confidentiality (JWE + JWS) |
| **CSRF token** | Protects every sign-in / sign-out POST |
| **`HttpOnly` cookies** | Blocks JavaScript (XSS) from reading session cookies |
| **`Secure` cookies** | Cookies only sent over HTTPS in production |
| **`SameSite=Lax`** | Mitigates cross-site request forgery |
| **PKCE** | Authorization-code flow hardening for OAuth |
| **State / nonce** | Prevents OAuth CSRF and replay |

### 9.4 CSRF Protection in Detail

Cross-Site Request Forgery tricks a logged-in user's browser into submitting unwanted requests. Auth.js includes **built-in CSRF protection** using the double-submit-cookie pattern: a CSRF token is issued and validated on every state-changing auth request (sign-in, sign-out).

You normally do nothing — it just works. If you integrate Auth.js into a framework that already provides CSRF protection, you can opt out:

```ts
import { skipCSRFCheck } from "@auth/core"

export const { handlers, auth } = NextAuth({
  skipCSRFCheck, // only when another layer enforces CSRF
  providers: [/* ... */],
})
```

> Do not disable CSRF without an alternative protection layer.

### 9.5 The Cookie Model

Auth.js sets several cookies depending on configuration. In production, secure cookies are prefixed with `__Secure-` / `__Host-`:

| Cookie | Purpose |
|---|---|
| `authjs.session-token` (or `__Secure-`) | The session JWT or session ID |
| `authjs.csrf-token` | CSRF protection token |
| `authjs.callback-url` | Where to return after auth |
| `authjs.pkce.code_verifier` | PKCE verifier during OAuth |
| `authjs.state` | OAuth state parameter |

You can customize cookie names/options via the `cookies` config, but the defaults are secure.

### 9.6 The AUTH_SECRET

`AUTH_SECRET` is the master key that encrypts JWTs and signs cookies. It must be **cryptographically random and long**:

```bash
openssl rand -base64 33
```

- Never commit it to source control.
- A weak/short value (e.g. `"my-secret"`) is invalid for production.
- Rotating it invalidates all existing sessions/tokens.

Auth.js also supports **secret rotation** by passing an array — the first entry signs new tokens while older entries still verify existing ones:

```ts
NextAuth({ secret: [process.env.AUTH_SECRET_CURRENT!, process.env.AUTH_SECRET_PREVIOUS!] })
```

### 9.7 Additional Hardening

- **Validate `email_verified`** in the `signIn` callback for OAuth providers.
- **Rate-limit** Credentials sign-in to slow brute-force attacks.
- **Hash passwords** with bcrypt/argon2; never store plaintext.
- **Verify mutations server-side** — middleware alone does not protect Route Handlers.
- **Scope OAuth requests** to the minimum permissions needed.
- **Keep the adapter out of the edge** runtime to avoid leaking Node secrets into middleware.

### 9.8 Don't Trust the Client

The single most important rule: every authorization decision must happen on the server. A `role` check in a client component is for UX only and can be bypassed. Re-check the session and role inside the Server Action, Route Handler, or Server Component that actually performs the work.

### Key Takeaways

- Auth.js handles **authentication**; **authorization** (RBAC) is yours to implement and enforce server-side.
- Store `role` on the user and propagate it through the `jwt`/`session` callbacks; gate with a `requireRole` helper.
- **CSRF protection is built in** (double-submit cookie); only disable it with `skipCSRFCheck` if another layer covers it.
- Session cookies are **`HttpOnly`, `Secure`, `SameSite`**, and tokens are signed/encrypted by default.
- **`AUTH_SECRET`** must be long and random; supports rotation via an array of secrets.
