# Firebase Authentication
## 9. Multi-Factor Auth & Security

**Multi-factor authentication (MFA)** dramatically raises account security by requiring a second factor beyond a password. This chapter covers Firebase's two MFA factors — **TOTP** (authenticator apps) and **SMS** — their enrollment and sign-in flows, plus the broader hardening features: App Check, email enumeration protection, blocking functions, and reCAPTCHA Enterprise.

### Prerequisites

MFA in Firebase requires the **Identity Platform** upgrade (Chapter 1). Two more requirements:

- The user's **email must be verified** — Firebase requires email verification before enrolling a second factor.
- SDK versions: **TOTP MFA** is supported on the modular Web SDK **v9.19.1+** and the **Admin Node.js SDK v11.6.0+**.

Enable the desired second factors under **Authentication → Sign-in method → Advanced / Multi-factor**.

### How MFA Works

MFA combines two factor categories:

1. **First factor** — something you know/have an account for (password, OAuth, etc.).
2. **Second factor** — a one-time code from an authenticator app (**TOTP**) or an **SMS** to a verified phone.

Intercepting an SMS or compromising a rotating TOTP code is far harder than stealing a password, so even a leaked password is insufficient to take over the account.

| Factor | Mechanism | Pros | Cons |
| --- | --- | --- | --- |
| **TOTP** | Authenticator app generates 6-digit codes every ~30s | No SMS cost, offline, phishing-resistant-ish | Requires app setup |
| **SMS** | Code texted to a verified phone | Familiar, no app | SMS cost & SIM-swap risk |

TOTP is generally the **recommended** default; offer SMS as a fallback.

### Enrolling a TOTP Second Factor

Enrollment generates a shared secret the user scans into an authenticator app (Google Authenticator, Authy, etc.), then confirms with a code.

```js
import {
  getAuth,
  multiFactor,
  TotpMultiFactorGenerator,
  TotpSecret,
} from "firebase/auth";

const auth = getAuth();
const user = auth.currentUser;

// 1. Get a multi-factor session
const mfaSession = await multiFactor(user).getSession();

// 2. Generate the TOTP secret
const totpSecret = await TotpMultiFactorGenerator.generateSecret(mfaSession);

// 3. Build a QR / otpauth URL for the authenticator app
const otpauthUrl = totpSecret.generateQrCodeUrl(
  user.email,
  "Your App Name"
);
// render otpauthUrl as a QR code for the user to scan

// 4. User enters the 6-digit code from their app
const assertion = TotpMultiFactorGenerator.assertionForEnrollment(
  totpSecret,
  verificationCodeFromUser
);

// 5. Complete enrollment
await multiFactor(user).enroll(assertion, "My Authenticator");
```

### Enrolling an SMS Second Factor

```js
import {
  getAuth,
  multiFactor,
  PhoneAuthProvider,
  PhoneMultiFactorGenerator,
  RecaptchaVerifier,
} from "firebase/auth";

const auth = getAuth();
const user = auth.currentUser;
const recaptcha = new RecaptchaVerifier(auth, "recaptcha", { size: "invisible" });

const mfaSession = await multiFactor(user).getSession();
const phoneProvider = new PhoneAuthProvider(auth);

const verificationId = await phoneProvider.verifyPhoneNumber(
  { phoneNumber: "+15145550123", session: mfaSession },
  recaptcha
);

const cred = PhoneAuthProvider.credential(verificationId, smsCodeFromUser);
const assertion = PhoneMultiFactorGenerator.assertion(cred);
await multiFactor(user).enroll(assertion, "My phone");
```

### Signing In with MFA

When a user with MFA enrolled signs in with their first factor, the call throws `auth/multi-factor-auth-required`. Catch it, resolve the second factor, and complete sign-in:

