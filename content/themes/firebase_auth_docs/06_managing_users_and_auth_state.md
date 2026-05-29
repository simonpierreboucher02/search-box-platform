# Firebase Authentication
## 6. Managing Users & Auth State

Once users can sign in, your app must **react to authentication state**, read and update **user profiles**, and (server-side) **administer accounts** at scale. This chapter covers the client-side `User` object, the state-observer pattern, profile management, FirebaseUI for drop-in flows, and the Admin SDK's user-management APIs.

### The User Object

After any successful sign-in, `auth.currentUser` is a `User` instance:

```js
import { getAuth } from "firebase/auth";

const user = getAuth().currentUser;
if (user) {
  console.log(user.uid);            // stable unique ID
  console.log(user.email);          // may be null (e.g., phone auth)
  console.log(user.displayName);    // profile name
  console.log(user.photoURL);       // avatar URL
  console.log(user.emailVerified);  // boolean
  console.log(user.isAnonymous);    // boolean
  console.log(user.phoneNumber);    // E.164 or null
  console.log(user.metadata);       // creationTime, lastSignInTime
  console.log(user.providerData);   // linked providers
}
```

> `auth.currentUser` can be `null` immediately on page load before the SDK finishes restoring the session. Prefer the observer pattern below rather than reading `currentUser` synchronously at startup.

### Observing Auth State: `onAuthStateChanged`

The canonical way to know who is signed in is to **subscribe** to state changes. The callback fires on sign-in, sign-out, and once on initialization after the persisted session resolves:

```js
import { getAuth, onAuthStateChanged } from "firebase/auth";

const auth = getAuth();

const unsubscribe = onAuthStateChanged(auth, (user) => {
  if (user) {
    renderSignedIn(user);
  } else {
    renderSignedOut();
  }
});

// Call unsubscribe() when the listener is no longer needed
```

This is the foundation of route guards, navbars, and conditional rendering. In React, register it inside a `useEffect` and return `unsubscribe` for cleanup.

### `onIdTokenChanged` vs. `onAuthStateChanged`

| Observer | Fires when | Use for |
| --- | --- | --- |
| `onAuthStateChanged` | User signs in / out | UI rendering, route guards |
| `onIdTokenChanged` | Sign-in/out **and** every token refresh (~hourly) and custom-claims refresh | Keeping a cached ID token / cookie fresh for backend calls |

```js
import { getAuth, onIdTokenChanged } from "firebase/auth";

onIdTokenChanged(getAuth(), async (user) => {
  if (user) {
    const idToken = await user.getIdToken();
    // sync token to your API client / cookie
  }
});
```

### Updating the User Profile

Update the display name and photo on the client:

```js
import { getAuth, updateProfile } from "firebase/auth";

await updateProfile(getAuth().currentUser, {
  displayName: "Ada Lovelace",
  photoURL: "https://cdn.example.com/avatars/ada.png",
});
```

For email and password changes, see Chapter 3 (`verifyBeforeUpdateEmail`, `updatePassword`).

### Reading the ID Token on the Client

To call your backend, attach the current ID token. The SDK caches and auto-refreshes it; pass `true` only when you must force a refresh (e.g., right after setting custom claims):

```js
const user = getAuth().currentUser;
const idToken = await user.getIdToken(/* forceRefresh */ false);

await fetch("/api/orders", {
  headers: { Authorization: `Bearer ${idToken}` },
});
```

To inspect decoded claims client-side (display only — never for authorization):

```js
import { getAuth, getIdTokenResult } from "firebase/auth";

const result = await getIdTokenResult(getAuth().currentUser);
console.log(result.claims.role, result.expirationTime);
```

### FirebaseUI: Drop-In Auth Flows

**FirebaseUI** is an open-source, customizable UI library that handles sign-in, sign-up, password reset, and account linking flows for you — including the tricky edge cases. It is ideal for getting a polished, accessible auth experience quickly.

```js
import * as firebaseui from "firebaseui";
import { getAuth, EmailAuthProvider, GoogleAuthProvider } from "firebase/auth";

const ui = new firebaseui.auth.AuthUI(getAuth());

ui.start("#firebaseui-auth-container", {
  signInOptions: [
    EmailAuthProvider.PROVIDER_ID,
    GoogleAuthProvider.PROVIDER_ID,
  ],
  signInSuccessUrl: "/dashboard",
  tosUrl: "/terms",
  privacyPolicyUrl: "/privacy",
});
```

Use FirebaseUI when you want speed and correctness; build custom UI when you need full control over branding and flow.

### Server-Side User Management (Admin SDK)

The **Admin SDK** administers accounts from a trusted environment — useful for onboarding, support tooling, and migrations.

```js
import { getAuth } from "firebase-admin/auth";

const adminAuth = getAuth();

// Look up a user
const userRecord = await adminAuth.getUserByEmail("ada@example.com");
console.log(userRecord.uid, userRecord.disabled);

// Create a user programmatically
const newUser = await adminAuth.createUser({
  email: "new@example.com",
  emailVerified: false,
  password: "Sup3rSecret!",
  displayName: "New User",
});

// Update / disable / delete
await adminAuth.updateUser(newUser.uid, { disabled: true });
await adminAuth.deleteUser(newUser.uid);
```

#### Listing and Exporting Users

Paginate through every account, e.g., for analytics or migration:

```js
async function listAllUsers(nextPageToken) {
  const result = await adminAuth.listUsers(1000, nextPageToken);
  result.users.forEach((u) => console.log(u.uid, u.email));
  if (result.pageToken) {
    await listAllUsers(result.pageToken);
  }
}
await listAllUsers();
```

The Admin SDK also supports **importing** users (with pre-hashed passwords) via `importUsers`, enabling migration from another auth system without forcing password resets.

### Auth State in Practice

| Need | Use |
| --- | --- |
| Conditionally render UI | `onAuthStateChanged` |
| Keep backend token/cookie fresh | `onIdTokenChanged` + `getIdToken()` |
| One-time "who am I right now" after init | await first `onAuthStateChanged` callback |
| Edit profile fields | `updateProfile` |
| Admin/support tooling | Admin SDK `getUser*`, `updateUser`, `listUsers` |

### Key Takeaways

- Read identity from the `User` object, but drive UI with the **`onAuthStateChanged`** observer, not synchronous `currentUser`.
- Use **`onIdTokenChanged`** to keep backend tokens/cookies fresh across the hourly refresh and claim updates.
- Update display name/photo with **`updateProfile`**; attach `getIdToken()` as a Bearer token to backend calls.
- **FirebaseUI** provides correct, customizable drop-in flows including account linking and recovery.
- The **Admin SDK** manages users at scale: create, update, disable, delete, **list**, and **import**.
- Decoded client-side claims are for **display only** — authorization must happen on a verified token server-side.
