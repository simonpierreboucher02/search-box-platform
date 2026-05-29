# Auth0
## 8. Actions, Triggers & Extensibility

**Actions** are Auth0's serverless extensibility model: small Node.js functions that run at specific points in identity flows, letting you customize behavior without standing up your own servers. This chapter covers the trigger model, the `event`/`api` objects, common patterns, secrets, dependencies, and the migration away from the legacy **Rules** and **Hooks**.

### Why Actions (and the end of Rules/Hooks)

Actions superseded the older **Rules** and **Hooks** extensibility systems. The migration timeline:

- **2023-05-16** — Rules and Hooks deprecated.
- **2024-11-18** — moved to read-only (existing ones still execute, but can't be created/edited).
- **2026-11-18** — **end of life**: Rules and Hooks stop executing and are removed.

If you still run Rules or Hooks, migrate them to Actions before the November 2026 deadline. Actions offer richer triggers, versioning, a code editor with secrets and npm dependencies, and per-flow ordering.

### Triggers and flows

A **trigger** is a point in an identity flow where Actions run. Common triggers:

| Trigger | When it runs | Typical uses |
|---------|--------------|--------------|
| **post-login** | After authentication, before tokens are issued (and on refresh) | Add claims, enforce MFA, deny access, redirect |
| **pre-user-registration** | Before a database user is created | Validate signup, set initial `app_metadata` |
| **post-user-registration** | After a user is created | Send to CRM, provision resources |
| **post-change-password** | After a password change | Notify, audit |
| **credentials-exchange (M2M)** | During Client Credentials token issuance | Add claims/scopes to machine tokens |
| **send-phone-message** | When an SMS factor message is sent | Custom SMS provider |

Within a trigger's **flow**, you can bind multiple Actions and order them; they execute in sequence.

### The Action shape: `event` and `api`

Every Action exports a handler receiving an **`event`** (read-only context) and an **`api`** (methods to change the flow). The post-login signature:

```js
exports.onExecutePostLogin = async (event, api) => {
  // event: who is logging in, the connection, request, etc.
  // api: mutate tokens, enforce MFA, deny, redirect, etc.
};
```

Key `event` fields: `event.user`, `event.connection`, `event.client`, `event.request` (IP, geo, user agent), `event.authorization.roles`, `event.authentication.riskAssessment`, `event.secrets`.

Key `api` methods (post-login): `api.idToken.setCustomClaim()`, `api.accessToken.setCustomClaim()`, `api.access.deny()`, `api.multifactor.enable()`, `api.redirect.sendUserTo()`, `api.user.setAppMetadata()`.

### Common patterns

**Add roles/custom claims to tokens** (namespaced):

```js
exports.onExecutePostLogin = async (event, api) => {
  const ns = 'https://acme.com/';
  api.idToken.setCustomClaim(`${ns}roles`, event.authorization?.roles || []);
  api.accessToken.setCustomClaim(`${ns}plan`, event.user.app_metadata?.plan || 'free');
};
```

**Deny access conditionally** (e.g., require verified email):

```js
exports.onExecutePostLogin = async (event, api) => {
  if (!event.user.email_verified) {
    api.access.deny('Please verify your email before logging in.');
  }
};
```

**Risk-based / adaptive MFA**:

```js
exports.onExecutePostLogin = async (event, api) => {
  const risk = event.authentication?.riskAssessment?.confidence;
  if (risk === 'low' || risk === 'medium') {
    api.multifactor.enable('any', { allowRememberBrowser: true });
  }
};
```

**Redirect to a custom step** (e.g., collect consent or profile data), then resume:

```js
const { createHmac } = require('crypto');

exports.onExecutePostLogin = async (event, api) => {
  if (event.user.app_metadata?.consented) return;
  api.redirect.sendUserTo('https://app.acme.com/consent');
};

exports.onContinuePostLogin = async (event, api) => {
  // Runs when the user returns from the redirect
  await api.user.setAppMetadata('consented', true);
};
```

**Enrich M2M tokens** (credentials-exchange trigger):

```js
exports.onExecuteCredentialsExchange = async (event, api) => {
  api.accessToken.setCustomClaim('https://acme.com/service_tier', 'gold');
};
```

### Secrets and dependencies

The Actions editor lets you:

- **Add Secrets** (API keys, tokens) accessed via `event.secrets.MY_SECRET` — never hard-code credentials in Action code.
- **Add npm Dependencies** (e.g., `axios`, `jsonwebtoken`) resolved at deploy time.

```js
const axios = require('axios');

exports.onExecutePostLogin = async (event, api) => {
  await axios.post('https://crm.acme.com/login-event', {
    userId: event.user.user_id
  }, { headers: { 'x-api-key': event.secrets.CRM_API_KEY } });
};
```

### Performance and reliability

Actions run **inline** in the login flow, so they directly affect latency and availability:

- Keep them **fast**; external calls add to login time and have execution-time limits.
- Make outbound calls **resilient** (timeouts, try/catch); a thrown error can block login.
- Use the **post-user-registration** trigger (which runs out-of-band) for non-blocking side effects like CRM sync where possible.
- **Test** with the editor's built-in runner and **version** your deployments so you can roll back.

### Forms and self-service (no-code extensibility)

Beyond code Actions, Auth0 **Forms** let you build multi-step flows (progressive profiling, consent, custom signup steps) visually and bind them to redirect-capable triggers — reducing custom Action code for common UX needs.

### Deploying Actions as code

For source control and CI/CD, manage Actions with the **Deploy CLI** or **Terraform**:

```hcl
resource "auth0_action" "add_roles" {
  name    = "Add roles to tokens"
  runtime = "node22"
  deploy  = true
  code    = file("${path.module}/actions/add_roles.js")

  supported_triggers {
    id      = "post-login"
    version = "v3"
  }

  secrets {
    name  = "CRM_API_KEY"
    value = var.crm_api_key
  }
}
```

### Key Takeaways

- **Actions** are serverless Node.js functions bound to **triggers**; they replace deprecated **Rules/Hooks** (end-of-life 2026-11-18 — migrate now).
- Each Action gets a read-only **`event`** and a mutating **`api`**; the **post-login** trigger is the workhorse.
- Common uses: **custom (namespaced) claims**, **conditional access denial**, **adaptive MFA**, and **redirects** to custom steps.
- Store credentials as **Secrets** (`event.secrets`), and add **npm dependencies** in the editor — never hard-code keys.
- Actions run **inline**: keep them fast and resilient, and prefer out-of-band triggers for non-critical side effects.
- Manage Actions **as code** with the Deploy CLI or Terraform, with versioning for safe rollback.
