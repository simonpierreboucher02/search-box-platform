# Firebase Authentication
## 8. Custom Claims, Roles & Security-Rules Integration

Authentication answers "who are you?"; **authorization** answers "what are you allowed to do?". Firebase implements authorization with **custom claims** — small, signed attributes you attach to a user that flow into their ID token and into **Firebase Security Rules**. This chapter shows how to build **role-based access control (RBAC)** with claims and enforce it across Firestore, Storage, and your own backend.

### What Are Custom Claims?

The Admin SDK lets you define custom attributes on user accounts, enabling access-control strategies such as **role-based access control**. Because they can carry sensitive authorization data, custom claims must **only** be set from a privileged server environment using the Admin SDK — never from the client.

Once set, the claims propagate into the user's **ID token** the next time a token is issued, where both your backend (`verifyIdToken`) and Security Rules can read them.

### Setting Custom Claims

Use `setCustomUserClaims(uid, claims)` from the Admin SDK:

```js
import { getAuth } from "firebase-admin/auth";

const adminAuth = getAuth();

// Promote a user to admin
await adminAuth.setCustomUserClaims(uid, { admin: true });

// Assign a role and tenant
await adminAuth.setCustomUserClaims(uid, { role: "editor", tenantId: "acme" });
```

> Setting claims **overwrites** the entire custom-claims object. To add a claim without losing existing ones, merge first (see below).

### Constraints on Custom Claims

| Constraint | Detail |
| --- | --- |
| **Size** | Must not exceed **1000 bytes** total |
| **Serialization** | Must be JSON-serializable |
| **Allowed types** | strings, numbers, booleans, arrays, objects, null |
| **Reserved names** | OIDC-reserved keys (`iss`, `aud`, `sub`, `exp`, `iat`, `auth_time`, `firebase`, etc.) are not allowed |
| **Source** | Server-only via Admin SDK |

Keep claims **small and stable** (roles, tier, tenant) — not large or frequently changing data, which belongs in a database.

### Updating Claims Incrementally

Read the existing claims, modify, then write them back so you don't clobber other roles:

```js
import { getAuth } from "firebase-admin/auth";

async function addRole(uid, newRole) {
  const adminAuth = getAuth();
  const user = await adminAuth.getUser(uid);
  const existing = user.customClaims || {};

  const roles = new Set(existing.roles || []);
  roles.add(newRole);

  await adminAuth.setCustomUserClaims(uid, {
    ...existing,
    roles: [...roles],
  });
}
```

### Propagating Claims to the Client

Newly set claims appear in the ID token **the next time it is refreshed** (within ~1 hour, or immediately if you force it). After changing a user's claims server-side, have the client refresh its token:

```js
import { getAuth, getIdTokenResult } from "firebase/auth";

// Force-refresh so new claims are reflected now
await getAuth().currentUser.getIdToken(true);

const result = await getIdTokenResult(getAuth().currentUser);
if (result.claims.admin === true) {
  showAdminPanel();
}
```

A common pattern: after an admin changes someone's role, set a flag in the database that the client watches, then call `getIdToken(true)` to pick up the new claims without waiting an hour.

### Enforcing Claims on Your Backend

Inside route handlers, read the verified claims (Chapter 7) to authorize:

```js
import { getAuth } from "firebase-admin/auth";

async function requireAdmin(req, res, next) {
  try {
    const decoded = await getAuth().verifyIdToken(req.token);
    if (decoded.admin !== true) {
      return res.status(403).json({ error: "Forbidden" });
    }
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
}
```

### Claims in Firestore Security Rules

Security Rules run on Firebase's servers and verify the caller's ID token automatically. Custom claims are exposed under `request.auth.token`:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Anyone signed in can read their own profile
    match /users/{userId} {
      allow read, write: if request.auth != null
                         && request.auth.uid == userId;
    }

    // Only admins can write to /config
    match /config/{doc} {
      allow read: if request.auth != null;
      allow write: if request.auth.token.admin == true;
    }

    // Role-based access to articles
    match /articles/{id} {
      allow read: if true;
      allow create, update: if request.auth.token.role in ['editor', 'admin'];
      allow delete: if request.auth.token.role == 'admin';
    }
  }
}
```

Key Security Rules building blocks:

| Expression | Meaning |
| --- | --- |
| `request.auth != null` | Caller is signed in |
| `request.auth.uid` | The verified user ID |
| `request.auth.token.<claim>` | A custom (or standard) claim |
| `request.auth.token.email_verified` | Whether email is verified |
| `request.auth.token.firebase.sign_in_provider` | Provider used |

### Claims in Cloud Storage Rules

The same `request.auth.token` is available in Storage rules:

```
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /uploads/{userId}/{fileName} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId
                   && request.resource.size < 10 * 1024 * 1024; // 10 MB
    }
    match /admin/{file=**} {
      allow read, write: if request.auth.token.admin == true;
    }
  }
}
```

### Designing an RBAC Model

A practical pattern for most apps:

1. Define a small set of **roles** (`viewer`, `editor`, `admin`).
2. Store the authoritative role mapping in a database (e.g., a `roles` collection) for auditability.
3. On role change, **sync** the role into custom claims with `setCustomUserClaims`.
4. Enforce in **Security Rules** for direct database/storage access and in **backend middleware** for API calls.
5. For multi-tenant apps, add a `tenantId` claim and scope every rule by it.

> Keep claims as the **fast-path cache** of authorization and the database as the **source of truth**, kept in sync server-side.

### Common Pitfalls

- **Setting claims from the client** — impossible and insecure; always use the Admin SDK.
- **Forgetting to refresh the token** — clients keep the old claims for up to an hour without `getIdToken(true)`.
- **Exceeding 1000 bytes** — store bulky data elsewhere.
- **Relying on `request.auth.token.email_verified` without enforcing verification** in your flows.

### Key Takeaways

- **Custom claims** carry authorization data (roles, tenant, tier) and are set **only** server-side via `setCustomUserClaims`.
- Claims are capped at **1000 bytes**, must be JSON-serializable, and overwrite the whole object — **merge** to update incrementally.
- New claims reach the client on the next token issue; force it with **`getIdToken(true)`**.
- Read claims server-side from the **verified** token and in **Security Rules** via `request.auth.token.<claim>`.
- Build **RBAC** with the database as source of truth and claims as the synced fast-path, enforced in both rules and backend middleware.
