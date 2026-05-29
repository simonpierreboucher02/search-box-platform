# Supabase Auth
## 4. OAuth Social Providers

OAuth social login lets users sign in with an account they already have — Google, GitHub, Apple, Discord, and many more. Supabase Auth supports a large catalogue of providers and handles the entire authorization-code exchange for you. This chapter covers configuring providers, the redirect flow, requesting scopes, retrieving provider tokens, and the newer native/ID-token flows.

### How the OAuth Flow Works

```
1. User clicks "Sign in with Google"
2. supabase.auth.signInWithOAuth({ provider: 'google' })
3. Browser redirects → Supabase Auth → Google consent screen
4. User approves → Google redirects to Supabase callback
5. Supabase exchanges the auth code for provider tokens
6. Supabase redirects back to YOUR redirectTo URL with a `code`
7. Client exchanges code → Supabase session (PKCE)
```

The provider's **callback URL** that you register in the provider's console always points at Supabase, not your app:

```
https://<project-ref>.supabase.co/auth/v1/callback
```

### Configuring a Provider (Google example)

1. In the **Google Cloud Console**, create an **OAuth 2.0 Client ID** of type *Web application*.
2. Add the Supabase callback URL above under **Authorized redirect URIs**.
3. Copy the **Client ID** and **Client Secret**.
4. In the Supabase dashboard, **Authentication → Providers → Google**, paste them and enable the provider.

GitHub follows the same pattern: register an **OAuth App** in GitHub Developer Settings, set the callback to the Supabase URL, and paste the client credentials into the dashboard.

### Triggering Sign-in

```ts
const { data, error } = await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    redirectTo: 'https://example.com/auth/callback',
  },
})
// The browser is redirected; no session is returned here directly.
```

`signInWithOAuth` returns a `data.url` (and redirects automatically in the browser). The session arrives after the user returns to your `redirectTo` route.

### Handling the Redirect (PKCE)

With the recommended **PKCE flow**, your callback route receives a `?code=...` query parameter. Exchange it for a session:

```ts
// /auth/callback (client-side SPA)
const { data, error } = await supabase.auth.exchangeCodeForSession(
  window.location.href
)
if (!error) {
  // session is now stored; redirect into the app
  window.location.replace('/dashboard')
}
```

In browser apps with `detectSessionInUrl: true` (the default), supabase-js can detect and process the redirect automatically. For SSR frameworks you handle the exchange in a server route — see chapter 8.

### Requesting Scopes and Custom Parameters

Use `scopes` to request additional permissions and `queryParams` to pass provider-specific options (such as forcing the consent screen or requesting a refresh token).

```ts
await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    scopes: 'https://www.googleapis.com/auth/calendar.readonly',
    queryParams: {
      access_type: 'offline', // ask Google for a refresh token
      prompt: 'consent',      // always show the consent screen
    },
    redirectTo: 'https://example.com/auth/callback',
  },
})
```

### Retrieving the Provider's Access Token

If you need to call the provider's own API (e.g. read the user's Google Calendar), Supabase surfaces the provider tokens on the session **immediately after sign-in**:

```ts
const { data: { session } } = await supabase.auth.getSession()
console.log(session?.provider_token)         // access provider APIs
console.log(session?.provider_refresh_token) // present if you requested offline access
```

> **Important:** Supabase does **not** automatically refresh `provider_token`. It is only available right after the OAuth sign-in. Capture and store it server-side if you need long-lived provider API access, and use `provider_refresh_token` to refresh it yourself.

### Native / ID-Token Sign-in (mobile & one-tap)

For native mobile apps and Google One Tap, the redirect flow is clunky. Instead, obtain an **ID token** from the platform's native SDK and pass it directly to Supabase with `signInWithIdToken` — no browser redirect required.

```ts
const { data, error } = await supabase.auth.signInWithIdToken({
  provider: 'google',
  token: googleIdToken,   // from Google Sign-In / @react-native-google-signin
  nonce: rawNonce,        // must match the hashed nonce sent to Google
})
```

This avoids the round-trip and gives a smoother native UX. Apple sign-in on iOS works the same way using the credential returned by `ASAuthorization`.

### Linking and Unlinking Identities

A signed-in user can link an additional provider to the same account:

```ts
// Link another identity to the current user
await supabase.auth.linkIdentity({ provider: 'github' })

// List linked identities
const { data: { identities } } = await supabase.auth.getUserIdentities()

// Unlink one (a user must keep at least one identity)
await supabase.auth.unlinkIdentity(identities[0])
```

Manual linking must be enabled in **Authentication → Providers** settings.

### A Provider Button Component (React)

```tsx
import { supabase } from './supabaseClient'

const PROVIDERS = ['google', 'github', 'apple', 'discord'] as const

export function SocialButtons() {
  async function signIn(provider: typeof PROVIDERS[number]) {
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
  }
  return (
    <div>
      {PROVIDERS.map(p => (
        <button key={p} onClick={() => signIn(p)}>Continue with {p}</button>
      ))}
    </div>
  )
}
```

### Redirect URL Allow-List

Supabase only redirects to URLs on your **allow-list**. Configure it under **Authentication → URL Configuration**:

- **Site URL** — the default redirect target.
- **Redirect URLs** — additional allowed URLs (wildcards like `https://*.example.com/**` are supported).

Any `redirectTo` not matching the allow-list is rejected, which prevents open-redirect attacks.

### Commonly Supported Providers

| Provider | Notes |
|----------|-------|
| Google | Supports redirect, ID token (One Tap), and native flows |
| GitHub | Returns email scope by default |
| Apple | Required for App Store apps that offer other social logins; native via ID token |
| Discord, Slack, Spotify | Standard redirect flow |
| Azure / Microsoft | Supports tenant-specific configuration |
| Facebook, Twitter (X), LinkedIn, GitLab, Bitbucket, Notion, Twitch, Figma, Zoom, Kakao, … | Standard redirect flow |

### Key Takeaways

- The provider callback always points to `https://<ref>.supabase.co/auth/v1/callback`; your app receives the user via `redirectTo`.
- `signInWithOAuth()` starts the flow; complete it with **`exchangeCodeForSession()`** under the PKCE flow.
- Use `scopes` and `queryParams` (`access_type: 'offline'`, `prompt: 'consent'`) to get provider refresh tokens.
- `provider_token` is available **only right after sign-in** and is not auto-refreshed — capture it yourself.
- Prefer **`signInWithIdToken()`** for native mobile and One-Tap; maintain a strict **redirect URL allow-list**.
