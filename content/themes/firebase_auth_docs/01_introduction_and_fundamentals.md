# Firebase Authentication
## 1. Introduction & Fundamentals

Firebase Authentication provides backend services, easy-to-use SDKs, and ready-made UI libraries to authenticate users to your app. It supports authentication using passwords, phone numbers, popular federated identity providers like Google, Apple, Facebook, and Twitter/X, and more.

This first chapter establishes the conceptual foundation you need before writing a single line of code. Understanding **how** Firebase Authentication issues, refreshes, and verifies identity is what separates a fragile integration from a production-grade one.

### What Firebase Authentication Is

Firebase Authentication is a **managed identity service**. Rather than building and maintaining your own user store, password hashing, token issuance, and credential recovery flows, you delegate identity to Google's infrastructure. Your app receives a verified, signed assertion of who the user is.

At its core, Firebase Authentication:

- **Authenticates** a user against one or more sign-in methods.
- **Issues** a short-lived **ID token** (a signed JWT) representing the authenticated session.
- **Maintains** a long-lived **refresh token** to silently mint new ID tokens.
- **Exposes** the current user and their state to your client app.

### Firebase Authentication vs. Identity Platform

There are two tiers of the same product:

| Capability | Firebase Authentication | Identity Platform (GCIP) |
| --- | --- | --- |
| Email/password, OAuth providers | Yes | Yes |
| Phone, anonymous, email-link | Yes | Yes |
| Free MAU tier | Generous free tier | Free tier + paid scaling |
| **Multi-factor auth (SMS / TOTP)** | Requires upgrade | Yes |
| **Multi-tenancy** | No | Yes |
| **Blocking functions** (auth triggers) | No | Yes |
| SAML / OIDC enterprise SSO | No | Yes |
| SLA & support | Best-effort | Paid SLA |

Upgrading to **Identity Platform** is done in the Google Cloud console and is a non-destructive switch: your existing users and code keep working, and advanced features unlock. Chapters 9 (MFA) assume the upgrade.

### The Identity Trust Model

The most important mental model in Firebase Auth is the separation between the **client** and your **trusted backend**.

```
+-----------+     sign in      +------------------------+
|  Client   | ---------------> | Firebase Auth servers  |
|  (web/app)| <--------------- |  issues ID + refresh   |
+-----------+   tokens         +------------------------+
      |
      | sends ID token (JWT) over HTTPS
      v
+----------------------+   verifyIdToken()   +------------------+
|  Your backend        | ------------------> | Admin SDK / JWKS |
|  (Node, Cloud Funcs) | <------------------ |  validates sig   |
+----------------------+   decoded claims    +------------------+
```

**Never trust the client.** The client tells you it is signed in, but only your backend can *verify* the ID token's signature and claims. Authorization decisions belong on the server (or in Firebase Security Rules, which verify tokens for you).

### Tokens at a Glance

Firebase uses two tokens. Understanding their lifecycle prevents most real-world bugs.

| Token | Format | Lifetime | Purpose | Where it lives |
| --- | --- | --- | --- | --- |
| **ID token** | Signed JWT | **1 hour** | Proves identity to backends & Security Rules | Memory / passed in requests |
| **Refresh token** | Opaque string | Long-lived (until revoked) | Mints new ID tokens silently | Secure SDK-managed storage |

The SDK automatically refreshes the ID token roughly every hour using the refresh token. You generally do not handle the refresh token directly; you read the current ID token via `getIdToken()`.

An ID token is a standard **JWT** with three parts (header, payload, signature). Its payload carries **claims** such as `uid`, `email`, `email_verified`, `iss`, `aud`, `exp`, `iat`, and any **custom claims** you set (covered in Chapter 8).

### Supported Sign-In Methods

```
Firebase Authentication
├── Email / Password           (Chapter 3)
├── Email link (passwordless)  (Chapter 5)
├── Federated / OAuth          (Chapter 4)
│   ├── Google
│   ├── Apple
│   ├── Facebook
│   ├── GitHub
│   ├── Microsoft, Yahoo, X
│   └── Generic OIDC / SAML (Identity Platform)
├── Phone (SMS)                (Chapter 5)
├── Anonymous                  (Chapter 5)
└── Custom tokens (your auth)  (server-minted)
```

You enable each method individually in the **Firebase console → Authentication → Sign-in method** tab. A single user account can link **multiple providers** to one `uid`.

### Platforms & SDKs

Firebase Auth ships official SDKs for:

- **Web** (modular JavaScript / TypeScript SDK — the focus of this guide)
- **Android** (Kotlin / Java)
- **Apple platforms** (Swift, iOS/macOS)
- **Flutter** and **React Native** (via FlutterFire / RNFirebase)
- **Unity** and **C++**
- **Admin SDKs** (Node.js, Java, Python, Go, C#) for trusted backends

The modern Web SDK is **modular** (v9+, current major versions v10/v11). It is **tree-shakeable**: you import only the functions you use, which keeps bundle size small. Throughout this guide we use the modular API:

```js
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
```

### A Typical Auth Flow

1. User opens your app; the SDK restores any persisted session.
2. User signs in (password, Google, phone, etc.).
3. Firebase returns a `UserCredential` containing the `User` object.
4. The SDK stores the refresh token and exposes `auth.currentUser`.
5. Your app reads the current **ID token** and attaches it to API requests.
6. Your backend **verifies** the token with the Admin SDK and authorizes the request.
7. After ~1 hour, the SDK silently refreshes the ID token in the background.

### Security & Privacy Considerations

- All Firebase Auth traffic is **HTTPS-only**.
- Passwords are hashed server-side using **scrypt**; you never store credentials yourself.
- **Email enumeration protection** is enabled by default to prevent attackers from probing which emails are registered.
- You control session persistence, password policies, and authorized domains.
- For regulated workloads, review data residency and the Identity Platform terms.

### Key Takeaways

- Firebase Authentication is a **managed identity service** that issues a short-lived **ID token (JWT)** and a long-lived **refresh token**.
- The golden rule is **never trust the client**: verify ID tokens on a **trusted backend** or rely on **Security Rules**.
- ID tokens expire after **1 hour** and are refreshed automatically by the SDK.
- **Identity Platform** is the upgraded tier that unlocks MFA, multi-tenancy, blocking functions, and enterprise SSO.
- The Web SDK is **modular and tree-shakeable** (v9+); import only what you use.
- A single user (`uid`) can link **multiple sign-in providers**.
