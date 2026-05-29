# AWS Cognito
## 10. Production Best Practices

This final document consolidates the recommendations from the preceding chapters into an actionable checklist for running Cognito in production: architecture, security, operations, cost, and resilience. Treat it as a pre-launch review.

### Architecture and Design

- **Choose the right components.** Use a **user pool** alone for app login and API protection; add an **identity pool** only when clients must call AWS services directly (document 01).
- **Decide immutable settings carefully.** Sign-in aliases and required attributes cannot change after pool creation. Default to **email sign-in alias** to keep options open (document 02).
- **One app client per application.** Separate SPA, mobile, backend, and M2M clients so token lifetimes, auth flows, and scopes are tuned independently.
- **Public clients have no secret;** confidential server clients do. Use **Authorization Code + PKCE** for user-facing apps and **client credentials** for machine-to-machine.
- **Prefer managed login (v2)** over the classic hosted UI for new builds — it unlocks passkeys, passwordless, branding, and full threat protection.

### Infrastructure as Code

Never click-ops a production pool. Define everything in **CloudFormation, CDK, or Terraform** so it is versioned, reviewable, and reproducible across environments.

```hcl
resource "aws_cognito_user_pool" "prod" {
  name                = "acme-prod"
  deletion_protection = "ACTIVE"
  mfa_configuration   = "ON"

  password_policy {
    minimum_length    = 12
    require_uppercase = true
    require_lowercase = true
    require_numbers   = true
    require_symbols   = true
  }

  user_pool_add_ons { advanced_security_mode = "ENFORCED" }

  lifecycle { prevent_destroy = true }
}
```

- Enable **deletion protection** on the pool (`--deletion-protection ACTIVE`).
- Maintain **separate pools per environment** (dev/staging/prod) — never share a production directory with test users.

### Security Checklist

| Control | Recommended setting |
|---------|---------------------|
| MFA | `ON` (REQUIRED) for sensitive workloads |
| Preferred MFA factor | TOTP or passkeys; avoid SMS where possible |
| Threat protection | `ENFORCED` (start `AUDIT`, then promote) |
| Adaptive auth | High risk → block, medium → extra MFA |
| AWS WAF | Web ACL attached (incl. managed login) + CAPTCHA |
| Prevent user existence errors | `ENABLED` |
| Auth flows | Disable `USER_PASSWORD_AUTH`; keep `USER_SRP_AUTH` |
| Token revocation | Enabled on all app clients |
| Access/ID token TTL | Short (15–60 min) |
| Refresh token TTL | Minimal viable; rotation enabled |
| Password policy | ≥ 12 chars, mixed classes |
| Custom domain TLS | TLS 1.2 (required for managed login) |

### Token Handling in Clients

- **Validate every token server-side** with `aws-jwt-verify` (or `jose`): signature, `exp`, `iss`, `token_use`, audience (document 05).
- **Cache JWKS by `kid`** and re-fetch on unknown keys — Cognito rotates signing keys.
- **Store tokens safely.** In browsers prefer in-memory + HTTP-only secure cookies over `localStorage` to reduce XSS theft.
- **Use the access token for API authorization**, the ID token only for identity/attributes. Never forward the ID token to third-party APIs.
- Offload validation to **API Gateway JWT authorizers**, **ALB OIDC**, or **AppSync** where possible.

### Email and SMS Delivery

- Cognito's default email is rate-limited and unsuitable for production volume. Configure **Amazon SES** as the email provider (verified domain, DKIM, dedicated sending).
- SMS requires an **SNS spending limit** and, in many regions, registration (e.g., 10DLC in the US). Provision and test well before launch; consider email OTP or passkeys to reduce SMS dependence.
- Use the **custom message** trigger to brand verification emails (document 07).

### Observability and Operations

- **CloudTrail** captures all Cognito management API calls — enable and retain it.
- Export **threat-protection logs** to **CloudWatch Logs** or **S3**.
- Create **CloudWatch alarms** on: sign-in failure spikes, compromised-credential detections, high-risk adaptive events, throttling (`TooManyRequestsException`), and unusual geographic patterns.
- Monitor **MAU** against pricing tiers (cost) and quota usage.
- Track key metrics: sign-in success rate, MFA challenge rate, token refresh rate.

### Quotas, Rate Limits, and Resilience

- Cognito enforces **per-operation rate limits** (RPS). High-traffic backends should implement **exponential backoff with jitter** on `TooManyRequestsException`.
- Many quotas are **adjustable** via Service Quotas — request increases ahead of launch spikes.
- Cognito is a **regional, multi-AZ** managed service. For disaster recovery, note that user pools are **not natively cross-region replicated** — plan an export/import (CSV) or backup-and-restore strategy, and document RTO/RPO.

```js
// Backoff wrapper around an admin call
async function withBackoff(fn, max = 5) {
  for (let i = 0; ; i++) {
    try { return await fn(); }
    catch (e) {
      if (e.name !== "TooManyRequestsException" || i >= max) throw e;
      await new Promise((r) => setTimeout(r, 2 ** i * 100 + Math.random() * 100));
    }
  }
}
```

### Cost Optimization

- Pricing is primarily **per monthly active user (MAU)** with a free tier; **threat protection** and certain federation types add cost.
- Disable threat protection on low-risk app clients if budget-constrained (but keep it where credentials are sensitive).
- Avoid unnecessary token refresh churn (right-size token TTLs) since each refresh counts toward activity.
- Consolidate duplicate pools; clean up unused app clients and test users.

### Migration and Lifecycle

- For migrating from another IdP, use the **user migration** Lambda trigger (transparent, on-demand) or **CSV import jobs** (bulk) — document 07/08.
- Plan for **graceful credential rollover**: imported users set passwords via forgot-password.
- When deprecating an app client, revoke outstanding tokens and remove it from IaC rather than deleting manually.

### Pre-Launch Review Checklist

- [ ] Pool + app clients defined in IaC, deletion protection on
- [ ] MFA required; passkeys/TOTP enabled; SMS minimized
- [ ] Threat protection ENFORCED; adaptive auth responses set
- [ ] WAF web ACL attached; CAPTCHA configured
- [ ] Prevent-user-existence-errors enabled; plaintext password flow disabled
- [ ] Token TTLs short; revocation enabled; server-side validation in place
- [ ] SES configured for email; SMS spending/registration done
- [ ] CloudTrail on; threat logs exported; CloudWatch alarms set
- [ ] Backoff/retry on Cognito calls; quota increases requested
- [ ] DR strategy documented; separate prod/staging/dev pools

### Key Takeaways

- Define Cognito in **IaC**, enable **deletion protection**, and keep **separate pools per environment**.
- Lock down security: **REQUIRED MFA**, **passkeys/TOTP**, **threat protection ENFORCED**, **WAF + CAPTCHA**, **prevent user existence errors**, **SRP over plaintext**.
- **Validate tokens server-side** with `aws-jwt-verify`, cache JWKS, keep TTLs short, enable revocation, and offload to API Gateway/ALB when possible.
- Configure **SES** for email and plan **SMS** registration early; prefer passkeys/email OTP to reduce SMS reliance.
- Operate with **CloudTrail**, exported **threat logs**, and **CloudWatch alarms**; handle **rate limits** with backoff and request **quota** increases.
- Plan **cost** (MAU + threat protection), **migration** (user-migration trigger / CSV import), and **DR** (no native cross-region replication).
