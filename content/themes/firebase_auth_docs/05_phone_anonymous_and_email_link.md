# Firebase Authentication
## 5. Phone Auth, Anonymous & Email-Link

Beyond passwords and OAuth, Firebase offers three flexible sign-in methods: **phone (SMS)**, **anonymous** (zero-friction guest sessions), and **email-link** (passwordless magic links). Each solves a distinct UX problem, and they compose nicely — for example, upgrading an anonymous guest into a permanent account. This chapter covers all three.

### Phone Number Authentication

Phone auth signs users in via an SMS one-time code. It is popular in markets where phone numbers are the primary identity. Enable **Phone** in the console's sign-in methods. Phone auth on the web requires a **reCAPTCHA verifier** to prevent abuse.

#### Setting Up the reCAPTCHA Verifier

```js
import { getAuth, RecaptchaVerifier } from "firebase/auth";

const auth = getAuth();

// "invisible" runs in the background; "normal" shows a checkbox widget
const recaptchaVerifier = new RecaptchaVerifier(auth, "recaptcha-container", {
  size: "invisible",
  callback: () => {
    // reCAPTCHA solved — proceed
  },
});
```

#### Sending and Confirming the Code

```js
import { getAuth, signInWithPhoneNumber } from "firebase/auth";

const auth = getAuth();

async function startPhoneSignIn(phoneNumber) {
  // phoneNumber must be E.164 format, e.g. "+15145550123"
  const confirmationResult = await signInWithPhoneNumber(
    auth,
    phoneNumber,
    recaptchaVerifier
  );
  // Save it so you can confirm the code the user types
  window.confirmationResult = confirmationResult;
}

async function confirmCode(code) {
  const result = await window.confirmationResult.confirm(code);
  return result.user; // signed in
}
```

#### Phone Auth Best Practices

- Always use **E.164** formatting (`+<country><number>`).
- Configure **test phone numbers** in the console for development so you don't burn real SMS quota.
- SMS has cost and abuse risk; Firebase applies a **blocking SMS region policy** by default — explicitly allow the regions you serve under **Authentication → Settings → SMS region policy**.
- Combine with **App Check** to deter SMS-pumping fraud.

| Concern | Mitigation |
| --- | --- |
| SMS toll fraud | Region policy allowlist + App Check |
| Bots | reCAPTCHA verifier |
| Dev cost | Test phone numbers |
| Delivery failures | Allow resend with backoff |

### Anonymous Authentication

Anonymous auth creates a temporary account with a real `uid` but no credentials. It lets guests use your app (saving carts, drafts, progress) before committing to sign up — and that data can be preserved when they upgrade.

```js
import { getAuth, signInAnonymously } from "firebase/auth";

const auth = getAuth();
const cred = await signInAnonymously(auth);
console.log(cred.user.uid, cred.user.isAnonymous); // true
```

Enable **Anonymous** in the console first. The session persists like any other; `user.isAnonymous` is `true` until you upgrade it.

#### Upgrading an Anonymous User

The killer feature: convert the guest into a permanent account **without losing the `uid`** by linking a credential.

```js
import {
  getAuth,
  EmailAuthProvider,
  linkWithCredential,
  GoogleAuthProvider,
  linkWithPopup,
} from "firebase/auth";

const auth = getAuth();
const user = auth.currentUser; // the anonymous user

// Upgrade with email/password
const cred = EmailAuthProvider.credential(email, password);
const result = await linkWithCredential(user, cred);
console.log(result.user.isAnonymous); // now false, same uid

// Or upgrade with a federated provider
await linkWithPopup(auth.currentUser, new GoogleAuthProvider());
```

If the credential already belongs to another account, you'll get `auth/credential-already-in-use`; handle it by signing the user into the existing account and migrating data as needed.

### Email Link (Passwordless) Authentication

Email-link sign-in emails the user a single-use **magic link**. Clicking it authenticates them — no password to remember. Enable **Email/Password → Email link (passwordless sign-in)** in the console.

#### Step 1 — Send the Link

```js
import { getAuth, sendSignInLinkToEmail } from "firebase/auth";

const auth = getAuth();

const actionCodeSettings = {
  url: "https://your-app.com/finishSignIn", // must be an authorized domain
  handleCodeInApp: true, // required for email-link
};

async function sendLink(email) {
  await sendSignInLinkToEmail(auth, email, actionCodeSettings);
  // Persist the email locally to complete sign-in on return
  window.localStorage.setItem("emailForSignIn", email);
}
```

#### Step 2 — Complete Sign-In on Return

```js
import {
  getAuth,
  isSignInWithEmailLink,
  signInWithEmailLink,
} from "firebase/auth";

const auth = getAuth();

async function completeSignIn() {
  if (!isSignInWithEmailLink(auth, window.location.href)) return;

  let email = window.localStorage.getItem("emailForSignIn");
  if (!email) {
    // Opened on a different device — prompt the user to re-enter it
    email = window.prompt("Please confirm your email");
  }

  const result = await signInWithEmailLink(auth, email, window.location.href);
  window.localStorage.removeItem("emailForSignIn");
  return result.user;
}
```

`handleCodeInApp: true` is **mandatory** for email-link. The `url` must be on your **authorized domains** list.

### Choosing the Right Method

| Method | Credential stored? | Friction | Best for |
| --- | --- | --- | --- |
| **Phone** | Phone number | Medium (SMS code) | Mobile-first markets, 2FA |
| **Anonymous** | None | Zero | Guest/trial flows, deferred sign-up |
| **Email-link** | None (link only) | Low | Passwordless apps, fewer support tickets |

These can be combined: anonymous guest → later linked to phone, email-link, or OAuth, all under one `uid`.

### Key Takeaways

- **Phone auth** on web needs a **RecaptchaVerifier** and **E.164** numbers; protect quota with **test numbers**, the **SMS region policy**, and **App Check**.
- **Anonymous auth** gives guests a real `uid`; **upgrade** them with `linkWithCredential` / `linkWithPopup` to preserve their data.
- **Email-link** sends a single-use magic link; it requires `handleCodeInApp: true` and a two-step send/complete flow.
- Store the email locally before sending the link so you can finish sign-in when the user returns.
- All three methods integrate with the same auth state, persistence, and token model as the rest of Firebase Auth.
