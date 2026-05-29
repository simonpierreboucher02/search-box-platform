# AWS Cognito
## 9. Security, MFA, and Advanced Security Features

Authentication is only as strong as its weakest configuration. This document covers Cognito's defensive features: **multi-factor authentication (MFA)**, **passkeys/passwordless**, **threat protection** (formerly "advanced security"), **adaptive authentication**, and **AWS WAF** integration.

### Multi-Factor Authentication (MFA)

MFA requires a second factor beyond the password. User-pool MFA modes:

| Mode | Behavior |
|------|----------|
| `OFF` | No MFA |
| `OPTIONAL` | Users may enroll; near-zero adoption in practice |
| `ON` (REQUIRED) | All users must use MFA |

> Optional MFA results in near-zero adoption. For pools handling sensitive data, set MFA to **REQUIRED**.

Supported second factors:

- **TOTP (software token)** — authenticator apps (Google Authenticator, Authy, 1Password). Phishing-resistant-ish, no telecom cost.
- **SMS** — text message codes. Convenient but vulnerable to SIM swapping; least preferred.
- **Email** — one-time code by email (newer option).

Configure MFA and allowed factors:

```bash
aws cognito-idp set-user-pool-mfa-config \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --mfa-configuration ON \
  --software-token-mfa-configuration Enabled=true \
  --email-mfa-configuration Enabled=true
```

#### Enrolling TOTP

```js
import {
  AssociateSoftwareTokenCommand,
  VerifySoftwareTokenCommand,
} from "@aws-sdk/client-cognito-identity-provider";

// 1. Generate a secret (returns SecretCode -> build an otpauth:// QR)
const { SecretCode } = await client.send(
  new AssociateSoftwareTokenCommand({ AccessToken: accessToken })
);

// 2. User scans QR, enters a code; verify it
await client.send(new VerifySoftwareTokenCommand({
  AccessToken: accessToken,
  UserCode: "123456",
  FriendlyDeviceName: "Bob's iPhone",
}));
```

After enrollment, set the user's MFA preference (see `AdminSetUserMFAPreference` / `SetUserMFAPreference`).

### Passkeys and Passwordless (WebAuthn)

Cognito supports **WebAuthn passkeys** and **passwordless** sign-in (email OTP, SMS OTP) — but **only through managed login** and the choice-based `USER_AUTH` flow. Passkeys eliminate the password attack surface entirely (no shared secret to phish or stuff).

Configure WebAuthn on the pool:

```bash
aws cognito-idp set-user-pool-mfa-config \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --web-authn-configuration RelyingPartyId=auth.example.com,UserVerification=required
```

A passkey with **user verification** can satisfy MFA requirements when the relying-party factor configuration requires `MULTI_FACTOR_WITH_USER_VERIFICATION`. This lets a single passkey tap serve as both factors.

### Threat Protection (Advanced Security)

**Threat protection** (the rebranded advanced security features) adds intelligent, risk-aware defenses. It has two main capabilities:

| Capability | What it does |
|------------|--------------|
| **Compromised credentials** | Blocks sign-up/sign-in/password-change when credentials match known-breached lists |
| **Adaptive authentication** | Assigns a **risk score** per sign-in and reacts automatically |

Enforcement modes: `OFF`, `AUDIT` (log only), `ENFORCED` (take action). Start in `AUDIT`, tune, then move to `ENFORCED`.

```bash
aws cognito-idp set-user-pool-mfa-config ...   # MFA is separate
aws cognito-idp put-user-pool-mfa-config ...   # (illustrative)

# Threat protection is set via the AdvancedSecurity configuration on the pool / app client
aws cognito-idp update-user-pool \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --user-pool-add-ons '{
    "AdvancedSecurityMode": "ENFORCED"
  }'
```

> Note: newer Cognito lets you set threat-protection mode **per app client** and distinguishes **full-function** vs. **audit-only** tiers. Confirm the exact parameter shape for your account, as the API surface has evolved.

#### Adaptive Authentication

For each sign-in, Cognito generates a **risk score** based on device, user, IP address, user agent, and geographic distance from prior attempts. You map risk levels to automatic responses:

| Risk level | Typical response |
|------------|------------------|
| High | **Block** sign-in |
| Medium | **Require additional MFA** |
| Low | Allow |

You can also configure notification emails to users on risky activity, and the **account-takeover** actions per risk level.

### AWS WAF Integration

Attach an **AWS WAF web ACL** to a user pool to filter traffic to managed login, the classic hosted UI, and the public Cognito APIs. As of 2025, WAF coverage extends to **managed login endpoints**.

```bash
aws wafv2 associate-web-acl \
  --web-acl-arn arn:aws:wafv2:us-east-1:111122223333:regional/webacl/cognito-acl/abc123 \
  --resource-arn arn:aws:cognito-idp:us-east-1:111122223333:userpool/us-east-1_aB3cD4eF5
```

WAF protects against **credential stuffing**, **brute force**, and **bots**, and managed login supports **WAF CAPTCHA** challenges to deter automation.

### Prevent User Existence Errors

Stop attackers from enumerating valid accounts by returning generic errors regardless of whether a username exists:

```bash
aws cognito-idp update-user-pool-client \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --client-id 1example23456789 \
  --prevent-user-existence-errors ENABLED
```

### Token and Session Hardening

| Control | Recommendation |
|---------|----------------|
| Access/ID token TTL | Keep short (e.g., 15–60 min) — ID tokens cannot be revoked |
| Refresh token TTL | As short as UX allows; enable **token revocation** |
| Token revocation | Enable on app clients (`--enable-token-revocation`) |
| Refresh token rotation | Use to limit replay of leaked refresh tokens |
| Auth flows | Disable `USER_PASSWORD_AUTH`; prefer `USER_SRP_AUTH` |

### Encryption, Logging, and Compliance

- All data is encrypted in transit (TLS 1.2+ required for managed login) and at rest.
- Cognito API calls are logged to **AWS CloudTrail**.
- Export **threat-protection logs** to **CloudWatch Logs** or **S3** for centralized monitoring; alarm on failed-sign-in spikes, compromised-credential detections, and high-risk events.
- Cognito participates in common compliance programs (SOC, ISO, PCI DSS, HIPAA eligibility) — verify current scope for your workload.

### Key Takeaways

- Set MFA to **REQUIRED** for sensitive pools; **TOTP/passkeys > email > SMS** (SIM-swap risk).
- **Passkeys/passwordless** (WebAuthn, email/SMS OTP) work only via **managed login** + the **USER_AUTH** flow and can satisfy MFA with user verification.
- **Threat protection** adds **compromised-credential** blocking and **adaptive authentication** with per-sign-in risk scoring; start in **AUDIT**, then **ENFORCED**.
- Map **high risk → block**, **medium risk → extra MFA**.
- Attach **AWS WAF** (now covering managed login) and use **CAPTCHA** against bots and credential stuffing.
- Enable **prevent user existence errors** to stop account enumeration.
- Keep tokens short-lived, enable **revocation/rotation**, prefer **SRP**, and export logs to **CloudWatch/S3** with alarms.
