# NextAuth.js (Auth.js)
## 3. OAuth Providers

OAuth providers are the most common way to authenticate with Auth.js. A user clicks "Sign in with Google", is redirected to the provider, grants consent, and is sent back with an authorization code that Auth.js exchanges for tokens. This chapter shows how to register apps, configure providers, and customize scopes and profiles.

### 3.1 How the OAuth Flow Works

1. The user hits `signIn("google")`, which redirects to Google's authorization endpoint.
2. Google authenticates the user and asks for consent.
3. Google redirects back to your **callback URL**: `[origin]/api/auth/callback/[provider]`.
4. Auth.js exchanges the authorization code for an `access_token` (and often an `id_token`).
5. Auth.js reads the user profile, runs callbacks, and establishes a session.

The callback URL pattern is fixed and must be registered with the provider exactly:

```
https://example.com/api/auth/callback/google
http://localhost:3000/api/auth/callback/github   # development
```

### 3.2 Configuring the GitHub Provider

Register an **OAuth App** at GitHub → Settings → Developer settings → OAuth Apps. Set the callback URL, then store the credentials:

```bash
# .env.local
AUTH_GITHUB_ID="Iv1.xxxxxxxxxxxx"
AUTH_GITHUB_SECRET="xxxxxxxxxxxxxxxxxxxxxxxx"
```

Because of auto-inference, the config is minimal:

```ts
// auth.ts
import NextAuth from "next-auth"
import GitHub from "next-auth/providers/github"

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub],
})
```

### 3.3 Configuring the Google Provider

Create an OAuth 2.0 Client ID in the Google Cloud Console (APIs & Services → Credentials). Add the authorized redirect URI. Then:

```bash
# .env.local
AUTH_GOOGLE_ID="xxxx.apps.googleusercontent.com"
AUTH_GOOGLE_SECRET="GOCSPX-xxxxxxxx"
```

```ts
import Google from "next-auth/providers/google"

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
})
```

To always receive a **refresh token** (needed for long-lived offline access), request offline access and force the consent prompt:

```ts
Google({
  authorization: {
    params: {
      prompt: "consent",
      access_type: "offline",
      response_type: "code",
    },
  },
})
```

### 3.4 Multiple Providers

Providers are just an array — add as many as you need:

```ts
import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import GitHub from "next-auth/providers/github"
import Discord from "next-auth/providers/discord"

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google, GitHub, Discord],
})
```

### 3.5 Triggering Sign-In and Sign-Out

**Server Action** approach (recommended in the App Router):

```tsx
// components/sign-in.tsx
import { signIn } from "@/auth"

export function SignIn() {
  return (
    <form
      action={async () => {
        "use server"
        await signIn("google")
      }}
    >
      <button type="submit">Sign in with Google</button>
    </form>
  )
}
```

```tsx
// components/sign-out.tsx
import { signOut } from "@/auth"

export function SignOut() {
  return (
    <form
      action={async () => {
        "use server"
        await signOut()
      }}
    >
      <button type="submit">Sign out</button>
    </form>
  )
}
```

You can also pass a `redirectTo` option:

```ts
await signIn("github", { redirectTo: "/dashboard" })
```

### 3.6 Requesting Additional Scopes

Override `authorization.params.scope` to request extra permissions:

```ts
GitHub({
  authorization: { params: { scope: "read:user user:email repo" } },
})
```

### 3.7 Customizing the Profile

Use the `profile` callback on the provider to map the provider's user object to Auth.js's user shape. This is where you can attach a default role or normalize fields:

```ts
GitHub({
  profile(profile) {
    return {
      id: profile.id.toString(),
      name: profile.name ?? profile.login,
      email: profile.email,
      image: profile.avatar_url,
      role: "user", // custom field
    }
  },
})
```

### 3.8 Generic OAuth and OIDC Providers

If a service is not built in, configure a custom provider with explicit endpoints:

```ts
{
  id: "my-provider",
  name: "My Provider",
  type: "oidc",
  issuer: "https://auth.example.com",
  clientId: process.env.AUTH_MYPROVIDER_ID,
  clientSecret: process.env.AUTH_MYPROVIDER_SECRET,
}
```

For OIDC providers with a discovery document, Auth.js can auto-configure the endpoints from the `issuer`.

### 3.9 Common Built-In Providers

| Provider | Import path | Env ID | Env Secret |
|---|---|---|---|
| Google | `next-auth/providers/google` | `AUTH_GOOGLE_ID` | `AUTH_GOOGLE_SECRET` |
| GitHub | `next-auth/providers/github` | `AUTH_GITHUB_ID` | `AUTH_GITHUB_SECRET` |
| Discord | `next-auth/providers/discord` | `AUTH_DISCORD_ID` | `AUTH_DISCORD_SECRET` |
| Microsoft Entra ID | `next-auth/providers/microsoft-entra-id` | `AUTH_MICROSOFT_ENTRA_ID_ID` | `AUTH_MICROSOFT_ENTRA_ID_SECRET` |
| Apple | `next-auth/providers/apple` | `AUTH_APPLE_ID` | `AUTH_APPLE_SECRET` |

### Key Takeaways

- The OAuth callback URL is always **`/api/auth/callback/[provider]`** — register it exactly.
- Credentials are **auto-inferred** from `AUTH_{PROVIDER}_ID` / `AUTH_{PROVIDER}_SECRET`.
- Trigger sign-in with **`signIn("provider")`** inside a Server Action.
- Use **`authorization.params`** to request scopes, offline access, or a forced consent prompt.
- The provider **`profile`** callback maps and enriches the incoming user object.
