# AWS Cognito
## 3. Sign-Up and Sign-In Flows

This document covers the programmatic authentication flows of a Cognito **user pool** when you build your **own UI** (as opposed to managed login, covered in document 04). We focus on the `cognito-idp` API: registration, confirmation, and the authentication flows **USER_SRP_AUTH** and **USER_PASSWORD_AUTH**.

### The Sign-Up Lifecycle

```
SignUp → (email/SMS code sent) → ConfirmSignUp → user CONFIRMED → InitiateAuth
```

A new self-service user moves through these statuses: `UNCONFIRMED` → `CONFIRMED`. Admin-created users start as `FORCE_CHANGE_PASSWORD`.

#### 1. SignUp

For a **public client without a secret**:

```bash
aws cognito-idp sign-up \
  --client-id 1example23456789 \
  --username "alice@example.com" \
  --password "Sup3rStr0ng!Pass" \
  --user-attributes Name=email,Value=alice@example.com Name=name,Value="Alice"
```

If the app client **has a secret**, you must pass a **SecretHash** = Base64(HMAC-SHA256(`username + clientId`, `clientSecret`)).

```js
import crypto from "crypto";

function secretHash(username, clientId, clientSecret) {
  return crypto
    .createHmac("sha256", clientSecret)
    .update(username + clientId)
    .digest("base64");
}
```

#### 2. ConfirmSignUp

Cognito sends a confirmation code (via the auto-verified email/SMS). The user submits it:

```bash
aws cognito-idp confirm-sign-up \
  --client-id 1example23456789 \
  --username "alice@example.com" \
  --confirmation-code 123456
```

Resend the code with `resend-confirmation-code` if it expired.

### Authentication Flows Overview

`InitiateAuth` (public/client-side) and `AdminInitiateAuth` (server-side) start sign-in by declaring an **AuthFlow**:

| AuthFlow | API | Password on the wire? | Notes |
|----------|-----|-----------------------|-------|
| `USER_SRP_AUTH` | InitiateAuth | **No** (SRP proof only) | Recommended for clients |
| `USER_PASSWORD_AUTH` | InitiateAuth | Yes (TLS-protected) | Simple; needs flag enabled |
| `ADMIN_USER_PASSWORD_AUTH` | AdminInitiateAuth | Yes | Server-side only |
| `REFRESH_TOKEN_AUTH` | Both | n/a | Renew tokens |
| `CUSTOM_AUTH` | Both | Depends | Lambda-driven challenges |

> `ADMIN_USER_PASSWORD_AUTH` is **only** valid for `AdminInitiateAuth`, not `InitiateAuth`.

### USER_PASSWORD_AUTH (Simple Flow)

The password is sent to Cognito over TLS. Simplest to implement, but the plaintext password leaves the client.

```js
import {
  CognitoIdentityProviderClient,
  InitiateAuthCommand,
} from "@aws-sdk/client-cognito-identity-provider";

const client = new CognitoIdentityProviderClient({ region: "us-east-1" });

const res = await client.send(
  new InitiateAuthCommand({
    AuthFlow: "USER_PASSWORD_AUTH",
    ClientId: "1example23456789",
    AuthParameters: {
      USERNAME: "alice@example.com",
      PASSWORD: "Sup3rStr0ng!Pass",
      // SECRET_HASH: "<base64>"  // only if the client has a secret
    },
  })
);

console.log(res.AuthenticationResult?.IdToken);
console.log(res.AuthenticationResult?.AccessToken);
console.log(res.AuthenticationResult?.RefreshToken);
```

Requires `ALLOW_USER_PASSWORD_AUTH` on the app client.

### USER_SRP_AUTH (Secure Remote Password)

**SRP** is a password-authenticated key agreement protocol. The password is **never transmitted** — even over TLS. The flow is a two-step challenge/response:

1. The app calls `InitiateAuth` with `AuthFlow=USER_SRP_AUTH` and an SRP public value `SRP_A`.
2. Cognito returns a `PASSWORD_VERIFIER` challenge with `SRP_B` and a salt.
3. The app computes the proof and answers with `RespondToAuthChallenge`.

SRP math is intricate, so **do not implement it by hand**. Use a library:

- **Amplify Auth** (`aws-amplify`) — handles SRP transparently.
- The lower-level `amazon-cognito-identity-js` library.

