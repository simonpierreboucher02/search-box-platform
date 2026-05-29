# Firebase Authentication
## 4. Federated & OAuth Providers (Google, Apple, and More)

Federated identity lets users sign in with accounts they already have — Google, Apple, Facebook, GitHub, Microsoft, and others. Firebase wraps the full OAuth dance behind two convenience methods, `signInWithPopup` and `signInWithRedirect`, so you rarely touch raw OAuth. This chapter covers provider configuration, both flows, account linking, and the third-party-cookie caveats that matter in 2026.

### How Federated Sign-In Works

When a user authenticates with an external **identity provider (IdP)**, Firebase receives an OAuth credential, verifies it, creates or matches a Firebase user, and issues its own ID/refresh tokens. From your app's perspective the result is identical to any other sign-in: a `UserCredential` with a Firebase `User`.

The SDK provides `signInWithPopup()` and `signInWithRedirect()` as convenience methods that wrap the complicated provider logic and avoid pulling in a separate OAuth SDK.

### Popup vs. Redirect

| Flow | Best for | Trade-offs |
| --- | --- | --- |
| **`signInWithPopup`** | Desktop web | Smooth UX; blocked if popups disabled; affected by third-party storage rules |
| **`signInWithRedirect`** | Mobile web, popup-restricted browsers | Full-page navigation; requires handling the redirect result; needs extra config on browsers that block third-party storage |

Because modern browsers (Safari ITP, Chrome's third-party-cookie restrictions) increasingly block third-party storage, Firebase recommends specific patterns for `signInWithRedirect` — see "Redirect on restricted browsers" below.

### Google Sign-In

Google is enabled with one click in the console (no client secret needed for web). Use `GoogleAuthProvider`:

```js
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
} from "firebase/auth";

const auth = getAuth();
const provider = new GoogleAuthProvider();
provider.addScope("https://www.googleapis.com/auth/userinfo.email");
provider.setCustomParameters({ prompt: "select_account" });

async function googleSignIn() {
  const result = await signInWithPopup(auth, provider);
  const user = result.user;

  // OAuth access token for calling Google APIs (optional):
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken;

  return user;
}
```

### Sign in with Apple

Apple requires setup in the **Apple Developer** portal (a Services ID, key, and return URL) and the corresponding values in the Firebase console. Then use `OAuthProvider("apple.com")`:

```js
import { getAuth, OAuthProvider, signInWithPopup } from "firebase/auth";

const provider = new OAuthProvider("apple.com");
provider.addScope("email");
provider.addScope("name");

const result = await signInWithPopup(getAuth(), provider);
const credential = OAuthProvider.credentialFromResult(result);
// credential?.idToken — Apple-issued OIDC token
```

> Apple only returns the user's name on the **first** authorization. Capture and persist it then, because subsequent sign-ins omit it. Apple also offers a "Hide My Email" relay address.

### GitHub, Facebook, Microsoft, and Others

Each provider follows the same pattern. Configure the OAuth app on the provider side, paste the **client ID** and **client secret** into the Firebase console, then:

```js
import { GithubAuthProvider, FacebookAuthProvider, OAuthProvider } from "firebase/auth";

const github = new GithubAuthProvider();
github.addScope("read:user");

const facebook = new FacebookAuthProvider();

const microsoft = new OAuthProvider("microsoft.com");
microsoft.setCustomParameters({ tenant: "common" });
```

All of them work with `signInWithPopup(auth, provider)` or `signInWithRedirect(auth, provider)`.

### The Redirect Flow

`signInWithRedirect` navigates away from your page, the user authenticates, and the browser returns. Retrieve the result when the page reloads:

```js
import {
  getAuth,
  GoogleAuthProvider,
  signInWithRedirect,
  getRedirectResult,
} from "firebase/auth";

const auth = getAuth();

// 1. Kick off the redirect (e.g., on button click)
function startGoogleRedirect() {
  signInWithRedirect(auth, new GoogleAuthProvider());
}

// 2. On page load, read the result
async function handleRedirect() {
  try {
    const result = await getRedirectResult(auth);
    if (result) {
      console.log("Signed in:", result.user.uid);
    }
  } catch (error) {
    console.error(error.code, error.message);
  }
}
```

### Redirect on Storage-Restricted Browsers

On browsers that block third-party storage access (Safari, Firefox, hardened Chrome), the default redirect can fail because the auth handler lives on `*.firebaseapp.com`. Firebase's recommended fixes:

- **Self-host the auth handler** on your own domain so the redirect stays first-party, or
- **Use `signInWithPopup`** where possible, or
- Configure **custom auth domain** / continue working within first-party context.

Always test redirect flows in Safari and incognito modes, where these restrictions are strictest.

### Authorized Domains

OAuth redirects only succeed from domains listed under **Authentication → Settings → Authorized domains**. `localhost` is allowed by default; add your production and staging domains before going live.

### Account Linking

A user might sign up with Google and later try email/password using the same address. By default Firebase uses **one account per email**, which can raise `auth/account-exists-with-different-credential`. Resolve it by linking:

```js
import {
  getAuth,
  linkWithCredential,
  GoogleAuthProvider,
} from "firebase/auth";

// Link a pending credential to the currently signed-in user
const auth = getAuth();
await linkWithCredential(auth.currentUser, pendingCredential);
```

To recover from the collision error, fetch the existing sign-in methods for the email, have the user sign in with the original provider, then link the new credential. You can also link an anonymous user to a permanent provider (Chapter 5).

### Inspecting Linked Providers

Each `User` exposes the providers linked to it:

```js
const user = getAuth().currentUser;
user.providerData.forEach((p) => {
  console.log(p.providerId, p.email, p.displayName);
});
```

To unlink a provider:

```js
import { getAuth, unlink } from "firebase/auth";
await unlink(getAuth().currentUser, "google.com");
```

### Provider Comparison

| Provider | Provider ID | Client secret needed? | Notable caveat |
| --- | --- | --- | --- |
| Google | `google.com` | No (web) | Add SHA-1 for Android |
| Apple | `apple.com` | Yes (key-based) | Name returned only once; required on iOS apps with other social logins |
| Facebook | `facebook.com` | Yes | App Review for extra scopes |
| GitHub | `github.com` | Yes | Email may be private |
| Microsoft | `microsoft.com` | Yes | Tenant parameter for orgs |
| Generic OIDC/SAML | custom | Yes | Identity Platform only |

### Key Takeaways

- Firebase wraps OAuth in `signInWithPopup` and `signInWithRedirect`; you rarely handle raw OAuth.
- **Popup** suits desktop; **redirect** suits mobile but needs `getRedirectResult` and care on storage-restricted browsers.
- Each provider needs console configuration (and usually a **client secret**); add all your **authorized domains**.
- **Apple** returns the user's name only on first sign-in — capture it immediately.
- Handle `auth/account-exists-with-different-credential` by **linking** providers to one `uid`.
- Inspect linked providers via `user.providerData`; manage them with `linkWithCredential` and `unlink`.
