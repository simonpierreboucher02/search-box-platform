# Coinbase Commerce
## 2. Setup, API Keys & Dashboard

Before you write any integration code you need a **Coinbase Commerce account**, an **API key**, a configured **settlement currency**, and a **webhook endpoint**. This chapter walks through the dashboard setup and the authentication model used by every API request.

### Creating an account

1. Go to **commerce.coinbase.com** and sign up (you can use an existing Coinbase login).
2. Complete the merchant onboarding and any required identity/business verification.
3. Choose your **settlement currency** — most merchants pick **USDC** to avoid volatility and receive funds 1:1 with USD.

The Commerce **Dashboard** is your control center. The areas you will use most are:

- **Payments / Charges** — a ledger of every charge and its status.
- **Settings → Security (API keys)** — create and revoke API keys.
- **Settings → Notifications (Webhooks)** — register endpoints and copy the **webhook shared secret**.
- **Settings → Payments** — settlement currency, auto-conversion, and payout configuration.

### Generating an API key

Coinbase Commerce uses a single secret **API key** for server-to-server requests.

1. In the dashboard open **Settings → Security** (sometimes labeled **API keys**).
2. Click **Create an API key**.
3. Copy the key immediately — it is shown **once**. Store it in a secret manager, never in source control.

> The API key is a **full-access credential**. Anyone who has it can create charges and read your payment data. Treat it like a password.

### Authentication model

Every REST request is authenticated with HTTP headers — there is no OAuth dance for server-side use:

| Header | Required | Purpose |
|--------|----------|---------|
| `X-CC-Api-Key` | Yes | Your secret API key. |
| `X-CC-Version` | Yes (recommended) | Pins the API version, e.g. `2018-03-22`. |
| `Content-Type` | Yes for writes | `application/json` for POST/PUT bodies. |

The **base URL** for all Commerce REST calls is:

```
https://api.commerce.coinbase.com
```

### Pinning the API version

Coinbase versions the Commerce API by **date**. You pin a version with the `X-CC-Version` header. The widely used stable version is:

```
X-CC-Version: 2018-03-22
```

Always send an explicit version so that future server-side changes do not silently alter response shapes your code depends on. When you intend to upgrade, change the header in a controlled deploy and test against the new response schema first.

### Verifying your credentials with a test call

The safest read-only call to confirm your key works is **listing charges**:

```bash
curl https://api.commerce.coinbase.com/charges \
  -H "X-CC-Api-Key: $COINBASE_COMMERCE_API_KEY" \
  -H "X-CC-Version: 2018-03-22"
```

A `200` with a `data` array (possibly empty) confirms authentication. A `401` means the key or header is wrong.

### Storing secrets safely

Use environment variables loaded from a secret manager, never hard-coded strings:

```bash
# .env (never commit this file — add it to .gitignore)
COINBASE_COMMERCE_API_KEY=your_secret_api_key
COINBASE_COMMERCE_WEBHOOK_SECRET=your_webhook_shared_secret
```

Node.js loading example:

```javascript
import 'dotenv/config';

const config = {
  apiKey: process.env.COINBASE_COMMERCE_API_KEY,
  webhookSecret: process.env.COINBASE_COMMERCE_WEBHOOK_SECRET,
  apiVersion: '2018-03-22',
  baseUrl: 'https://api.commerce.coinbase.com',
};

if (!config.apiKey) {
  throw new Error('COINBASE_COMMERCE_API_KEY is not set');
}
```

A tiny reusable request helper keeps headers consistent across your app:

```javascript
async function commerceRequest(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${config.baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-CC-Api-Key': config.apiKey,
      'X-CC-Version': config.apiVersion,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const json = await res.json();
  if (!res.ok) {
    // Commerce returns { error: { type, message } }
    throw new Error(`Commerce ${res.status}: ${json?.error?.message ?? 'unknown error'}`);
  }
  return json.data; // payloads are wrapped in a "data" envelope
}
```

### Registering a webhook endpoint

Webhooks are configured in the dashboard, not via the API:

1. Open **Settings → Notifications**.
2. Add an endpoint URL, e.g. `https://yourapp.com/webhooks/coinbase`. It **must be HTTPS** and publicly reachable.
3. Subscribe to the events you care about (e.g. `charge:confirmed`, `charge:failed`).
4. Copy the **webhook shared secret** — you will use it to verify signatures (chapter 7).

### Configuring settlement

In **Settings → Payments** confirm:

- **Settlement currency** — set to **USDC** for stable, volatility-free accounting.
- **Auto-conversion** — whether incoming assets are automatically converted to your settlement currency.
- **Payout destination** — the wallet or Coinbase account that receives funds.

### Error handling basics

Commerce wraps errors in a predictable envelope:

```json
{
  "error": {
    "type": "invalid_request",
    "message": "Invalid pricing_type"
  }
}
```

Common HTTP statuses:

| Status | Meaning | Typical cause |
|--------|---------|---------------|
| `400` | Bad request | Malformed body or invalid field |
| `401` | Unauthorized | Missing/invalid `X-CC-Api-Key` |
| `404` | Not found | Wrong charge id/code |
| `429` | Rate limited | Too many requests; back off |
| `5xx` | Server error | Retry with exponential backoff |

### Key Takeaways

- Create an account at **commerce.coinbase.com**, choose **USDC** settlement, and generate an **API key** under **Settings → Security**.
- Authenticate every request with `X-CC-Api-Key` and pin the version with `X-CC-Version: 2018-03-22`.
- The base URL is `https://api.commerce.coinbase.com`; responses are wrapped in a `data` envelope, errors in an `error` envelope.
- Store the **API key** and **webhook shared secret** in environment variables / a secret manager — never in source control.
- Register your HTTPS webhook endpoint in **Settings → Notifications** and copy the shared secret for signature verification.
