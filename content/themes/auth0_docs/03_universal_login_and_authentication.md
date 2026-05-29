# Auth0
## 3. Universal Login & Authentication

**Universal Login** is Auth0's hosted, centralized login experience. Rather than embedding a login form inside your app, you redirect users to a login page served from your Auth0 tenant domain. Auth0 handles credential collection, MFA, social/enterprise federation, and session creation, then redirects the user back to your application. This chapter explains why that matters and how to configure and customize it.

### Why redirect-based (hosted) login

Universal Login is the **most secure way to authenticate users** because credentials are only ever entered on Auth0's domain, not yours:

- **No credentials touch your app**: eliminates a whole class of attacks and reduces compliance scope.
- **Single Sign-On (SSO)**: once a user has an Auth0 session, other apps in the tenant can log them in silently — Universal Login is what enables cross-app SSO.
- **Dynamic configuration**: enabling MFA, adding a social provider, or changing branding requires **no application-level code changes**. The hosted pages drive the flow.
- **Consistent security upgrades**: bot detection, breached-password detection, and new MFA factors apply automatically.

The contrast is **Embedded Login** (collecting credentials in your own UI and calling the Authentication API directly). It is supported but loses SSO, increases your attack surface, and requires Cross-Origin Authentication configuration. Auth0 recommends Universal Login for almost all cases.

### The authentication flow

At a protocol level, triggering login is a redirect to the **`/authorize`** endpoint:

```
https://acme-dev.us.auth0.com/authorize?
  response_type=code
  &client_id=YOUR_CLIENT_ID
  &redirect_uri=https://app.acme.com/callback
  &scope=openid%20profile%20email
  &audience=https://api.acme.com
  &state=OPAQUE_RANDOM
  &code_challenge=...&code_challenge_method=S256
```

What happens next:

1. Auth0 checks for an existing **session cookie** on the tenant domain. If present and valid, it may skip prompting (SSO).
2. Otherwise it renders **Universal Login**, listing the connections enabled for this application.
3. The user authenticates (and completes MFA if required).
4. **Post-login Actions** run.
5. Auth0 redirects to your `redirect_uri` with an authorization `code` and the original `state`.

In practice you almost never build this URL by hand — the SDKs do it. For example with the SPA SDK:

```js
import { createAuth0Client } from '@auth0/auth0-spa-js';

const auth0 = await createAuth0Client({
  domain: 'acme-dev.us.auth0.com',
  clientId: 'YOUR_CLIENT_ID',
  authorizationParams: {
    redirect_uri: window.location.origin + '/callback',
    audience: 'https://api.acme.com',
    scope: 'openid profile email'
  }
});

// Sends the user to Universal Login
await auth0.loginWithRedirect();
```

### Sessions and Single Sign-On

After a successful login, Auth0 sets a session cookie scoped to your tenant domain (the **SSO cookie**). Three session layers exist:

| Layer | Lives where | Controls |
|-------|-------------|----------|
| **Auth0 session** | Auth0 tenant cookie | SSO across apps; tenant session settings |
| **Application session** | Your app's cookie / SDK store | Your app's logged-in state |
| **IdP session** | At the upstream IdP (e.g. Google) | Federation |

Tenant **session settings** control idle and absolute lifetimes. As of January 2026, you can configure **ephemeral (non-persistent) sessions** via Actions, deciding per-login whether the session is stored in a persistent cookie or only in memory — useful for shared or high-security devices.

### Logout

Logging out should clear both your app session and the Auth0 session:

```js
auth0.logout({
  logoutParams: { returnTo: 'https://app.acme.com' }
});
```

This calls the OIDC logout endpoint:

```
https://acme-dev.us.auth0.com/oidc/logout?
  client_id=YOUR_CLIENT_ID
  &returnTo=https://app.acme.com
```

`returnTo` must be in the app's **Allowed Logout URLs**.

### Multi-factor authentication (MFA)

MFA is configured under **Security → Multi-factor Auth**. Supported factors include:

- **One-time passcodes** (authenticator apps / TOTP)
- **Push notifications** (Auth0 Guardian)
- **WebAuthn** with security keys or device biometrics (Face ID, Touch ID, Windows Hello) — passkey-style phishing-resistant auth
- **SMS / Email** OTP (use cautiously; SMS is weaker)
- **Passkeys** for passwordless primary authentication

You can require MFA always, or conditionally via **Adaptive MFA** / a post-login Action that prompts based on risk signals (new device, impossible travel, suspicious IP):

```js
exports.onExecutePostLogin = async (event, api) => {
  if (event.authentication?.riskAssessment?.confidence === 'low') {
    api.multifactor.enable('any', { allowRememberBrowser: false });
  }
};
```

### Branding and customization

Universal Login supports three levels of customization:

1. **No-code branding**: in the Dashboard set logo, colors, fonts, background, and text. Covers most needs.
2. **Customize with code (page templates)**: use Liquid templates and custom HTML for the login page shell.
3. **Advanced Customizations for Universal Login (ACUL)**: build fully custom, branded screens using your own frameworks (e.g. React) and design-system components, deployed via the Auth0 CLI. ACUL supports multi-branding and complex security configurations.

> Note: the older **Advanced mode** for the Classic experience is deprecated (scheduled 2026-06-15). Use **ACUL** for advanced customization going forward.

### Signup and password reset

Universal Login also hosts **signup** (for database connections) and the **password reset** flow. You can route to signup explicitly:

```js
auth0.loginWithRedirect({
  authorizationParams: { screen_hint: 'signup' }
});
```

Password reset emails and templates are configured under **Branding → Email Templates**.

### Key Takeaways

- **Universal Login** is hosted on your tenant domain; credentials never touch your app, and it is what enables **SSO** across applications.
- Login is a redirect to **`/authorize`**; SDKs build and handle it for you via `loginWithRedirect()`.
- Three session layers exist (Auth0, application, IdP); tenant settings control lifetimes, and **ephemeral sessions** can be set per-login via Actions.
- Always clear both app and Auth0 sessions on **logout** with a whitelisted `returnTo`.
- Prefer phishing-resistant **MFA** (WebAuthn / passkeys); use **Adaptive MFA** to prompt only on risk.
- Customize via no-code branding, page templates, or **ACUL** for fully custom screens (older Advanced mode is deprecated).
