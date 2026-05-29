# Checkout.com
## 2. Setup, API Keys & Environments

Before you can request a payment you need an account, a clear understanding of the
**Sandbox** and **Production** environments, the right **API keys**, and a correctly
scoped **authentication** strategy. This file gets your project ready to make its first
authenticated call.

### Environments

Checkout.com provides two fully isolated environments.

| Environment | Purpose | Real money |
|-------------|---------|------------|
| **Sandbox** | Development and testing | No |
| **Production** | Live transactions | Yes |

The two environments use **different keys** and **different base URLs**. Keys are never
shared between them, and sandbox keys are clearly marked with `sbox` in their value.

### Base URLs

Base URLs differ by environment. Modern accounts use a per-account `{prefix}` derived
from the first eight characters of your `client_id`; legacy accounts use the shared
hostnames. Both forms are shown below.

| Environment | Modern (prefixed) base URL | Shared base URL |
|-------------|----------------------------|-----------------|
| **Sandbox** | `https://{prefix}.api.sandbox.checkout.com` | `https://api.sandbox.checkout.com` |
| **Production** | `https://{prefix}.api.checkout.com` | `https://api.checkout.com` |

The OAuth authorization servers follow the same pattern:

| Environment | OAuth token endpoint |
|-------------|----------------------|
| **Sandbox** | `https://{prefix}.access.sandbox.checkout.com/connect/token` |
| **Production** | `https://{prefix}.access.checkout.com/connect/token` |

> **Tip:** Store the base URL in an environment variable (e.g. `CKO_BASE_URL`) so you
> never hard-code it and can switch environments by changing one value.

### Types of Keys

Checkout.com issues several key types with different powers. Use the least-privileged
key that does the job.

| Key | Prefix (sandbox) | Where it runs | Used for |
|-----|------------------|---------------|----------|
| **Secret key** | `sk_sbox_...` | Server only | All server-side API calls |
| **Public key** | `pk_sbox_...` | Browser / mobile | Flow & Frames tokenization |
| **OAuth client** | `cli_...` + secret | Server | Granular, scoped access |

- **Secret keys** must never be exposed to a browser, mobile app, log, or commit.
- **Public keys** are safe to embed in client code; they can only tokenize.
- **OAuth clients** are the recommended modern approach for fine-grained scopes.

### Authentication Method 1: Secret Key (Bearer)

The simplest method is to send your secret key directly as a bearer token.

```bash
curl https://api.sandbox.checkout.com/payments \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{ "source": {"type":"token","token":"tok_..."}, "amount": 1000, "currency": "USD" }'
```

### Authentication Method 2: OAuth 2.0 Client Credentials

The recommended approach for new integrations is **OAuth 2.0** with the
`client_credentials` grant. You exchange a `client_id` and `client_secret` for a
short-lived **bearer access token (JWT)**, then use that token on API calls.

**Step 1 — request an access token:**

```bash
curl https://access.sandbox.checkout.com/connect/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials" \
  -d "client_id=ack_xxxxxxxxxxxxxxxxxxxx" \
  -d "client_secret=xxxxxxxxxxxxxxxxxxxx" \
  -d "scope=gateway"
```

**Response:**

```json
{
  "access_token": "eyJhbGciOiJSUzI1NiIsInR5cCI6...",
  "expires_in": 3600,
  "token_type": "Bearer"
}
```

**Step 2 — call the API with the access token:**

```bash
curl https://api.sandbox.checkout.com/payments \
  -H "Authorization: Bearer eyJhbGciOiJSUzI1NiIsInR5cCI6..." \
  -H "Content-Type: application/json" \
  -d '{ "source": {"type":"token","token":"tok_..."}, "amount": 1000, "currency": "USD" }'
```

> **Cache the access token** until it is close to expiry (`expires_in` seconds).
> Requesting a new token on every API call wastes latency and may be rate-limited.

### OAuth Scopes

OAuth clients are granted specific **scopes** so a key only has the powers it needs.
Common scopes include:

| Scope | Grants |
|-------|--------|
| `gateway` | Request and manage payments |
| `payment-sessions:pay` | Create and pay Payment Sessions (Flow) |
| `vault-tokenization` | Tokenize card credentials |
| `vault` | Manage stored payment instruments |
| `transfers` | Move money between accounts |
| `payouts` / `fx-rates` | Request payouts and quotes |

> For **Flow**, the public key needs `payment-sessions:pay` and `vault-tokenization`.

### Minimal SDK Setup (Node.js)

Checkout.com publishes official server SDKs. The Node SDK abstracts auth and base URLs:

```js
import { Checkout } from 'checkout-sdk-node';

// OAuth: pass client id + secret + environment
const cko = new Checkout('sk_sbox_xxxxxxxxxxxxxxxxxxxx', {
  pk: 'pk_sbox_xxxxxxxxxxxxxxxxxxxx',
  environment: 'sandbox', // or 'production'
});

const payment = await cko.payments.request({
  source: { type: 'token', token: 'tok_xxxxxxxxxxxx' },
  amount: 1000,
  currency: 'USD',
  reference: 'ORD-1001',
});
console.log(payment.status); // "Authorized"
```

### Idempotency

The Unified Payments API supports **idempotency**, so you can safely retry a request
without creating a duplicate payment. Send a unique key in the header:

```bash
curl https://api.sandbox.checkout.com/payments \
  -H "Authorization: Bearer sk_sbox_..." \
  -H "Cko-Idempotency-Key: 3f9b2c1a-7e5d-4a2b-9c8e-1d2f3a4b5c6d" \
  -H "Content-Type: application/json" \
  -d '{ "source": {"type":"token","token":"tok_..."}, "amount": 1000, "currency": "USD" }'
```

If the same key is replayed, the original response is returned instead of a new payment.

### Key Takeaways

- Keep **Sandbox** and **Production** strictly separate; they use different keys and
  base URLs.
- Use **secret keys** server-side only and **public keys** for client tokenization.
- Prefer **OAuth 2.0 client credentials** with narrow **scopes** for new integrations,
  and **cache** the access token until near expiry.
- Set base URLs and keys via environment variables, never hard-coded.
- Use **`Cko-Idempotency-Key`** to make payment requests safely retryable.