```js
import { Amplify } from "aws-amplify";
import { signIn } from "aws-amplify/auth";

Amplify.configure({
  Auth: {
    Cognito: {
      userPoolId: "us-east-1_aB3cD4eF5",
      userPoolClientId: "1example23456789",
    },
  },
});

// Amplify uses USER_SRP_AUTH by default
const { isSignedIn, nextStep } = await signIn({
  username: "alice@example.com",
  password: "Sup3rStr0ng!Pass",
});
```

Requires `ALLOW_USER_SRP_AUTH` on the app client.

### Choice-Based Authentication (USER_AUTH)

Newer Cognito supports a **choice-based flow** (`USER_AUTH`) that lets a user select among available factors (password, SRP password, passwordless email/SMS one-time code, or passkey/WebAuthn). The mapping:

| Choice-based name | Equivalent classic flow |
|-------------------|--------------------------|
| `PASSWORD` | USER_PASSWORD_AUTH |
| `PASSWORD_SRP` | USER_SRP_AUTH |
| `EMAIL_OTP` / `SMS_OTP` | passwordless |
| `WEB_AUTHN` | passkey |

```js
const res = await client.send(
  new InitiateAuthCommand({
    AuthFlow: "USER_AUTH",
    ClientId: "1example23456789",
    AuthParameters: { USERNAME: "alice@example.com", PREFERRED_CHALLENGE: "WEB_AUTHN" },
  })
);
```

### Handling Challenges

`InitiateAuth` may return a `ChallengeName` instead of tokens. Common ones:

| ChallengeName | Meaning | Respond with |
|---------------|---------|--------------|
| `NEW_PASSWORD_REQUIRED` | Admin-created user must reset | `RespondToAuthChallenge` with `NEW_PASSWORD` |
| `SMS_MFA` / `SOFTWARE_TOKEN_MFA` | MFA code required | the user's code |
| `MFA_SETUP` | First-time TOTP setup | associate then verify |
| `PASSWORD_VERIFIER` | SRP step 2 | SRP proof |

```js
import { RespondToAuthChallengeCommand } from "@aws-sdk/client-cognito-identity-provider";

await client.send(
  new RespondToAuthChallengeCommand({
    ClientId: "1example23456789",
    ChallengeName: "NEW_PASSWORD_REQUIRED",
    Session: res.Session,
    ChallengeResponses: {
      USERNAME: "alice@example.com",
      NEW_PASSWORD: "Brand-New-Pass99!",
    },
  })
);
```

### Forgot / Reset Password

```bash
# Step 1: trigger a recovery code
aws cognito-idp forgot-password \
  --client-id 1example23456789 \
  --username "alice@example.com"

# Step 2: submit the code and new password
aws cognito-idp confirm-forgot-password \
  --client-id 1example23456789 \
  --username "alice@example.com" \
  --confirmation-code 654321 \
  --password "Recovered-Pass77!"
```

### Sign-Out and Token Revocation

```js
import { GlobalSignOutCommand, RevokeTokenCommand } from "@aws-sdk/client-cognito-identity-provider";

// Invalidate all access/refresh tokens for the user's sessions
await client.send(new GlobalSignOutCommand({ AccessToken: accessToken }));

// Or revoke a specific refresh token (and its descendants)
await client.send(
  new RevokeTokenCommand({ Token: refreshToken, ClientId: "1example23456789" })
);
```

Note: revoking tokens invalidates **access and refresh** tokens, but **ID tokens cannot be revoked** — keep their lifetime short.

### Key Takeaways

- Self-service sign-up is `SignUp` → `ConfirmSignUp`; admin-created users start in `FORCE_CHANGE_PASSWORD`.
- Prefer **USER_SRP_AUTH** — the password never crosses the network; use a library (Amplify / `amazon-cognito-identity-js`), do not hand-roll SRP.
- **USER_PASSWORD_AUTH** sends the password over TLS; simpler but enable it deliberately.
- App clients **with a secret** require a **SecretHash** on every relevant call.
- `InitiateAuth` can return a **challenge** (MFA, NEW_PASSWORD_REQUIRED) instead of tokens — handle it with `RespondToAuthChallenge`.
- The newer **USER_AUTH** choice-based flow unifies passwords, passwordless OTP, and passkeys.
- You can **revoke refresh/access tokens** but not ID tokens, so keep ID token lifetime short.
