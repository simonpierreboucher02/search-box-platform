# Stripe
## 7. Webhooks and Events

Webhooks are how Stripe tells your backend that something happened — a payment succeeded, an invoice was paid, a subscription was canceled. Because the authoritative result of a payment is **asynchronous**, webhooks are not optional: they are the only reliable way to fulfill orders and keep your database in sync. This chapter covers receiving, verifying, and processing events correctly.

### Why Webhooks Are Mandatory

A customer's browser can close, lose connection, or skip a redirect right after paying. The webhook still arrives. Rules:

- **Never fulfill an order from a redirect / success URL alone.**
- Treat `payment_intent.succeeded` and `checkout.session.completed` as the source of truth.
- Keep app state (subscription status, entitlements) driven by webhooks.

### The Event Object

When something happens, Stripe creates an **Event** (`evt_`) and POSTs it to your registered endpoint(s).

```json
{
  "id": "evt_1Abc...",
  "object": "event",
  "type": "payment_intent.succeeded",
  "api_version": "2026-05-27",
  "created": 1716950000,
  "data": {
    "object": { "id": "pi_123", "object": "payment_intent", "amount": 2000, "status": "succeeded" }
  }
}
```

### Snapshot Events vs Thin Events

Stripe supports two event styles:

| Type | Payload | Use when |
|------|---------|----------|
| **Snapshot events** | Full object embedded in `data.object` (rendered at your account's API version) | Most cases — recommended; no extra API call needed |
| **Thin events** | Minimal payload with just IDs/links; you fetch current state via API | You always need the latest state or want smaller payloads |

For typical integrations, **snapshot events** are the right default.

### Registering an Endpoint

Create a webhook endpoint in Dashboard → Developers → Webhooks (or via API), select the event types you care about, and copy the **signing secret** (`whsec_...`). Each endpoint has its own secret; test and live differ.

### Signature Verification (Critical)

Stripe signs every event with the **`Stripe-Signature`** header. You **must** verify it using the official SDK helper and the **raw request body** — never hand-roll HMAC, and never parse the body to JSON before verifying.

**Node.js / Express** — note `express.raw`, not `express.json`:

```js
const express = require('express');
const app = express();
const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

app.post('/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,                       // raw Buffer
      req.headers['stripe-signature'],
      endpointSecret
    );
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  handleEvent(event); // see below
  res.json({ received: true });      // ack quickly
});
```

**Python / Flask:**

```python
@app.route("/webhook", methods=["POST"])
def webhook():
    payload = request.get_data()  # raw bytes
    sig = request.headers.get("Stripe-Signature")
    try:
        event = stripe.Webhook.construct_event(
            payload, sig, os.environ["STRIPE_WEBHOOK_SECRET"]
        )
    except (ValueError, stripe.error.SignatureVerificationError):
        return "", 400

    handle_event(event)
    return jsonify(received=True), 200
```

Without verification, an attacker could POST fake events to trigger fulfillment or access grants. The signing secret also enforces a **timestamp tolerance** (default 5 minutes) to block replay attacks.

### Handling Events

Branch on `event.type` and act only on what you need:

```js
function handleEvent(event) {
  switch (event.type) {
    case 'payment_intent.succeeded':
      fulfillOrder(event.data.object.metadata.order_id);
      break;
    case 'checkout.session.completed':
      if (event.data.object.payment_status === 'paid') grantAccess(event.data.object);
      break;
    case 'invoice.paid':
      extendSubscription(event.data.object);
      break;
    case 'invoice.payment_failed':
      flagPastDue(event.data.object);
      break;
    case 'customer.subscription.deleted':
      revokeAccess(event.data.object);
      break;
    default:
      // ignore unhandled types
  }
}
```

### Idempotency: Expect Duplicates

Stripe **retries** failed deliveries and may deliver the same event more than once or out of order. Make handlers idempotent:

- Persist each processed `event.id` (e.g. a unique column / Redis key).
- On receipt, short-circuit if the ID was already handled before mutating state.

```python
if already_processed(event["id"]):
    return jsonify(received=True), 200
mark_processed(event["id"])
```

### Ack Fast, Work Async

Stripe expects a **2xx within a few seconds**. Do heavy work asynchronously:

> **Pattern:** verify signature → enqueue the job (Sidekiq, Celery, SQS, a durable DB queue) → return `200` immediately.

If you do slow work inline, Stripe may time out and retry, causing duplicates and eventual disabling of the endpoint.

### Local Development with the Stripe CLI

Forward real events to localhost and trigger test events without a tunnel:

```bash
# Forward events; prints a whsec_ to use locally
stripe listen --forward-to localhost:4242/webhook

# Fire a specific event for testing
stripe trigger payment_intent.succeeded
stripe trigger checkout.session.completed
```

### Delivery, Retries, and Monitoring

- Stripe **retries with exponential backoff** for up to ~3 days on non-2xx responses.
- The Dashboard shows delivery attempts, response codes, and lets you **resend** events.
- Endpoints that keep failing can be **automatically disabled** — monitor and alert.
- Respond `200` to events you don't handle so they aren't treated as failures.

### Key Takeaways

- Webhooks are the **authoritative, asynchronous** signal — fulfill orders and sync state from them, never from redirects.
- Always **verify the `Stripe-Signature`** using the SDK helper on the **raw body**; the secret also blocks replays.
- Prefer **snapshot events**; use **thin events** only when you need smallest payloads / always-latest state.
- Make handlers **idempotent** (dedupe by `event.id`) because retries cause duplicates and out-of-order delivery.
- **Acknowledge fast (2xx)** and push heavy work to a background queue.
- Use **`stripe listen`** and **`stripe trigger`** for local development.
