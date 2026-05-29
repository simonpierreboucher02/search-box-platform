# NextAuth.js (Auth.js)
## 4. Credentials and Email / Magic-Link Providers

Beyond OAuth, Auth.js supports two important non-social flows: the **Credentials** provider (your own username/password logic) and **Email** providers that send passwordless **magic links**. This chapter covers both, including their constraints and security considerations.

### 4.1 The Credentials Provider

The Credentials provider lets you authenticate users against your own backend — a database table, an external API, an LDAP server, etc. Auth.js does not hash passwords or manage users for you here; **you own the verification logic**.

```ts
// auth.ts
import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"
import { getUserByEmail } from "@/lib/users"
import bcrypt from "bcryptjs"

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const user = await getUserByEmail(credentials.email as string)
        if (!user || !user.passwordHash) return null

        const valid = await bcrypt.compare(
          credentials.password as string,
          user.passwordHash,
        )
        if (!valid) return null

        // Returned object becomes the token/session user
        return { id: user.id, email: user.email, name: user.name, role: user.role }
      },
    }),
  ],
})
```

Key rules for `authorize`:

- Return a **user object** on success, or **`null`** on failure.
- Throwing an error or returning `null` rejects the sign-in.
- The returned object flows into the `jwt` callback.

### 4.2 Important Constraints of Credentials

- The Credentials provider **only works with the JWT session strategy**, even when an adapter is configured. It does not create persistent database sessions through the adapter.
- `bcrypt`/`argon2` are Node-only and **cannot run on the Edge runtime**, so keep your `authorize` logic in `auth.ts` (Node) and out of edge middleware.
- You are responsible for rate limiting, account lockout, and password hashing.

### 4.3 Calling Credentials Sign-In

From a Server Action:

```ts
"use server"

import { signIn } from "@/auth"
import { AuthError } from "next-auth"

export async function login(formData: FormData) {
  try {
    await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/dashboard",
    })
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Invalid credentials" }
    }
    throw error // re-throw redirect errors
  }
}
```

> Note: a successful `signIn` with `redirectTo` throws a special redirect error internally — always re-throw non-`AuthError` errors so Next.js can perform the redirect.

### 4.4 Email Providers (Magic Links)

Email providers implement **passwordless** sign-in. The user enters their email, receives a one-time link containing a **verification token**, and clicking it signs them in. By default the token is valid for **24 hours**.

A **database adapter is required** for email providers, because verification tokens must be persisted.

### 4.5 Nodemailer (SMTP)

Install Nodemailer and configure SMTP credentials:

```bash
npm install nodemailer
```

```ts
// auth.ts
import NextAuth from "next-auth"
import Nodemailer from "next-auth/providers/nodemailer"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    Nodemailer({
      server: {
        host: process.env.EMAIL_SERVER_HOST,
        port: Number(process.env.EMAIL_SERVER_PORT),
        auth: {
          user: process.env.EMAIL_SERVER_USER,
          pass: process.env.EMAIL_SERVER_PASSWORD,
        },
      },
      from: process.env.EMAIL_FROM,
    }),
  ],
})
```

### 4.6 Resend

Resend is a popular HTTP email API that works on the Edge. Generate an API key and store it as `AUTH_RESEND_KEY`:

```bash
# .env.local
AUTH_RESEND_KEY="re_xxxxxxxx"
```

```ts
import Resend from "next-auth/providers/resend"

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers: [
    Resend({
      from: "no-reply@yourdomain.com",
    }),
  ],
})
```

Trigger it like any provider:

```ts
await signIn("resend", { email: "user@example.com" })
// or for Nodemailer:
await signIn("nodemailer", { email: "user@example.com" })
```

### 4.7 Customizing the Magic-Link Email

Override `sendVerificationRequest` to control the email template, or `generateVerificationToken` to change the token:

```ts
Resend({
  from: "no-reply@yourdomain.com",
  async sendVerificationRequest({ identifier: email, url, provider }) {
    // send a fully custom HTML email via your own logic
  },
})
```

### 4.8 Choosing Between Flows

| Flow | DB required? | Session strategy | Best for |
|---|---|---|---|
| OAuth | Optional | JWT or database | Social login, SSO |
| Credentials | No (you manage users) | JWT only | Legacy / custom backends |
| Email (magic link) | **Yes** | Database | Passwordless UX |

### Key Takeaways

- The **Credentials** provider runs your own `authorize` logic and works **only with JWT sessions**.
- Always **hash passwords** (e.g. bcrypt) and keep that logic in the Node runtime, not edge middleware.
- **Email providers** send magic links and **require a database adapter** to store verification tokens.
- Tokens default to a **24-hour** lifetime; customize via `generateVerificationToken`.
- **Resend** is edge-friendly; **Nodemailer** uses SMTP. Customize emails with `sendVerificationRequest`.
