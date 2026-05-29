# Firebase Authentication
## 3. Email/Password Authentication

Email/password is the most common sign-in method and a great place to learn the full account lifecycle: **create**, **sign in**, **verify email**, **reset password**, **change credentials**, and **handle errors**. This chapter covers all of it with the modular Web SDK, plus the password policy and security features Firebase provides.

### Enabling Email/Password

In **Firebase console → Authentication → Sign-in method**, enable the **Email/Password** provider. You can optionally enable **Email link (passwordless)** as a sub-option (covered in Chapter 5).

### Creating an Account

Use `createUserWithEmailAndPassword`. It both creates the account **and** signs the user in, returning a `UserCredential`:

```js
import {
  getAuth,
  createUserWithEmailAndPassword,
} from "firebase/auth";

const auth = getAuth();

async function register(email, password) {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const user = cred.user;
    console.log("Created:", user.uid, user.email);
    return user;
  } catch (error) {
    console.error(error.code, error.message);
    throw error;
  }
}
```

### Signing In

Use `signInWithEmailAndPassword`:

```js
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";

const auth = getAuth();

async function login(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}
```

On success the SDK persists the session (per your chosen persistence) and updates `auth.currentUser`.

### Signing Out

```js
import { getAuth, signOut } from "firebase/auth";

await signOut(getAuth());
```

Sign-out clears the local session and stops token refresh. It does **not** revoke the refresh token server-side (see Chapter 7 for revocation).

### Verifying Email Addresses

A newly created user has `emailVerified === false`. Trigger a verification email with `sendEmailVerification`:

```js
import { getAuth, sendEmailVerification } from "firebase/auth";

const user = getAuth().currentUser;
if (user && !user.emailVerified) {
  await sendEmailVerification(user, {
    url: "https://your-app.com/welcome", // continue URL after verification
    handleCodeInApp: false,
  });
}
```

After the user clicks the link, refresh their state to see the updated flag:

```js
await user.reload();
console.log(user.emailVerified); // true
```

> Best practice: **gate sensitive features behind `emailVerified`**, and enforce it on the backend by checking the `email_verified` claim in the verified ID token (Chapter 7).

### Resetting a Forgotten Password

`sendPasswordResetEmail` sends a reset link without requiring the user to be signed in:

```js
import { getAuth, sendPasswordResetEmail } from "firebase/auth";

async function forgotPassword(email) {
  await sendPasswordResetEmail(getAuth(), email, {
    url: "https://your-app.com/login",
  });
}
```

Firebase hosts the reset UI by default. You can customize email templates in the console or host your own action-handler page.

### Changing Email and Password

These operations require a **recent login** because they are security-sensitive:

```js
import {
  getAuth,
  updatePassword,
  verifyBeforeUpdateEmail,
} from "firebase/auth";

const user = getAuth().currentUser;

// Change password
await updatePassword(user, newPassword);

// Change email (sends verification to the new address first)
await verifyBeforeUpdateEmail(user, "new@example.com");
```

`verifyBeforeUpdateEmail` is the recommended, safer flow: the email is only changed **after** the user verifies the new address.

### Reauthentication

If a sensitive operation throws `auth/requires-recent-login`, reauthenticate with the user's credential, then retry:

```js
import {
  getAuth,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";

const user = getAuth().currentUser;
const credential = EmailAuthProvider.credential(user.email, currentPassword);

await reauthenticateWithCredential(user, credential);
await updatePassword(user, newPassword); // now succeeds
```

### Password Policy & Security

Firebase Authentication provides built-in protections:

- **Password policy** (Identity Platform): enforce minimum length, character classes (uppercase, lowercase, numeric, special), and a maximum length in the console. The client SDK validates against the policy at sign-up.
- **Email enumeration protection** (on by default): errors are generalized to `auth/invalid-credential` so attackers cannot tell whether an email is registered.
- **Abuse protection**: rate limiting and reCAPTCHA-backed defenses on auth endpoints.
- **App Check**: attest that requests come from your genuine app.

### Common Error Codes

Handle these `error.code` values for a good UX:

| Error code | Meaning | Typical handling |
| --- | --- | --- |
| `auth/email-already-in-use` | Email is registered | Suggest sign-in / reset |
| `auth/invalid-email` | Malformed email | Inline validation message |
| `auth/weak-password` | Below policy minimum | Show policy requirements |
| `auth/invalid-credential` | Wrong email or password (generalized) | Generic "check your details" |
| `auth/user-disabled` | Account disabled by admin | Contact support |
| `auth/too-many-requests` | Rate limited | Ask user to wait / add CAPTCHA |
| `auth/requires-recent-login` | Sensitive op needs reauth | Trigger reauthentication |
| `auth/network-request-failed` | Connectivity issue | Retry with backoff |

```js
try {
  await signInWithEmailAndPassword(auth, email, password);
} catch (error) {
  switch (error.code) {
    case "auth/invalid-credential":
      showError("Incorrect email or password.");
      break;
    case "auth/too-many-requests":
      showError("Too many attempts. Try again later.");
      break;
    default:
      showError("Sign-in failed. Please try again.");
  }
}
```

### Deleting an Account

```js
import { getAuth, deleteUser } from "firebase/auth";

await deleteUser(getAuth().currentUser); // may require recent login
```

For server-initiated deletion (e.g., GDPR requests), use the Admin SDK `deleteUser(uid)`.

### Key Takeaways

- `createUserWithEmailAndPassword` creates **and** signs in; `signInWithEmailAndPassword` signs in an existing user.
- Send and enforce **email verification**; gate sensitive features on `emailVerified` (and the `email_verified` claim server-side).
- Use `sendPasswordResetEmail` for forgotten passwords and `verifyBeforeUpdateEmail` to change emails safely.
- Sensitive operations throw `auth/requires-recent-login`; resolve with **reauthentication**.
- **Email enumeration protection** generalizes errors to `auth/invalid-credential` — design your UX around generic messaging.
- Configure a **password policy** and **App Check** for stronger account security.
