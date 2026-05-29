# Firebase Authentication
## 2. Setup & SDK Initialization

Before you can authenticate anyone, you need a Firebase project, the SDK installed, and the app initialized correctly. This chapter walks through project creation, installation, initialization for both **client** (Web modular SDK) and **server** (Admin SDK), environment configuration, and emulator setup for local development.

### Creating a Firebase Project

1. Go to the **Firebase console** (console.firebase.google.com) and click **Add project**.
2. Choose a name; optionally enable Google Analytics.
3. Once created, open **Build → Authentication → Get started**.
4. Under the **Sign-in method** tab, enable the providers you need (e.g., **Email/Password**, **Google**).

Each enabled provider may require extra configuration (OAuth client IDs, secrets, SHA fingerprints for mobile). Chapter 4 covers provider setup in depth.

### Registering a Web App

In **Project settings → General → Your apps**, click the **web (`</>`) icon** and register an app. Firebase generates a **config object** containing public identifiers:

```js
const firebaseConfig = {
  apiKey: "AIzaSy...your-key...",
  authDomain: "your-app.firebaseapp.com",
  projectId: "your-app",
  storageBucket: "your-app.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abc123def456",
};
```

> The `apiKey` here is **not a secret**. It identifies your project to Google's servers; it does not grant access. Real security comes from **Security Rules**, **App Check**, and **backend token verification** — not from hiding this key.

### Installing the Web SDK

Install via npm (recommended for bundlers like Vite, Next.js, webpack):

```bash
npm install firebase
```

The modular SDK is **tree-shakeable**. Import only the entry points you use:

```js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
```

For a CDN / script-tag setup, import from the gstatic ESM bundle:

```html
<script type="module">
  import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-app.js";
  import { getAuth } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";
</script>
```

### Initializing the Client App

Centralize initialization in a single module and export the `auth` instance so the rest of your app imports a singleton:

```js
// firebase.js
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FB_API_KEY,
  authDomain: import.meta.env.VITE_FB_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FB_PROJECT_ID,
  appId: import.meta.env.VITE_FB_APP_ID,
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
```

`getAuth(app)` returns the **Auth** service instance, the entry point for every client-side auth operation.

### Choosing Auth Persistence

You can control where the session is stored. Set persistence **before** signing in:

```js
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,   // survives tab close / browser restart (default)
  browserSessionPersistence, // cleared when the tab closes
  inMemoryPersistence,       // cleared on page reload (most ephemeral)
} from "firebase/auth";

const auth = getAuth();
await setPersistence(auth, browserSessionPersistence);
```

| Persistence | Survives reload | Survives tab close | Typical use |
| --- | --- | --- | --- |
| `browserLocalPersistence` | Yes | Yes | Default web apps |
| `browserSessionPersistence` | Yes | No | Shared / kiosk machines |
| `inMemoryPersistence` | No | No | High-security, no storage |

On mobile SDKs, persistence is on-device and managed automatically.

### Initializing the Admin SDK (Server)

The **Admin SDK** runs in a trusted environment (your server, Cloud Functions, Cloud Run) and has privileged access: it can verify tokens, create users, and set custom claims. Install it:

```bash
npm install firebase-admin
```

Initialize it. In Google environments (Cloud Functions, Cloud Run, GCE) it can auto-discover credentials:

```js
// admin.js
import { initializeApp, applicationDefault, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

// Option A: Application Default Credentials (recommended on GCP)
const adminApp = initializeApp({
  credential: applicationDefault(),
});

// Option B: explicit service-account JSON (self-hosted servers)
// const serviceAccount = JSON.parse(process.env.FB_SERVICE_ACCOUNT);
// const adminApp = initializeApp({ credential: cert(serviceAccount) });

export const adminAuth = getAuth(adminApp);
```

Generate a **service account** key in **Project settings → Service accounts → Generate new private key**. Treat this JSON file as a **secret** — it grants full admin access. Store it in a secret manager or environment variable; never commit it.

### Environment & Configuration Hygiene

| Item | Client (public) | Server (secret) |
| --- | --- | --- |
| `apiKey`, `authDomain`, `projectId` | Yes (safe to ship) | n/a |
| Service-account private key | **Never** | Yes |
| OAuth provider client **secret** | **Never** | Yes (set in console) |

Use `.env` files plus a secret manager (Google Secret Manager, AWS Secrets Manager, Vault) in production. Add `.env*` and any `*service-account*.json` to `.gitignore`.

### Local Development with the Auth Emulator

The **Firebase Local Emulator Suite** lets you develop and test auth without touching production. Install the CLI and start it:

```bash
npm install -g firebase-tools
firebase init emulators   # select Authentication
firebase emulators:start
```

Point the **client** SDK at the emulator during development:

```js
import { getAuth, connectAuthEmulator } from "firebase/auth";

const auth = getAuth();
if (import.meta.env.DEV) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
}
```

Point the **Admin SDK** at the emulator with an environment variable:

```bash
export FIREBASE_AUTH_EMULATOR_HOST="127.0.0.1:9099"
```

The emulator stores nothing in the cloud, sends no real emails/SMS (codes appear in its logs/UI), and resets on demand — ideal for CI.

### Verifying the Setup

A quick smoke test confirms initialization works end to end:

```js
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebase.js";

onAuthStateChanged(auth, (user) => {
  console.log(user ? `Signed in as ${user.uid}` : "No user signed in");
});
```

If this logs without throwing, your config and persistence are correct.

### Key Takeaways

- Create a project, enable sign-in methods, and register a **web app** to obtain the public `firebaseConfig`.
- The web `apiKey` is **not a secret**; security comes from Security Rules, App Check, and backend verification.
- Use the **modular SDK** (`firebase/app`, `firebase/auth`) and export a single `auth` instance.
- Choose **persistence** (`local`, `session`, `inMemory`) before sign-in based on your security needs.
- The **Admin SDK** runs server-side with a **service-account key** (a real secret) and prefers Application Default Credentials on GCP.
- Use the **Auth Emulator** + `connectAuthEmulator` / `FIREBASE_AUTH_EMULATOR_HOST` for safe local and CI testing.
