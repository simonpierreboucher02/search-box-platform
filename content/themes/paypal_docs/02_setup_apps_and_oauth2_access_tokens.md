# PayPal
## 2. Setup, Apps, and OAuth2 Access Tokens

Before you can call any PayPal REST API you need **credentials** (a client ID and
secret) and a short-lived **OAuth2 access token**. This chapter walks through
creating a REST app, obtaining tokens with the **client credentials** grant, and
managing token lifetime.

### Step 1: Create Sandbox Accounts

In the **Developer Dashboard** (developer.paypal.com), PayPal automatically
provisions sandbox accounts. You typically work with two:

| Account type | Purpose |
|--------------|---------|
| **Business (merchant)** | Receives funds; owns the REST app |
| **Personal (buyer)** | Logs in during sandbox checkout to pay |

You can view sandbox account emails and auto-generated passwords under
**Testing Tools → Sandbox Accounts**.

### Step 2: Create a REST App

Under **Apps & Credentials**, toggle between **Sandbox** and **Live**, then
create an app. PayPal generates:

- **Client ID** — public identifier, safe to embed in the browser SDK URL.
- **Client Secret** — confidential, server-only. Never ship it to a browser or
  mobile binary.

Each app also lets you configure **features** (Accept payments, Vault,
Subscriptions, Payouts, etc.) and **webhook subscriptions**.

### Step 3: Get an Access Token (Client Credentials Grant)

PayPal uses **OAuth2 client credentials**. You exchange your client ID and
secret (sent as **HTTP Basic auth**) for a **bearer access token**.

**Endpoint:** `POST /v1/oauth2/token`

```bash
curl -v -X POST https://api-m.sandbox.paypal.com/v1/oauth2/token \
  -H "Accept: application/json" \
  -H "Accept-Language: en_US" \
  -u "CLIENT_ID:CLIENT_SECRET" \
  -d "grant_type=client_credentials"
```

Key points:

- `-u "CLIENT_ID:CLIENT_SECRET"` performs **Basic authentication** (curl
  base64-encodes it for you).
- The body is **form-urlencoded**, not JSON:
  `Content-Type: application/x-www-form-urlencoded`.
- The only required parameter is `grant_type=client_credentials`.

### The Token Response

```json
{
  "scope": "https://uri.paypal.com/services/payments/payment ...",
  "access_token": "A21AAFEpH4PsADK7qSS7pSRsgzfENtu-Q1ysgEDVDESseMHBYXVJYE8ovjj68elIDy8nF26AwPhfXTI",
  "token_type": "Bearer",
  "app_id": "APP-80W284485P519543T",
  "expires_in": 32400,
  "nonce": "2026-05-29T...JcyrOQ"
}
```

| Field | Meaning |
|-------|---------|
| `access_token` | The bearer token to put in `Authorization` |
| `token_type` | Always `Bearer` |
| `expires_in` | Seconds until expiry (commonly **32400 = 9 hours**) |
| `scope` | Space-separated permissions granted |

### Step 4: Use the Token

Attach the token to every subsequent API request:

```bash
curl -X GET https://api-m.sandbox.paypal.com/v2/checkout/orders/5O190127TN364715T \
  -H "Authorization: Bearer A21AAFEpH4PsADK7qSS7..." \
  -H "Content-Type: application/json"
```

### Caching and Refreshing Tokens

Tokens are valid for hours, so **do not request a new one per API call**. Cache
the token and reuse it until shortly before expiry. A small Node.js helper:

```js
import fetch from "node-fetch";

const BASE = "https://api-m.sandbox.paypal.com";
let cached = { token: null, expiresAt: 0 };

export async function getAccessToken() {
  // Refresh ~60s before expiry to avoid edge-of-expiry failures.
  if (cached.token && Date.now() < cached.expiresAt - 60_000) {
    return cached.token;
  }

  const auth = Buffer.from(
    `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
  ).toString("base64");

  const res = await fetch(`${BASE}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (!res.ok) {
    throw new Error(`Token request failed: ${res.status}`);
  }

  const data = await res.json();
  cached = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };
  return cached.token;
}
```

### Environment Configuration

Store credentials and the base URL in environment variables, never in source
control. A typical `.env`:

```bash
PAYPAL_ENV=sandbox
PAYPAL_CLIENT_ID=AeA1QIZX...
PAYPAL_CLIENT_SECRET=EGnHDxD_...
PAYPAL_BASE_URL=https://api-m.sandbox.paypal.com
PAYPAL_WEBHOOK_ID=8JT...
```

Switching to production is then just a matter of swapping the four values for
their live equivalents.

### Common Authentication Errors

| HTTP | `error` | Cause |
|------|---------|-------|
| 401 | `invalid_client` | Wrong client ID/secret, or sandbox creds used against live |
| 401 | `invalid_token` | Expired or malformed access token |
| 403 | `NOT_AUTHORIZED` | App lacks the feature/scope for the call |
| 400 | `unsupported_grant_type` | Missing/incorrect `grant_type` |

### Token Scope and Permissions

The `scope` string in the response reflects which features your app enabled.
If a call returns `403 NOT_AUTHORIZED`, enable the relevant feature on the app
(for example, **Payouts** or **Subscriptions**) and request a **fresh token** so
the new scope is included.

### Key Takeaways

- Create a **REST app** to obtain a **client ID** (public) and **client secret**
  (server-only).
- Get tokens via `POST /v1/oauth2/token` using **Basic auth** and
  `grant_type=client_credentials` in a form-encoded body.
- Access tokens are **Bearer** tokens, valid for roughly **9 hours**
  (`expires_in: 32400`); **cache and reuse** them.
- Put the token in `Authorization: Bearer <token>` on every API request.
- Keep credentials in **environment variables**, and switch base URLs to move
  between sandbox and live.