```js
import {
  getAuth,
  signInWithEmailAndPassword,
  getMultiFactorResolver,
  TotpMultiFactorGenerator,
} from "firebase/auth";

const auth = getAuth();

try {
  await signInWithEmailAndPassword(auth, email, password);
} catch (error) {
  if (error.code === "auth/multi-factor-auth-required") {
    const resolver = getMultiFactorResolver(auth, error);

    // Pick an enrolled factor (resolver.hints lists them)
    const hint = resolver.hints[0];

    if (hint.factorId === TotpMultiFactorGenerator.FACTOR_ID) {
      const assertion = TotpMultiFactorGenerator.assertionForSignIn(
        hint.uid,
        otpFromUser
      );
      const cred = await resolver.resolveSignIn(assertion);
      console.log("Signed in with MFA:", cred.user.uid);
    }
    // SMS path uses PhoneAuthProvider + PhoneMultiFactorGenerator similarly
  } else {
    throw error;
  }
}
```

### Managing Enrolled Factors

```js
const user = getAuth().currentUser;
const factors = multiFactor(user).enrolledFactors;
factors.forEach((f) => console.log(f.uid, f.displayName, f.factorId));

// Unenroll a factor
await multiFactor(user).unenroll(factors[0]);
```

### Broader Security Hardening

MFA is one layer. Combine it with these Firebase features:

| Feature | Protects against | Where to configure |
| --- | --- | --- |
| **App Check** | Bots/abuse calling your backend & Firebase services | Console + SDK; enforce on Auth, Firestore, etc. |
| **Email enumeration protection** | Probing which emails exist | On by default |
| **Password policy** | Weak passwords | Console (Identity Platform) |
| **SMS region policy** | SMS toll fraud / pumping | Auth settings allowlist |
| **reCAPTCHA Enterprise** | Credential stuffing, bot sign-ups | Auth settings |
| **Blocking functions** | Custom rules at sign-up / sign-in | Identity Platform + Cloud Functions |
| **Token revocation** | Compromised sessions | `revokeRefreshTokens` + `checkRevoked` |

#### App Check Example

App Check attests that requests originate from your genuine, untampered app (via reCAPTCHA on web, App Attest/Play Integrity on mobile):

```js
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";

initializeAppCheck(app, {
  provider: new ReCaptchaV3Provider("your-recaptcha-site-key"),
  isTokenAutoRefreshEnabled: true,
});
```

#### Blocking Functions (Identity Platform)

Run server-side logic during the auth lifecycle — e.g., block sign-ups from disallowed domains or require MFA enrollment:

```js
import { beforeUserCreated } from "firebase-functions/v2/identity";
import { HttpsError } from "firebase-functions/v2/identity";

export const enforceDomain = beforeUserCreated((event) => {
  const email = event.data.email || "";
  if (!email.endsWith("@yourcompany.com")) {
    throw new HttpsError("invalid-argument", "Unauthorized email domain");
  }
});
```

### MFA Best Practices

- **Require email verification** before enrollment (mandatory) and consider requiring MFA for privileged roles.
- Prefer **TOTP**; offer **SMS** as a fallback, not the primary factor.
- Provide **recovery options** (backup factors, support-assisted reset) to avoid lockouts.
- Pair MFA with **App Check** and **reCAPTCHA Enterprise** to block automated attacks before they reach auth.
- **Revoke tokens** when a user reports compromise.

### Key Takeaways

- MFA requires **Identity Platform** and a **verified email**; TOTP needs Web SDK **v9.19.1+** / Admin **v11.6.0+**.
- Firebase supports two second factors: **TOTP** (recommended) and **SMS** (fallback).
- Enroll via `multiFactor(user).getSession()` → generate assertion → `enroll`; sign in by catching **`auth/multi-factor-auth-required`** and using `getMultiFactorResolver`.
- Harden beyond MFA with **App Check**, **email enumeration protection**, **SMS region policy**, **reCAPTCHA Enterprise**, and **blocking functions**.
- Always provide **recovery paths** and revoke tokens on suspected compromise.
