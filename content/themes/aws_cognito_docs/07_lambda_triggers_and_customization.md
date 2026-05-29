# AWS Cognito
## 7. Lambda Triggers and Customization

Cognito user pools expose **Lambda triggers** — functions Cognito invokes synchronously at key points in the user lifecycle. Triggers let you customize, augment, or veto behavior: validate sign-ups, add custom token claims, migrate legacy users, build custom authentication challenges, and send your own emails/SMS. This document catalogs every trigger and shows production-grade handlers.

### How Triggers Work

Cognito invokes your function **synchronously** and waits for the response (except custom sender triggers, which are different). Your function receives an **event** describing the request, mutates the `response` object, and returns the entire event. Constraints:

- The function **must respond within 5 seconds** (except custom sender triggers).
- Throwing an error or returning an error generally **aborts** the operation (e.g., denies sign-up/sign-in).
- The function must be in the **same Region** as the user pool, and Cognito needs permission to invoke it.

### Complete Trigger Catalog

| Category | Trigger | When it fires |
|----------|---------|---------------|
| Sign-up | **Pre sign-up** | Before a user is created (self-service, federated first sign-in, AdminCreateUser) |
| Sign-up | **Post confirmation** | After a user confirms sign-up |
| Authentication | **Pre authentication** | Before sign-in is attempted |
| Authentication | **Post authentication** | After successful sign-in |
| Custom auth | **Define auth challenge** | Orchestrates the custom challenge sequence |
| Custom auth | **Create auth challenge** | Generates a challenge |
| Custom auth | **Verify auth challenge response** | Validates the user's answer |
| Tokens | **Pre token generation** | Before ID/access tokens are issued |
| Migration | **User migration** | On sign-in/forgot-password for a non-existent user |
| Messaging | **Custom message** | Customize email/SMS body and subject |
| Messaging | **Custom email sender** | Delegate email delivery to your code |
| Messaging | **Custom SMS sender** | Delegate SMS delivery to your code |

### Pre Sign-Up: Validate or Auto-Confirm

Fires immediately before user creation. Use it to enforce a domain allow-list, deny disposable emails, or auto-confirm trusted users.

```js
export const handler = async (event) => {
  const email = event.request.userAttributes.email || "";

  // Deny sign-ups outside the corporate domain
  if (!email.endsWith("@acme.com")) {
    throw new Error("Only @acme.com email addresses may register.");
  }

  // Optionally auto-confirm and auto-verify trusted users
  event.response.autoConfirmUser = true;
  event.response.autoVerifyEmail = true;

  return event; // returning aborts on thrown error
};
```

### Post Confirmation: Provision Downstream State

Fires after a user confirms. Common use: create the user's row in your database or add them to a group.

```js
import { CognitoIdentityProviderClient, AdminAddUserToGroupCommand }
  from "@aws-sdk/client-cognito-identity-provider";

const cip = new CognitoIdentityProviderClient({});

export const handler = async (event) => {
  await cip.send(new AdminAddUserToGroupCommand({
    UserPoolId: event.userPoolId,
    Username: event.userName,
    GroupName: "free-tier",
  }));
  return event;
};
```

### Pre Authentication / Post Authentication

**Pre authentication** can deny a sign-in (e.g., account flagged) or record preparatory data. **Post authentication** runs after success — useful for audit logging or last-login tracking.

```js
export const handler = async (event) => {
  if (event.request.userAttributes["custom:status"] === "suspended") {
    throw new Error("Account is suspended.");
  }
  return event;
};
```

### Pre Token Generation: Customize Claims

The most-used trigger. It can **add, modify, and remove** claims before tokens are issued. There are two event versions:

| Version | Capability |
|---------|------------|
| **V1** | Customize **ID token** claims (`userAttributes`, `groupConfiguration`, `clientMetadata`) |
| **V2 / V2_0** | Adds **access token** claim and **scope** customization (`scope` in request) |

Select the version on the trigger config (`LambdaConfig.PreTokenGenerationConfig.LambdaVersion = V2_0`).

```js
// Pre token generation V2: add claims to both tokens
export const handler = async (event) => {
  event.response = {
    claimsAndScopeOverrideDetails: {
      idTokenGeneration: {
        claimsToAddOrOverride: {
          tenant_id: event.request.userAttributes["custom:tenant_id"] || "none",
        },
      },
      accessTokenGeneration: {
        claimsToAddOrOverride: { role: "editor" },
        scopesToAdd: ["acme/read", "acme/write"],
      },
    },
  };
  return event;
};
```

