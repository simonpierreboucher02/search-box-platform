# Coinbase Commerce
## 7. Webhooks & Signature Verification

The **redirect URL tells you the customer came back; the webhook tells you they actually paid.** Webhooks are the authoritative, server-to-server signal that drives fulfillment. This chapter covers configuring webhooks, the event model, and — most importantly — **verifying the HMAC signature** so attackers cannot forge payment notifications.

### What a webhook is

When a charge changes state, Coinbase Commerce sends an HTTP `POST` to the endpoint URL you registered in **Settings → Notifications**. The body contains the event and the full charge object.

### Webhook event types

| Event | Charge reaches | Typical handling |
|-------|----------------|------------------|
| `charge:created` | `NEW` | Log; nothing to fulfill yet |
| `charge:pending` | `PENDING` | Mark order "processing" |
| `charge:confirmed` | `COMPLETED` | **Fulfill the order** |
| `charge:failed` | `EXPIRED`/failed | Mark order abandoned |
| `charge:delayed` | late payment | Reconcile (chapter 8) |
| `charge:resolved` | `RESOLVED` | Fulfill if appropriate |

The single most important event is **`charge:confirmed`**.

### Webhook payload shape

```json
{
  "id": "evt_8f3a...",
  "scheduled_for": "2026-05-29T12:02:14Z",
  "event": {
    "id": "evt_8f3a...",
    "type": "charge:confirmed",
    "api_version": "2018-03-22",
    "created_at": "2026-05-29T12:02:14Z",
    "data": {
      "id": "f6972f00-7b58-4e4c-9c45-0c6e3a1e9c11",
      "code": "66BEOV2A",
      "pricing_type": "fixed_price",
      "pricing": {
        "local": { "amount": "100.00", "currency": "USD" },
        "settlement": { "amount": "100.00", "currency": "USDC" }
      },
      "metadata": { "order_id": "ord_8842" },
      "timeline": [ { "status": "COMPLETED", "time": "2026-05-29T12:02:14Z" } ]
    }
  }
}
```

Your `metadata` (e.g. `order_id`) is echoed here, which is how you map the event back to your internal order.

### The signature header

Every webhook request includes the header:

```
X-CC-Webhook-Signature: <hex digest>
```

This value is the **SHA-256 HMAC** of the **raw request body**, computed with your **webhook shared secret** as the key. The shared secret is found in the dashboard under **Settings → Notifications**.

> You must verify the signature against the **raw, unparsed request body bytes**. If your framework parses JSON before you can read the raw body, the signature will not match.

### Verifying the signature (Node.js / Express)

The key trick is capturing the raw body. With Express, use the `verify` option of `express.json()` to stash the raw buffer:

```javascript
import express from 'express';
import crypto from 'node:crypto';

const app = express();
const WEBHOOK_SECRET = process.env.COINBASE_COMMERCE_WEBHOOK_SECRET;

// Capture the raw body for signature verification
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf; // Buffer of the exact bytes received
    },
  })
);

function verifyCommerceSignature(rawBody, signature, secret) {
  const computed = crypto
    .createHmac('sha256', secret)
    .update(rawBody) // raw bytes, NOT the parsed object
    .digest('hex');

  // Constant-time comparison to avoid timing attacks
  const a = Buffer.from(computed, 'hex');
  const b = Buffer.from(signature, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

app.post('/webhooks/coinbase', (req, res) => {
  const signature = req.get('X-CC-Webhook-Signature');

  if (!signature || !verifyCommerceSignature(req.rawBody, signature, WEBHOOK_SECRET)) {
    return res.status(400).send('Invalid signature');
  }

  const { type, data } = req.body.event;

  switch (type) {
    case 'charge:confirmed':
      handleConfirmed(data); // fulfill
      break;
    case 'charge:failed':
      handleFailed(data);
      break;
    case 'charge:pending':
      handlePending(data);
      break;
    default:
      // log and ignore unknown/uninteresting events
      break;
  }

  // Acknowledge quickly (within a few seconds)
  res.status(200).send('ok');
});
```

### Verifying with raw `crypto` (framework-agnostic)

```javascript
import crypto from 'node:crypto';

export function isValidWebhook(rawBodyString, signatureHeader, secret) {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBodyString, 'utf8')
    .digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(expected),
    Buffer.from(signatureHeader)
  );
}
```

### Verifying in other languages

Python (Flask):

```python
import hmac, hashlib

def verify(raw_body: bytes, signature: str, secret: str) -> bool:
    computed = hmac.new(secret.encode(), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(computed, signature)
```

### Idempotency and reliability

Webhooks can be **delivered more than once** and may arrive **out of order**. Build accordingly:

- **Idempotency** — record processed `event.id` values; skip duplicates.
- **State guards** — only transition an order forward (e.g. ignore a `pending` event that arrives after `confirmed`).
- **Fast ACK** — return `200` quickly, then do heavy work asynchronously (queue the job). Coinbase **retries** failed deliveries, so slow handlers cause duplicate sends.
- **Persist before acting** — store the event, then process; this lets you replay if your handler crashes.

```javascript
async function handleConfirmed(charge) {
  const orderId = charge.metadata?.order_id;
  const order = await db.orders.findById(orderId);

  if (!order || order.status === 'fulfilled') return; // idempotent

  // Re-verify amount server-side against settlement value
  if (charge.pricing?.settlement?.currency === 'USDC') {
    await fulfillOrder(order, charge);
    await db.orders.update(orderId, { status: 'fulfilled', chargeId: charge.id });
  }
}
```

### Local testing

- Use a tunneling tool (e.g. ngrok) to expose `localhost` over HTTPS so the dashboard can reach it.
- Trigger real low-value charges, or resend events from the dashboard's webhook log.
- Log the raw body and the computed vs received signature when debugging mismatches — the usual culprit is body parsing altering the bytes.

### Key Takeaways

- Webhooks are the **authoritative** payment signal; fulfill on **`charge:confirmed`**, not on the redirect.
- Verify the **`X-CC-Webhook-Signature`** header as an **HMAC-SHA256** of the **raw request body** using your **webhook shared secret**, with a **constant-time** comparison.
- Capture the **raw body bytes** before JSON parsing, or the signature will never match.
- Webhooks can be **duplicated and reordered** — make handlers **idempotent** (track `event.id`), use **state guards**, and **ACK fast** then process async.
- Re-validate the amount against **`pricing.settlement`** before fulfilling; test locally via a tunnel and the dashboard's resend feature.
