# FusionAuth
## 9. Webhooks, MFA and Security

FusionAuth provides deep hooks into the authentication lifecycle through **webhooks** and a
full suite of **security** controls: **multi-factor authentication (MFA)**, breached-password
detection, advanced threat detection, and rate limiting. This chapter shows how to react to
events in real time and harden your deployment.

### Webhooks: Real-Time Event Notifications

A **webhook** is an HTTP endpoint **you** host that FusionAuth calls when an event occurs.
FusionAuth emits over fifty lifecycle events, including user creation, login success/failure,
group membership changes, suspicious logins, and MFA activity.

#### Common event types

| Event | Fires when |
|-------|------------|
| `user.create` | A user is created. |
| `user.update` | A user is updated. |
| `user.delete` | A user is deleted. |
| `user.login.success` | A login succeeds. |
| `user.login.failed` | A login fails. |
| `user.login.suspicious` | A login looks risky (threat detection). |
| `user.registration.create` | A user registers for an application. |
| `user.password.breach` | A user's password is found in a breach corpus. |
| `user.two-factor.method.add` / `.remove` | MFA method added/removed. |

#### Transactional vs non-transactional events

A crucial distinction:

- **Transactional events**: the originating operation is **not committed** until your
  configured webhook(s) respond successfully. This lets you veto or gate an action (e.g. block
  a login or a profile change).
- **Non-transactional events**: fire-and-forget notifications; the operation succeeds
  regardless of your webhook.

You configure which transactional events must succeed and how many webhooks must return 2xx.

#### Configuring a webhook

```bash
curl -X POST http://localhost:9011/api/webhook \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "webhook": {
      "url": "https://hooks.acme.com/fusionauth",
      "eventsEnabled": {
        "user.create": true,
        "user.login.success": true,
        "user.password.breach": true
      },
      "connectTimeout": 1000,
      "readTimeout": 2000,
      "signatureConfiguration": {
        "enabled": true,
        "signingKeyId": "<key-id>"
      }
    }
  }'
```

A delivered event body looks like:

```json
{
  "event": {
    "type": "user.create",
    "createInstant": 1748530800123,
    "id": "f1a2...event-uuid",
    "tenantId": "8f8e...",
    "user": { "id": "0000...", "email": "john@example.com" }
  }
}
```

### Securing Webhooks

Because a webhook receiver acts on FusionAuth's word, verify authenticity:

- **Signatures**: enable webhook **signing**; FusionAuth signs the payload with a key and sends
  a signature header (e.g. `X-FusionAuth-Signature-JWT`). Verify it with the corresponding
  public key before trusting the event.
- **Basic auth / headers**: configure HTTP basic auth or custom headers on the webhook.
- **Network controls**: restrict the receiver to FusionAuth's egress IPs; require TLS.

Always validate before mutating your own systems based on an event.

### Kafka / Event Streaming

In addition to HTTP webhooks, FusionAuth can publish events to **Kafka** for event-streaming
architectures, letting downstream consumers process the same lifecycle events at scale.

### Multi-Factor Authentication (MFA)

**MFA** requires a second proof of identity beyond the password, dramatically reducing account
takeover even if a password leaks. FusionAuth supports:

| Method | Notes |
|--------|-------|
| **TOTP** (authenticator app) | Time-based codes; phishing-resistant-ish, no SMS cost. |
| **SMS** | One-time code via text; convenient, weaker than TOTP. |
| **Email** | One-time code via email. |
| **WebAuthn / passkeys** | Strong, phishing-resistant hardware/platform authenticators. |

#### Enabling MFA on a tenant

```bash
curl -X PATCH http://localhost:9011/api/tenant/${TENANT_ID} \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "tenant": {
      "multiFactorConfiguration": {
        "authenticator": { "enabled": true },
        "email": { "enabled": true, "templateId": "<template-id>" },
        "sms":   { "enabled": true, "messengerId": "<messenger-id>" }
      }
    }
  }'
```

#### Enrolling a user in TOTP

```bash
curl -X POST http://localhost:9011/api/user/two-factor/${USER_ID} \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "method": "authenticator",
    "secret": "BASE32SECRET...",
    "code": "123456"
  }'
```

The `code` proves the user has the shared secret loaded in their authenticator app before the
method is enabled.

#### Contextual / adaptive MFA and the MFA Lambda

Recent versions add **contextual (adaptive) MFA** and an **MFA Lambda** that lets you decide
**per login** whether to challenge — for example, only challenge from new devices or unusual
locations. A common pattern: set the MFA **trust duration** to be the same as or less than your
session length so a remembered device does not outlive the session.

### Additional Security Controls

| Control | What it does |
|---------|--------------|
| **Breached password detection** | Checks passwords against known-breach corpora; can force reset on login. |
| **Advanced threat detection** | Flags suspicious logins, impossible travel, and emits `user.login.suspicious`. |
| **Account lockout** | Locks accounts after repeated failed logins. |
| **CAPTCHA** | Mitigates bot sign-ups/logins on hosted pages. |
| **Password rules** | Length, complexity, history, and rotation enforced per tenant. |
| **DPoP** | Binds tokens to a client key pair to resist theft/replay. |

Enable breach detection in the tenant password policy:

```bash
curl -X PATCH http://localhost:9011/api/tenant/${TENANT_ID} \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "tenant": {
      "passwordValidationRules": {
        "breachDetection": {
          "enabled": true,
          "matchMode": "High",
          "onLogin": "NotifyUserOnPasswordChange"
        }
      }
    }
  }'
```

### Combining Webhooks and MFA

Webhooks make security policies enforceable in real time:

- Use a **transactional** `user.update` webhook to prevent removing an MFA method while a user
  is in a privileged group.
- If your second factor can receive a webhook, configure a **transactional** webhook on login
  so an external service (e.g. a biometric check) can approve or deny before login completes.
- Forward `user.login.suspicious` and `user.password.breach` to your **SIEM** for alerting.

### Key Takeaways

- **Webhooks** notify your endpoints of 50+ lifecycle events; **transactional** events gate the
  operation until your hook succeeds, **non-transactional** ones are fire-and-forget.
- **Secure webhooks** with signatures (verify the signing key), basic auth/headers, TLS, and IP
  allowlisting; FusionAuth can also stream events to **Kafka**.
- FusionAuth supports **TOTP, SMS, email, and WebAuthn/passkey** MFA, configured per tenant and
  enrolled per user.
- **Contextual MFA** and the **MFA Lambda** allow per-login, risk-based challenges; align MFA
  trust duration with session length.
- Layer **breach detection, threat detection, lockout, CAPTCHA, strong password rules, and
  DPoP** for defense in depth.
- Combine transactional webhooks with MFA/threat events to enforce policy and feed your SIEM in
  real time.
