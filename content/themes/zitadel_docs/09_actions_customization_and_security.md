# Zitadel
## 9. Actions, Customization & Security

Zitadel can be extended and tailored without forking it. This chapter covers **Actions** (custom logic hooks), **branding/customization** of the login experience, and core **security** controls — policies, tokens, and resource quotas.

### 9.1 Actions — Extending Zitadel

**Actions** let you inject custom logic into Zitadel's flows. The **Actions v2 API** is a flexible mechanism that defines **targets** and **executions**: you register an external endpoint (target) and bind it to **executions** triggered on API **requests/responses**, **events**, or specific **functions**. This enables custom workflows — enriching tokens, validating sign-ups, calling external systems, or implementing security logic like **IP blocking** and **rate limiting** based on API usage patterns.

Core building blocks:

| Concept | Meaning |
|---------|---------|
| **Target** | An external HTTP endpoint Zitadel calls (REST webhook), with a timeout and call mode |
| **Execution** | A binding of a target to a trigger (request, response, event, or function) |
| **Condition** | What triggers the execution (e.g. a specific API method or event type) |

Create a target (the endpoint Zitadel will call):

```bash
curl -X POST https://my-instance.zitadel.cloud/v2beta/actions/targets \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "enrich-token",
    "restCall": { "interruptOnError": true },
    "endpoint": "https://hooks.example.com/zitadel/enrich",
    "timeout": "5s"
  }'
```

Bind it to an execution on a token/userinfo function:

```bash
curl -X POST https://my-instance.zitadel.cloud/v2beta/actions/executions \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "condition": { "function": { "name": "preuserinfo" } },
    "targets": [ { "target": "TARGET_ID" } ]
  }'
```

Zitadel signs its webhook requests so your target can verify they originate from Zitadel; verify the signature before trusting the payload.

### 9.2 Actions Use Cases

- **Custom claims** — add roles, department, or external attributes to tokens at issuance.
- **Pre/post user creation** — validate email domains, block disposable addresses, sync to a CRM.
- **Federation mapping** — derive Zitadel roles from external IdP groups (works with chapter 5).
- **Security hooks** — IP allow/deny, rate limiting, anomaly logging.
- **Custom logging** — emit a log record on each user creation or authentication.

### 9.3 Branding & Login Customization

The **Login UI v2** (default in v4) and **private labeling** let each org present its own brand:

| Customization | Controlled by |
|---------------|---------------|
| Logos, colors, fonts, dark/light | Branding / private labeling settings |
| Login/error/notification text | Custom text / message templates |
| Email & SMS templates | Notification templates |
| Which IdPs and factors appear | Login policy |
| Self-hosted, fully custom login | Login UI v2 + the OIDC/SAML/Session APIs |

Set org branding via the Management API (example: primary color):

```bash
curl -X PUT https://my-instance.zitadel.cloud/management/v1/policies/label \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-zitadel-orgid: $ORG_ID" \
  -H "Content-Type: application/json" \
  -d '{ "primaryColor": "#1A73E8", "backgroundColor": "#FFFFFF", "hideLoginNameSuffix": true }'
```

For full control, run the **self-hosted Login UI v2**, which proxies Zitadel's OIDC/SAML endpoints and drives flows through the **Session API** — letting you build an entirely bespoke login while Zitadel handles the protocol and security.

### 9.4 Security Policies

Zitadel ships configurable policies at instance (default) and org level:

| Policy | Controls |
|--------|----------|
| **Password Complexity** | Min length, character classes |
| **Lockout** | Max failed attempts before lock |
| **Login (Auth)** | Allowed factors, force MFA, allow registration, IdPs |
| **Password Age** | Expiry / change required |
| **Privacy** | TOS / privacy policy links |

Force MFA on the login policy:

```bash
curl -X PUT https://my-instance.zitadel.cloud/admin/v1/policies/login \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "forceMfa": true, "allowUsernamePassword": true, "passwordlessType": "PASSWORDLESS_TYPE_ALLOWED" }'
```

### 9.5 Token & Session Security

- **Access token lifetime, ID token lifetime, refresh token expiry/idle** are configurable via the **OIDC settings** — keep access tokens short-lived.
- Prefer **JWT access tokens** with short TTL for performance, or **opaque + introspection** when immediate revocation matters (chapter 4).
- Sessions are managed through the **Session API**, enabling step-up auth and explicit session termination.

### 9.6 Resource Quotas & Abuse Protection (Self-Hosted)

Self-hosted instances can enforce **quotas** to limit resource usage and protect against abuse — notably **authenticated requests** and **action run seconds**. This is configured under usage control and is valuable for multi-tenant platforms to prevent a single tenant or a misbehaving Action from exhausting capacity.

### 9.7 Auditing

Because Zitadel is event-sourced, every change is recorded immutably. Query the **events / audit** capabilities to investigate who changed what and when — essential for compliance and incident response.

### 9.8 Safe Customization Practices

- Test Actions in a non-production instance; a faulty Action with `interruptOnError` can block logins.
- Keep a break-glass **service account with `IAM_OWNER` and a PAT** so you can fix a broken Action or CSS via the API even if the Console UI is affected.
- Keep target endpoints fast and idempotent; honor the configured **timeout**.
- Always **verify the webhook signature** on your target before acting on the payload.

### Key Takeaways

- **Actions v2** uses **targets + executions** to run custom logic on requests, responses, events, and functions — for claims, validation, federation mapping, and security hooks.
- **Login UI v2** and **private labeling** brand the experience per org; the **self-hosted login** gives full control via the Session/OIDC/SAML APIs.
- Configure **password, lockout, login/MFA, and privacy policies** at instance or org level.
- Keep **access tokens short-lived**; choose JWT vs. introspection based on revocation needs.
- Self-hosted **quotas** cap authenticated requests and action run-seconds to prevent abuse.
- Keep a **break-glass IAM_OWNER service account + PAT**, verify webhook signatures, and test Actions before production.