You cannot override reserved claims such as `sub`, `iss`, `exp`, `aud`, or `token_use`.

### User Migration: Seamless Legacy Import

Fires when a user that does not yet exist in the pool tries to sign in or reset a password. Authenticate against your **legacy** system, and Cognito creates the user transparently on success.

```js
export const handler = async (event) => {
  if (event.triggerSource === "UserMigration_Authentication") {
    const ok = await legacyAuth(event.userName, event.request.password);
    if (!ok) throw new Error("Bad credentials");

    event.response.userAttributes = { email: event.userName, email_verified: "true" };
    event.response.finalUserStatus = "CONFIRMED";
    event.response.messageAction = "SUPPRESS";
  }
  return event;
};
```

### Custom Authentication Challenge (Passwordless / OTP)

Three triggers cooperate to build a custom flow (e.g., email a one-time code):

1. **Define auth challenge** — decides the next step (`CUSTOM_CHALLENGE`, issue tokens, or fail).
2. **Create auth challenge** — generates the challenge (e.g., a 6-digit code, sends the email).
3. **Verify auth challenge response** — checks the user's answer.

```js
// Define auth challenge (simplified single-step OTP)
export const handler = async (event) => {
  const { session } = event.request;
  if (session.length === 0) {
    event.response.issueTokens = false;
    event.response.failAuthentication = false;
    event.response.challengeName = "CUSTOM_CHALLENGE";
  } else if (session.length === 1 && session[0].challengeResult === true) {
    event.response.issueTokens = true;
    event.response.failAuthentication = false;
  } else {
    event.response.issueTokens = false;
    event.response.failAuthentication = true;
  }
  return event;
};
```

> Note: Cognito's newer **native passwordless** (email OTP, SMS OTP, passkeys) often removes the need for hand-built custom auth — prefer native passwordless when it fits.

### Custom Message: Branding Emails/SMS

```js
export const handler = async (event) => {
  if (event.triggerSource === "CustomMessage_SignUp") {
    event.response.emailSubject = "Welcome to Acme — confirm your email";
    event.response.emailMessage =
      `Your verification code is ${event.request.codeParameter}.`;
  }
  return event;
};
```

`codeParameter` and `usernameParameter` are placeholders Cognito substitutes.

### Custom Email / SMS Sender

These triggers (encrypted with a KMS key) hand off delivery to **your** provider (e.g., SES, a third-party SMS gateway). Unlike other triggers they are invoked **asynchronously** and you decrypt the code with the AWS Encryption SDK.

### Wiring a Trigger to a Pool

```bash
aws cognito-idp update-user-pool \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --lambda-config '{
    "PreSignUp": "arn:aws:lambda:us-east-1:111122223333:function:acmePreSignUp",
    "PreTokenGenerationConfig": {
      "LambdaArn": "arn:aws:lambda:us-east-1:111122223333:function:acmePreToken",
      "LambdaVersion": "V2_0"
    }
  }'
```

Grant Cognito permission to invoke the function:

```bash
aws lambda add-permission \
  --function-name acmePreSignUp \
  --statement-id CognitoInvoke \
  --action lambda:InvokeFunction \
  --principal cognito-idp.amazonaws.com \
  --source-arn arn:aws:cognito-idp:us-east-1:111122223333:userpool/us-east-1_aB3cD4eF5
```

### Key Takeaways

- Triggers are **synchronous** functions (5-second limit, except custom senders); throwing an error **aborts** the operation.
- **Pre sign-up** validates/auto-confirms; **post confirmation** provisions downstream state.
- **Pre token generation** is the go-to for **custom claims**; use **V2** to also customize access-token claims and scopes; reserved claims cannot be overridden.
- **User migration** imports legacy users transparently on first sign-in.
- **Custom auth** triggers (define/create/verify) build challenge flows, but prefer **native passwordless** (OTP, passkeys) when possible.
- **Custom message** brands emails/SMS; **custom email/SMS sender** delegates delivery (async, KMS-encrypted).
- Wire triggers via `update-user-pool --lambda-config` and grant `cognito-idp.amazonaws.com` invoke permission.
