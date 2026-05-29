# Auth0
## 5. SDKs & Integrating Apps

While you can call Auth0's endpoints directly, the **SDKs** implement the OAuth/OIDC flows correctly — PKCE generation, state validation, token storage, refresh, and session handling — so you write minimal, secure auth code. This chapter shows integration patterns for the three main app shapes: **SPA**, **native**, and **backend / server-rendered**.

### Picking the right SDK

| App type | SDK | Notes |
|----------|-----|-------|
| React SPA | `@auth0/auth0-react` | Hooks + provider, wraps `auth0-spa-js` |
| Vanilla / Vue / Angular SPA | `@auth0/auth0-spa-js` | Framework-agnostic core |
| Next.js | `@auth0/nextjs-auth0` | App Router & middleware support |
| Express / Node web app | `express-openid-connect` | Cookie sessions, server-side |
| iOS / macOS | `Auth0.swift` | Native + secure credential storage |
| Android | `Auth0.android` | Native + encrypted storage |
| React Native | `react-native-auth0` | Native bridges |
| Backend API (verify tokens) | `express-oauth2-jwt-bearer` (Node), etc. | Validation only — see chapter 6 |

### React SPA

Wrap your app with the provider:

```jsx
import { Auth0Provider } from '@auth0/auth0-react';

const root = createRoot(document.getElementById('root'));
root.render(
  <Auth0Provider
    domain="acme-dev.us.auth0.com"
    clientId="YOUR_SPA_CLIENT_ID"
    authorizationParams={{
      redirect_uri: window.location.origin + '/callback',
      audience: 'https://api.acme.com',
      scope: 'openid profile email read:orders'
    }}
    useRefreshTokens={true}
    cacheLocation="memory"
  >
    <App />
  </Auth0Provider>
);
```

`cacheLocation="memory"` keeps tokens out of `localStorage` (safer against XSS), and `useRefreshTokens` enables refresh-token rotation in the browser.

Use the hook to log in, read the user, and call your API:

```jsx
import { useAuth0 } from '@auth0/auth0-react';

function Profile() {
  const {
    isAuthenticated, isLoading, user,
    loginWithRedirect, logout, getAccessTokenSilently
  } = useAuth0();

  if (isLoading) return <p>Loading…</p>;
  if (!isAuthenticated) return <button onClick={() => loginWithRedirect()}>Log in</button>;

  const callApi = async () => {
    const token = await getAccessTokenSilently();
    const res = await fetch('https://api.acme.com/orders', {
      headers: { Authorization: `Bearer ${token}` }
    });
    return res.json();
  };

  return (
    <>
      <p>Hello {user.name}</p>
      <button onClick={callApi}>Load orders</button>
      <button onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}>
        Log out
      </button>
    </>
  );
}
```

`getAccessTokenSilently()` returns a cached token or transparently refreshes it.

### Native / mobile (Swift example)

Native apps use the system browser (ASWebAuthenticationSession / Custom Tabs) plus PKCE, and store credentials in the Keychain / encrypted storage.

```swift
import Auth0

Auth0
    .webAuth()
    .audience("https://api.acme.com")
    .scope("openid profile email offline_access")
    .start { result in
        switch result {
        case .success(let credentials):
            // Persist securely with CredentialsManager (Keychain)
            print("Access token: \(credentials.accessToken)")
        case .failure(let error):
            print("Failed: \(error)")
        }
    }
```

Use `CredentialsManager` to store, renew, and biometric-protect tokens. Never store tokens in plain `UserDefaults`.

### Backend / server-rendered web app (Express)

A confidential app keeps the secret server-side and manages a cookie session:

```js
const express = require('express');
const { auth } = require('express-openid-connect');

const app = express();

app.use(auth({
  authRequired: false,
  auth0Logout: true,
  baseURL: 'https://app.acme.com',
  clientID: 'YOUR_WEB_CLIENT_ID',
  clientSecret: process.env.AUTH0_CLIENT_SECRET,
  issuerBaseURL: 'https://acme-dev.us.auth0.com',
  secret: process.env.SESSION_SECRET,
  authorizationParams: {
    response_type: 'code',
    audience: 'https://api.acme.com',
    scope: 'openid profile email read:orders'
  }
}));

app.get('/', (req, res) => {
  res.send(req.oidc.isAuthenticated() ? `Hello ${req.oidc.user.name}` : 'Logged out');
});

// Protect a route
const { requiresAuth } = require('express-openid-connect');
app.get('/profile', requiresAuth(), (req, res) => res.json(req.oidc.user));

app.listen(3000);
```

The SDK auto-mounts `/login`, `/logout`, and `/callback` routes.

### Next.js

```ts
// app/lib/auth0.ts
import { Auth0Client } from '@auth0/nextjs-auth0/server';
export const auth0 = new Auth0Client();
```

Environment variables (`AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`, `AUTH0_SECRET`, `APP_BASE_URL`) configure it. Middleware protects routes and the SDK exposes `auth0.getSession()` and `auth0.getAccessToken()` in server components and route handlers.

### Calling your API with the access token

Regardless of platform, the pattern is the same: attach the access token as a **Bearer** header.

```http
GET /orders HTTP/1.1
Host: api.acme.com
Authorization: Bearer eyJhbGciOiJSUzI1NiIs...
```

Crucially, the SPA/native client must request the API **`audience`** at login time; otherwise Auth0 issues an opaque token (only valid for `/userinfo`), not a JWT your API can validate. Chapter 6 covers validation on the API side.

### Token storage guidance by platform

| Platform | Where to store tokens |
|----------|-----------------------|
| SPA | In-memory (`cacheLocation: 'memory'`) + refresh-token rotation; avoid `localStorage` |
| Native mobile | OS secure storage (Keychain / Keystore) via the SDK's credentials manager |
| Server web app | Server-side session keyed by an httpOnly, Secure, SameSite cookie |

### Local development tips

- Add `http://localhost:3000/callback` to **Allowed Callback URLs** and `http://localhost:3000` to **Allowed Web Origins** / **Logout URLs**.
- Use a separate **dev tenant** so test users and config never touch production.
- The **Auth0 CLI** (`auth0 test login`, `auth0 test token`) lets you fetch tokens for quick API testing.

### Key Takeaways

- Prefer official **SDKs** — they implement PKCE, state, refresh, and secure storage so you don't hand-roll crypto.
- **SPA**: use `auth0-react`/`auth0-spa-js` with in-memory cache and refresh-token rotation; never `localStorage`.
- **Native**: use the system browser + PKCE and store credentials in **Keychain/Keystore**.
- **Server / Next.js**: confidential apps keep the secret server-side and use cookie-backed sessions.
- Always request the API **`audience`** at login so you get a **JWT access token**, not an opaque one.
- Send the token as `Authorization: Bearer <token>` and validate it on the API (chapter 6).
