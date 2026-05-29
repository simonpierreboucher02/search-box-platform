# Firebase Authentication
## 7. ID Tokens & Verifying with the Admin SDK

This chapter is the heart of secure Firebase Auth usage. The client tells your backend "I am signed in" by sending an **ID token**; your backend must **verify** that token before trusting it. We cover the JWT structure, how to obtain the token on the client, how to verify it with the Admin SDK, session cookies, and revocation.

### What Is an ID Token?

A Firebase **ID token** is a signed **JWT (JSON Web Token)** issued by Firebase Authentication when a user signs in. It is short-lived (**~1 hour**) and cryptographically signed by Google so it cannot be forged or tampered with. It is the credential your backend uses to identify and authorize the caller.

A JWT has three dot-separated, base64url-encoded parts:

```
<header>.<payload>.<signature>
```

The **payload** contains standard and Firebase-specific **claims**:

| Claim | Meaning |
| --- | --- |
| `uid` (`sub`) | The user's unique ID |
| `iss` | Issuer: `https://securetoken.google.com/<projectId>` |
| `aud` | Audience: your Firebase **projectId** |
| `iat` | Issued-at timestamp (must be in the past) |
| `exp` | Expiry timestamp (must be in the future) |
| `auth_time` | When the user actually authenticated |
| `email`, `email_verified` | If available |
| `firebase.sign_in_provider` | e.g., `password`, `google.com` |
| *custom claims* | Any roles/attributes you set (Chapter 8) |

### Step 1 — Get the ID Token on the Client

Retrieve the current ID token and send it to your backend over HTTPS. The SDK caches it and refreshes automatically; force-refresh only when needed:

```js
import { getAuth } from "firebase/auth";

const user = getAuth().currentUser;
const idToken = await user.getIdToken(/* forceRefresh */ false);

await fetch("https://api.example.com/secure", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${idToken}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ /* ... */ }),
});
```

### Step 2 — Verify the ID Token on the Backend

On your trusted server, use the **Admin SDK** to verify the token. Verification checks the **signature**, **expiry (`exp`)**, **issued-at (`iat`)**, **audience (`aud`)**, and **issuer (`iss`)**, returning the decoded claims:

```js
import { getAuth } from "firebase-admin/auth";

const adminAuth = getAuth();

async function verify(idToken) {
  try {
    const decodedToken = await adminAuth.verifyIdToken(idToken);
    const uid = decodedToken.uid;
    return decodedToken; // trusted claims
  } catch (error) {
    // Token invalid, expired, or malformed
    throw new Error("Unauthorized");
  }
}
```

Example Express middleware that protects routes:

```js
import { getAuth } from "firebase-admin/auth";

export async function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const match = header.match(/^Bearer (.+)$/);
  if (!match) return res.status(401).json({ error: "Missing token" });

  try {
    const decoded = await getAuth().verifyIdToken(match[1]);
    req.user = decoded; // uid, email, custom claims, etc.
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}
```

> `verifyIdToken` does **not** check revocation by default. Pass `checkRevoked` when revocation matters (see below).

### Why Verification Matters

The decoded claims are the **only** trustworthy source of identity on the backend. Never:

- Trust a `uid` sent in a request body or query string.
- Decode the JWT without verifying its signature (a forged token would pass naive base64 decoding).
- Make authorization decisions from client-side state.

Always derive identity and roles from `verifyIdToken`'s output.

### Verifying Without the Admin SDK

In non-Node runtimes (or languages without an Admin SDK), verify the JWT manually with a standard library:

1. Fetch Google's public keys from `https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com` (honor the `Cache-Control` max-age).
2. Verify the **RS256** signature against the key matching the token's `kid` header.
3. Validate `exp`, `iat`, `aud === projectId`, `iss === https://securetoken.google.com/<projectId>`, and `sub` non-empty.

The Admin SDK does all of this for you, so prefer it where available.

### Session Cookies for Server-Rendered Apps

For traditional server-rendered apps, you can mint a long-lived **session cookie** from an ID token. This avoids sending the short-lived ID token on every request and supports server-side rendering and CSRF protection.

```js
import { getAuth } from "firebase-admin/auth";

// Exchange a fresh ID token for a session cookie (max 14 days)
const expiresIn = 60 * 60 * 24 * 5 * 1000; // 5 days in ms
const sessionCookie = await getAuth().createSessionCookie(idToken, { expiresIn });

// Set as an HttpOnly, Secure cookie on the response
res.cookie("session", sessionCookie, {
  maxAge: expiresIn,
  httpOnly: true,
  secure: true,
  sameSite: "strict",
});
```

Verify the cookie on incoming requests:

```js
const decoded = await getAuth().verifySessionCookie(sessionCookie, /* checkRevoked */ true);
```

### Revoking Tokens & Detecting Revocation

To force-sign-out a user everywhere (e.g., after a password change, suspected compromise, or account ban), revoke their refresh tokens:

```js
import { getAuth } from "firebase-admin/auth";

await getAuth().revokeRefreshTokens(uid);
```

Existing ID tokens remain valid until they expire (~1 hour) **unless** you check for revocation. Enable the check by passing `true`:

```js
try {
  const decoded = await getAuth().verifyIdToken(idToken, /* checkRevoked */ true);
} catch (error) {
  if (error.code === "auth/id-token-revoked") {
    // Force re-authentication
  }
}
```

`checkRevoked: true` compares the token's `auth_time` against the user's `tokensValidAfterTime`, at the cost of an extra lookup. Use it on sensitive operations.

### Token Lifecycle Summary

```
sign in ──> ID token (1h) ──┐
                            ├─ getIdToken() ──> backend verifyIdToken()
refresh token ──(silent)────┘
                            └─ revokeRefreshTokens() invalidates future refreshes
```

### Key Takeaways

- An **ID token** is a signed **JWT (~1 hour)** carrying verified claims; get it client-side with `getIdToken()`.
- **Always** verify it server-side with `adminAuth.verifyIdToken(idToken)` — never trust raw `uid`s or unverified JWTs.
- Verification validates signature, `exp`, `iat`, `aud` (projectId), and `iss`; the decoded claims are your authorization source of truth.
- For SSR apps, exchange the ID token for an **HttpOnly session cookie** via `createSessionCookie` / `verifySessionCookie`.
- `verifyIdToken` skips revocation by default; pass **`checkRevoked: true`** and use **`revokeRefreshTokens(uid)`** for forced sign-out.
- In non-Node runtimes, verify RS256 JWTs against Google's public keys honoring cache headers.
