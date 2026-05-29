# Auth0
## 10. Production Best Practices

This final chapter consolidates the recommendations from earlier chapters into a production readiness checklist: environment strategy, custom domains, token and session hygiene, secrets, observability, resilience, and compliance. Treat it as the gate you pass before sending real users through your tenant.

### Environment strategy

Use **separate tenants** per environment so configuration changes and test data never touch production:

| Tenant | Use |
|--------|-----|
| `acme-dev` | Local development |
| `acme-staging` | QA / pre-prod, mirrors prod config |
| `acme` (prod) | Live traffic |

Manage configuration **as code** (Terraform provider or Deploy CLI) and promote changes through a pipeline. This makes tenants reproducible, reviewable, and rollback-able, and prevents "works in dev" drift.

```hcl
# Same module, different tfvars per environment
module "auth0_tenant" {
  source        = "./modules/auth0"
  domain        = var.auth0_domain   # acme-staging vs acme
  callbacks     = var.callbacks
}
```

### Use a custom domain

Configure a **custom domain** (e.g., `login.acme.com`) for production. Benefits:

- **User trust**: login stays on your brand, not `*.auth0.com`.
- **First-party cookies**: improves session/SSO behavior and resilience to third-party cookie restrictions.
- **Consistency**: tokens are issued from your custom issuer; keep it stable.

Update SDK config, callback URLs, and any hard-coded issuer strings to the custom domain.

### Token and session hygiene

- **Always pass an API `audience`** so you get JWT access tokens you can validate.
- **Use RS256**; validate **signature, `iss`, `aud`, `exp`, `alg`**, and scopes on every API request via vetted middleware.
- **Keep access tokens short-lived** (minutes) to limit exposure of a leaked token.
- **Enable refresh token rotation with reuse detection** for public clients (SPA, native).
- **Store tokens safely**: in-memory for SPAs, **httpOnly + Secure + SameSite** cookies / server sessions for web apps, OS secure storage for native. Avoid `localStorage`.
- **Set sensible session lifetimes** (idle + absolute) and consider **ephemeral sessions** for high-security contexts.

### Secrets management

- Never commit **Client Secrets**, Management API credentials, or signing material to source control.
- Inject secrets via environment variables or a vault (AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault).
- Prefer **private-key JWT** (`private_key_jwt`) over shared secrets for M2M client authentication where supported.
- **Rotate** secrets periodically and on any suspected exposure; Auth0 supports multiple client secrets/keys to rotate without downtime.

### Least privilege everywhere

- Management API M2M apps get **only the scopes they use** (e.g., `read:users`, not the full set).
- RBAC roles bundle the **minimum** permissions; rely on the **Client Grant ceiling** to cap M2M tokens.
- Separate M2M apps per integration so a leaked credential has a narrow blast radius.

### Security features checklist

Turn these on for production tenants:

- [ ] **Brute-force protection** and **suspicious IP throttling**
- [ ] **Breached-password detection**
- [ ] **Bot detection** (CAPTCHA on risky traffic)
- [ ] **MFA**, ideally phishing-resistant (WebAuthn / passkeys), with **Adaptive MFA** for step-up
- [ ] **Attack Protection** alerts wired to your on-call
- [ ] **Custom domain** with valid TLS
- [ ] Verified-email enforcement where appropriate (post-login Action)

### Observability and monitoring

- **Log streaming**: stream tenant logs to a SIEM / observability platform (Datadog, Splunk, CloudWatch, Elastic) for retention beyond Auth0's window and unified alerting.
- **Monitor failed logins, MFA challenges, and Action errors** — spikes indicate attacks or regressions.
- **Track Management API rate-limit headers** (`X-RateLimit-*`) and alert on sustained `429`s.
- Use **tenant log events** (`type:"f"` for failed login, `type:"s"` for success, etc.) to build dashboards.

### Resilience

- **Actions run inline** in login — keep them fast, wrap external calls in timeouts/try-catch, and avoid hard dependencies that can block all logins.
- **Cache JWKS** in your API (most middleware does) so token validation survives transient Auth0 connectivity blips, and respect key rotation via `kid`.
- **Handle token expiry gracefully** in clients (silent refresh, re-auth prompts) rather than failing hard.
- Plan for **provider outages**: design APIs to fail closed on auth, but degrade UX gracefully.

### Migrations and deprecations to track

Stay ahead of platform changes:

- **Rules & Hooks end-of-life 2026-11-18** — migrate all logic to **Actions** before then.
- **Classic Universal Login Advanced mode** deprecation (2026-06-15) — move advanced customization to **ACUL**.
- **OAuth 2.1** direction — PKCE everywhere, no Implicit/ROPC; align flows now.
- Watch the **Auth0 Changelog** and **Deprecations** page; subscribe to migration notices.

### Compliance and data residency

- Choose the tenant **region** to meet data-residency requirements (EU, US, AU, JP).
- Leverage Auth0's certifications (SOC 2, ISO 27001, GDPR) but remember responsibility is **shared** — your app's token handling and data flows are yours to secure.
- Provide user data export/deletion paths (Management API) to support GDPR/CCPA requests.

### Pre-launch readiness checklist

- [ ] Separate dev/staging/prod tenants, config as code
- [ ] Custom domain + TLS in production
- [ ] Production social/enterprise connections use **your own** provider keys (not Auth0 dev keys)
- [ ] RS256 everywhere; APIs validate all claims and scopes
- [ ] Short access-token lifetimes; refresh rotation + reuse detection
- [ ] Secrets in a vault; rotation plan in place
- [ ] Least-privilege M2M scopes and RBAC roles
- [ ] Attack protection + MFA enabled
- [ ] Log streaming to SIEM; alerts on failures and rate limits
- [ ] Actions tested, fast, and resilient
- [ ] Rules/Hooks migrated to Actions
- [ ] Rate-limit handling with backoff in all Management API callers

### Key Takeaways

- Run **separate tenants per environment** and manage all config **as code** for reproducibility and safe promotion.
- Deploy a **custom domain** in production for trust, first-party cookies, and a stable issuer.
- Enforce token hygiene: **audience + RS256 + full claim validation**, short access tokens, and **rotation with reuse detection**.
- Keep **secrets out of source control**, vault them, rotate them, and prefer private-key JWT for M2M.
- Apply **least privilege** to M2M scopes and RBAC roles; the Client Grant is your ceiling.
- Turn on **attack protection and MFA**, and wire **log streaming + alerts** into your observability stack.
- Track deprecations (**Rules/Hooks EOL 2026-11-18**, Advanced mode → **ACUL**, OAuth 2.1) and keep flows current.
