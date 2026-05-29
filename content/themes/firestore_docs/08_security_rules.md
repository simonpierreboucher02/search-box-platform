# Firebase Firestore
## 8. Security Rules

**Cloud Firestore Security Rules** are the primary way to secure data accessed directly by mobile and web clients. They run on Google's servers and enforce **who can read and write what**, completely independent of your client code. Rules are not filters — a request that violates the rules is **rejected outright**.

> **Critical:** The **Admin SDK** (and trusted server environments) **bypasses Security Rules** entirely. Rules protect only **direct client SDK access**.

### Rules Structure

Rules live in `firestore.rules` and are deployed with the CLI. Every ruleset declares a version and matches **paths** to operations.

```
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {

    // match a specific collection's documents
    match /cities/{cityId} {
      allow read: if true;                 // public read
      allow write: if request.auth != null; // only signed-in users write
    }
  }
}
```

- `rules_version = '2'` enables features like **collection group** rule matching and recursive wildcards.
- `match /databases/{database}/documents` is the standard root.
- `{cityId}` is a **wildcard** that captures the document ID as a variable.

### Operation Granularity

`read` and `write` are coarse aliases. You can target finer operations:

| Coarse | Expands to |
|--------|-----------|
| `read` | `get` (single doc), `list` (query/collection) |
| `write` | `create`, `update`, `delete` |

```
match /posts/{postId} {
  allow get: if true;
  allow list: if request.auth != null;
  allow create: if request.auth != null;
  allow update: if request.auth.uid == resource.data.authorId;
  allow delete: if request.auth.token.admin == true;
}
```

### The `request` and `resource` Objects

Rules conditions reference two key objects:

| Object | Meaning |
|--------|---------|
| `request.auth` | Authentication state: `null` if signed out, else `{ uid, token }`. |
| `request.auth.uid` | The signed-in user's unique ID. |
| `request.auth.token` | Auth token claims (email, custom claims, etc.). |
| `request.resource.data` | The document data **as it will be after** the write. |
| `resource.data` | The document data **as it currently exists** in the database. |
| `request.time` | The server timestamp of the request. |

### Common Patterns

#### Require authentication

```
allow read, write: if request.auth != null;
```

#### Users can only access their own data

A foundational pattern — match the document's owner field or path segment to the requester's UID:

```
match /users/{userId} {
  allow read, write: if request.auth != null && request.auth.uid == userId;
}
```

#### Owner-based access on a data field

```
match /posts/{postId} {
  allow read: if true;
  allow update, delete: if request.auth.uid == resource.data.authorId;
  allow create: if request.auth.uid == request.resource.data.authorId;
}
```

#### Role-based access with custom claims

Custom claims are set via the Admin SDK and surface in `request.auth.token`:

```
allow write: if request.auth.token.admin == true;
allow read:  if request.auth.token.role in ['editor', 'viewer'];
```

### Reusable Functions

Wrap repeated logic in **functions** to keep rules DRY and readable:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isSignedIn() {
      return request.auth != null;
    }
    function isOwner(userId) {
      return isSignedIn() && request.auth.uid == userId;
    }
    function isAdmin() {
      return isSignedIn() && request.auth.token.admin == true;
    }

    match /users/{userId} {
      allow read:  if isOwner(userId) || isAdmin();
      allow write: if isOwner(userId);
    }
  }
}
```

### Data Validation in Rules

Rules can enforce **schema and value constraints** on writes using `request.resource.data`:

```
match /reviews/{reviewId} {
  allow create: if request.auth != null
    && request.resource.data.rating is int
    && request.resource.data.rating >= 1
    && request.resource.data.rating <= 5
    && request.resource.data.text.size() < 1000
    && request.resource.data.authorId == request.auth.uid
    && request.resource.data.keys().hasAll(['rating', 'text', 'authorId']);
}
```

Useful validation helpers: `is` (type check), `.size()`, `.keys()`, `.hasAll([...])`, `.hasOnly([...])`, `.matches(regex)`.

### Accessing Other Documents in Rules

You can read other documents to make authorization decisions with `get()` and `exists()`:

```
match /rooms/{roomId}/messages/{msgId} {
  allow read: if get(/databases/$(database)/documents/rooms/$(roomId))
                   .data.members[request.auth.uid] == true;
}
```

> **Billing note:** every `get()`/`exists()` call in a rule is **billed as a document read**, even when the request is ultimately denied. Use them sparingly.

### Recursive Wildcards

Use `{document=**}` to apply rules to a document **and all its subcollections**:

```
match /users/{userId}/{document=**} {
  allow read, write: if request.auth.uid == userId;
}
```

### Collection Group Rules

To secure **collection group queries**, match the collection group explicitly (requires `rules_version = '2'`):

```
match /{path=**}/messages/{msgId} {
  allow read: if request.auth != null;
}
```

### Testing & Deploying Rules

Treat rules like application code: **version them, test them, and run tests in CI.**

- **Emulator + unit tests** with `@firebase/rules-unit-testing`:

```javascript
import { assertFails, assertSucceeds, initializeTestEnvironment }
  from "@firebase/rules-unit-testing";
```

- **Rules Playground** in the Firebase Console for ad-hoc checks.
- Deploy with the CLI:

```bash
firebase deploy --only firestore:rules
```

### Security Best Practices

- Start with **deny by default** (least privilege) and explicitly allow only what's needed.
- **Never ship test-mode rules** (`allow read, write: if true;`) to production.
- Validate **data shape and ownership** on writes, not just authentication.
- Use **custom claims** for roles instead of storing role flags clients can spoof.
- Minimize `get()`/`exists()` calls — they cost reads even on denial.
- Keep secrets and authorization **server-side** (Admin SDK / Cloud Functions) for sensitive logic.

### Key Takeaways

- Security Rules enforce access control on **direct client access**; the **Admin SDK bypasses** them.
- Match **paths** to operations (`get`/`list`/`create`/`update`/`delete`) and use **wildcards**.
- Use `request.auth`, `resource.data`, and `request.resource.data` to write **ownership** and **validation** conditions.
- Factor logic into **reusable functions**; use **custom claims** for roles.
- `get()`/`exists()` in rules are **billed reads**; recursive wildcards (`{document=**}`) cover subcollections.
- **Test rules** with the emulator and CI, deploy via `firebase deploy --only firestore:rules`, and never ship open test-mode rules.
