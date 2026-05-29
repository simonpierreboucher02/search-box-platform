# Square
## 8. Webhooks and Events

**Webhooks** are server-to-server notifications that Square sends to your application when something happens — a payment completes, an order updates, a subscription renews. They replace fragile polling with real-time, event-driven updates. Because your notification URL is public and callable by anyone, **every notification must be cryptographically verified** before you trust it.

### Why Use Webhooks

| Without webhooks | With webhooks |
|------------------|---------------|
| Poll `ListPayments` on a timer | Receive `payment.updated` instantly |
| Stale data between polls | Near-real-time state |
| Wasted API calls and rate-limit pressure | Push-only, efficient |

### Anatomy of a Subscription

A **webhook subscription** registers three things:

1. A **notification URL** (your HTTPS endpoint).
2. The **event types** you care about (e.g. `payment.updated`).
3. The **API version** that shapes the event payloads.

You can create subscriptions in the **Developer Console** or programmatically via the **Webhook Subscriptions API**.

```bash
curl https://connect.squareup.com/v2/webhooks/subscriptions \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "idempotency_key": "wh-001",
    "subscription": {
      "name": "Payment events",
      "notification_url": "https://example.com/webhooks/square",
      "event_types": ["payment.created", "payment.updated"],
      "api_version": "2026-01-22"
    }
  }'
```

### Common Event Types

| Event | Fires when |
|-------|-----------|
| `payment.created` / `payment.updated` | A payment is created or changes status |
| `refund.created` / `refund.updated` | A refund is issued or settles |
| `order.created` / `order.updated` / `order.fulfillment.updated` | Order or fulfillment changes |
| `customer.created` / `customer.updated` | Customer profile changes |
| `subscription.created` / `subscription.updated` | Subscription lifecycle changes |
| `invoice.published` / `invoice.payment_made` | Invoice activity |
| `oauth.authorization.revoked` | A seller revokes your app's access |

### Event Payload Shape

Every notification body shares a common envelope:

```json
{
  "merchant_id": "MERCHANT_ID",
  "type": "payment.updated",
  "event_id": "f3a2...",
  "created_at": "2026-05-29T15:00:00Z",
  "data": {
    "type": "payment",
    "id": "PAYMENT_ID",
    "object": {
      "payment": {
        "id": "PAYMENT_ID",
        "status": "COMPLETED",
        "amount_money": { "amount": 1250, "currency": "USD" }
      }
    }
  }
}
```

Use `type` to route, `merchant_id` to scope to the right seller, and `event_id` to **deduplicate** (Square may deliver the same event more than once).

### Signature Verification (Mandatory)

Every notification carries an **`x-square-hmacsha256-signature`** header. Its value is an **HMAC-SHA-256** computed from:

1. Your subscription's **signature key**, plus
2. The exact **notification URL**, plus
3. The **raw request body** (bytes as received — do not re-serialize).

To verify, recompute the HMAC and compare it to the header using a **constant-time** comparison to defeat timing attacks.

```js
import crypto from "node:crypto";

function isValidSquareSignature(rawBody, signatureHeader) {
  const signatureKey = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;
  const notificationUrl = "https://example.com/webhooks/square";

  // Square signs the concatenation of the URL and the raw body.
  const payload = notificationUrl + rawBody;
  const expected = crypto
    .createHmac("sha256", signatureKey)
    .update(payload, "utf8")
    .digest("base64");

  const a = Buffer.from(expected);
  const b = Buffer.from(signatureHeader || "");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
```

### Express Endpoint Example

Capture the **raw** body before any JSON middleware parses it, or the signature will never match.

```js
import express from "express";
const app = express();

// Preserve the raw bytes for signature verification.
app.use("/webhooks/square", express.raw({ type: "*/*" }));

app.post("/webhooks/square", (req, res) => {
  const rawBody = req.body.toString("utf8");
  const sig = req.header("x-square-hmacsha256-signature");

  if (!isValidSquareSignature(rawBody, sig)) {
    return res.status(403).send("invalid signature");
  }

  const event = JSON.parse(rawBody);

  // Acknowledge immediately, then process asynchronously.
  res.sendStatus(200);
  enqueueForProcessing(event); // dedupe on event.event_id
});
```

### Reliability Rules

- **Respond fast with 2xx.** Square treats a non-2xx or a slow response as a failure and **retries** with backoff. Acknowledge first, process later (queue/worker).
- **Deduplicate** on `event_id` — retries and at-least-once delivery mean you may see the same event twice.
- **Be idempotent.** Processing the same event twice must not double-apply effects.
- **Verify every time**, including in Sandbox.

### Sandbox to Production

You can test webhooks in **Sandbox** with a separate subscription and signature key. When moving to production, create a **new subscription** against the production application, point it at your production URL, and use the **production signature key** — Sandbox and production keys differ. Square can send a test event from the Developer Console to confirm connectivity.

### Rotating the Signature Key

If a signature key is ever exposed, rotate it via the **UpdateWebhookSubscriptionSignatureKey** endpoint and redeploy with the new value. Treat the key like any other secret.

### Key Takeaways

- A **webhook subscription** registers a **notification URL**, **event types**, and an **API version**.
- Every event carries `type`, `merchant_id`, and a unique `event_id` — route, scope, and **deduplicate** on these.
- **Verify the `x-square-hmacsha256-signature`** header by recomputing HMAC-SHA-256 over `notificationUrl + rawBody` with your **signature key**, using a **constant-time** compare.
- Capture the **raw body** before JSON parsing, **respond 2xx fast**, and process asynchronously with **idempotent**, deduped handlers.
- Sandbox and production use **separate subscriptions and signature keys**; rotate the key if it leaks.
