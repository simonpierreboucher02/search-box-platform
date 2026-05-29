# Plaid
## 8. Webhooks & Data Freshness

Plaid does most of its work asynchronously: it refreshes Items in the background, detects errors, and notifies you via **webhooks**. Building a reliable webhook handler is what keeps your data fresh without wasteful polling. This chapter covers registering webhooks, the key webhook types, verifying authenticity, and the recommended event-driven sync pattern.

### How Webhooks Work

You register a single HTTPS endpoint, and Plaid POSTs JSON to it whenever something happens to one of your Items. You register the URL either when creating the `link_token` (`webhook` field) or per-Item via `/item/webhook/update`.

```bash
curl -X POST https://sandbox.plaid.com/item/webhook/update \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "access_token": "access-sandbox-de3ce8ef...",
    "webhook": "https://api.myapp.com/plaid/webhook"
  }'
```

Every webhook payload carries a `webhook_type` (the product/category) and a `webhook_code` (the specific event), plus the `item_id` it concerns.

### Webhook Categories

| webhook_type | Purpose |
|--------------|---------|
| `TRANSACTIONS` | New, modified, or removed transactions are available. |
| `ITEM` | Item-level events: errors, pending expiration, webhook acks. |
| `AUTH` | Auth-specific events (e.g. verification status changes). |
| `IDENTITY_VERIFICATION` | IDV session status updates. |
| `INCOME` | Income verification readiness. |
| `HOLDINGS` / `INVESTMENTS_TRANSACTIONS` | Investments data updates. |

### The Transactions Webhook (Sync Era)

When using `/transactions/sync`, listen for exactly one transactions webhook:

```json
{
  "webhook_type": "TRANSACTIONS",
  "webhook_code": "SYNC_UPDATES_AVAILABLE",
  "item_id": "M5eVJqLnv3tbzdngLDp9FL5OlDNxlNhlE55op",
  "initial_update_complete": true,
  "historical_update_complete": false,
  "environment": "production"
}
```

`SYNC_UPDATES_AVAILABLE` tells you to run your sync loop. The booleans report progress: `initial_update_complete` is `true` once at least ~30 days are available; `historical_update_complete` is `true` once the full history (up to 24 months) is loaded.

> When on `/transactions/sync`, **ignore** the legacy `INITIAL_UPDATE`, `HISTORICAL_UPDATE`, `DEFAULT_UPDATE`, and `TRANSACTIONS_REMOVED` codes. Plaid still emits them for backward compatibility, but `SYNC_UPDATES_AVAILABLE` carries everything you need.

### Critical ITEM Webhooks

The `ITEM` type surfaces problems you must act on:

| webhook_code | Meaning | Action |
|--------------|---------|--------|
| `ERROR` | The Item entered an error state (often `ITEM_LOGIN_REQUIRED`). | Prompt the user to re-link via update mode. |
| `PENDING_EXPIRATION` | Consent is about to expire. | Prompt re-consent. |
| `NEW_ACCOUNTS_AVAILABLE` | The user has new accounts you could add. | Offer Link update mode. |
| `WEBHOOK_UPDATE_ACKNOWLEDGED` | Confirms a webhook URL change. | Informational. |

```json
{
  "webhook_type": "ITEM",
  "webhook_code": "ERROR",
  "item_id": "M5eVJq...",
  "error": {
    "error_type": "ITEM_ERROR",
    "error_code": "ITEM_LOGIN_REQUIRED",
    "error_message": "the login details of this item have changed..."
  }
}
```

### Verifying Webhook Authenticity

Because your endpoint is public, you must confirm a webhook genuinely came from Plaid. Plaid signs each request with a JWT in the **`Plaid-Verification`** header. You verify it by fetching the corresponding public key from `/webhook_verification_key/get` and validating the JWT's `ES256` signature, then comparing a SHA-256 hash of the raw request body to the `request_body_sha256` claim.

```js
import jwt from 'jsonwebtoken';
import jwkToPem from 'jwk-to-pem';
import crypto from 'crypto';

async function verifyWebhook(req) {
  const token = req.headers['plaid-verification'];
  const decoded = jwt.decode(token, { complete: true });
  if (decoded.header.alg !== 'ES256') throw new Error('bad alg');

  // Fetch & cache the key by kid
  const { data } = await plaidClient.webhookVerificationKeyGet({ key_id: decoded.header.kid });
  const pem = jwkToPem(data.key);

  const claims = jwt.verify(token, pem, { algorithms: ['ES256'], maxAge: '5 min' });

  // Compare body hash (use the RAW body, before JSON parsing)
  const bodyHash = crypto.createHash('sha256').update(req.rawBody).digest('hex');
  if (bodyHash !== claims.request_body_sha256) throw new Error('body hash mismatch');
}
```

Capture the **raw** request body before parsing — re-serializing parsed JSON will change the bytes and break the hash check.

### A Robust Handler

```js
app.post('/plaid/webhook', express.json({ verify: captureRawBody }), async (req, res) => {
  // 1) Acknowledge fast so Plaid does not retry
  res.sendStatus(200);

  // 2) Verify off the hot path
  try { await verifyWebhook(req); } catch (e) { return logger.warn('unverified webhook', e); }

  const { webhook_type, webhook_code, item_id } = req.body;

  if (webhook_type === 'TRANSACTIONS' && webhook_code === 'SYNC_UPDATES_AVAILABLE') {
    await enqueue('sync-transactions', { item_id });   // do work in a background job
  } else if (webhook_type === 'ITEM' && webhook_code === 'ERROR') {
    await markItemNeedsReauth(item_id, req.body.error);
  }
});
```

Best practices for the handler:

- **Respond 200 quickly.** Do heavy work in a background queue; Plaid retries on non-2xx.
- **Resolve by `item_id`.** Webhooks carry `item_id`, not `access_token` — index your DB accordingly (chapter 4).
- **Be idempotent.** The same webhook may arrive more than once.
- **Always verify** in Production before trusting the payload.

### Testing Webhooks in Sandbox

Use `/sandbox/item/fire_webhook` to trigger events on demand:

```bash
curl -X POST https://sandbox.plaid.com/sandbox/item/fire_webhook \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "access_token": "access-sandbox-de3ce8ef...",
    "webhook_code": "SYNC_UPDATES_AVAILABLE"
  }'
```

Combine this with a tunneling tool (e.g. ngrok) to receive webhooks on your local machine during development.

### Key Takeaways

- Register one HTTPS webhook endpoint; every payload carries `webhook_type`, `webhook_code`, and `item_id`.
- With `/transactions/sync`, react only to **`SYNC_UPDATES_AVAILABLE`** and ignore the legacy transaction codes.
- Handle **ITEM** `ERROR` / `PENDING_EXPIRATION` by sending users into Link update mode.
- **Verify** every Production webhook via the `Plaid-Verification` JWT and a raw-body SHA-256 check.
- Respond 200 immediately, process in a background job, resolve by `item_id`, and stay idempotent; test with `/sandbox/item/fire_webhook`.
