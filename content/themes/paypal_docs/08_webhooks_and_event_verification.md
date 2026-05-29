# PayPal
## 8. Webhooks and Event Verification

**Webhooks** are how PayPal notifies your server of events asynchronously — a
payment captured, a subscription cancelled, a dispute opened. Relying on webhooks
(rather than polling) is the correct way to keep your system in sync. Critically,
you must **verify** every incoming webhook to ensure it genuinely came from
PayPal.

### Why Webhooks Matter

Synchronous API responses can be lost to timeouts, and some state changes happen
later (recurring charges, disputes, refunds settling). Webhooks deliver these
events reliably, with automatic retries on failure.

### Subscribing to Events

You configure webhooks per app — either in the **Developer Dashboard** under your
app's settings, or via the API. Each app can have up to **10 webhook URLs**, and
each URL subscribes to specific event types (or `*` for all).

**Create a webhook subscription via API:**

```bash
curl -X POST https://api-m.sandbox.paypal.com/v1/notifications/webhooks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -d '{
    "url": "https://example.com/paypal/webhook",
    "event_types": [
      { "name": "CHECKOUT.ORDER.APPROVED" },
      { "name": "PAYMENT.CAPTURE.COMPLETED" },
      { "name": "PAYMENT.CAPTURE.REFUNDED" },
      { "name": "BILLING.SUBSCRIPTION.ACTIVATED" },
      { "name": "BILLING.SUBSCRIPTION.CANCELLED" }
    ]
  }'
```

The response returns a **webhook id** — store it; you need it to verify events.

### Common Event Types

| Event name | Fires when |
|------------|-----------|
| `CHECKOUT.ORDER.APPROVED` | Buyer approves an order |
| `CHECKOUT.ORDER.COMPLETED` | An order is completed |
| `PAYMENT.CAPTURE.COMPLETED` | Funds captured |
| `PAYMENT.CAPTURE.DENIED` | A capture was denied |
| `PAYMENT.CAPTURE.REFUNDED` | A capture was refunded |
| `PAYMENT.AUTHORIZATION.CREATED` | Funds authorized (held) |
| `PAYMENT.SALE.COMPLETED` | A recurring sale completed |
| `BILLING.SUBSCRIPTION.CREATED` | Subscription created |
| `BILLING.SUBSCRIPTION.ACTIVATED` | Subscription active |
| `BILLING.SUBSCRIPTION.CANCELLED` | Subscription cancelled |
| `BILLING.SUBSCRIPTION.PAYMENT.FAILED` | Recurring payment failed |
| `CUSTOMER.DISPUTE.CREATED` | A buyer opened a dispute |
| `VAULT.PAYMENT-TOKEN.CREATED` | A payment method was vaulted |

### Anatomy of a Webhook Event

PayPal POSTs a JSON body and a set of signature headers:

```json
{
  "id": "WH-2WR32451HC0233532-67976317FL4543714",
  "event_version": "1.0",
  "create_time": "2026-05-29T18:14:22.000Z",
  "resource_type": "capture",
  "event_type": "PAYMENT.CAPTURE.COMPLETED",
  "summary": "Payment completed for $ 100.0 USD",
  "resource": {
    "id": "3C679366HH908993F",
    "status": "COMPLETED",
    "amount": { "currency_code": "USD", "value": "100.00" }
  }
}
```

Signature-related **request headers**:

| Header | Used for |
|--------|----------|
| `PAYPAL-TRANSMISSION-ID` | Unique transmission identifier |
| `PAYPAL-TRANSMISSION-TIME` | Timestamp of the transmission |
| `PAYPAL-TRANSMISSION-SIG` | The signature to verify |
| `PAYPAL-CERT-URL` | URL of PayPal's signing certificate |
| `PAYPAL-AUTH-ALGO` | Signature algorithm (e.g. `SHA256withRSA`) |

### Verifying a Webhook (API Method)

The simplest, recommended approach is to post the event back to PayPal's
**verify-webhook-signature** endpoint along with your stored webhook id.

**Endpoint:** `POST /v1/notifications/verify-webhook-signature`

```bash
curl -X POST https://api-m.sandbox.paypal.com/v1/notifications/verify-webhook-signature \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -d '{
    "auth_algo": "SHA256withRSA",
    "cert_url": "https://api-m.sandbox.paypal.com/v1/notifications/certs/CERT-...",
    "transmission_id": "...",
    "transmission_sig": "...",
    "transmission_time": "2026-05-29T18:14:22Z",
    "webhook_id": "8JT...",
    "webhook_event": { /* the exact event body PayPal sent */ }
  }'
```

The response tells you whether the event is authentic:

```json
{ "verification_status": "SUCCESS" }
```

Only process the event if `verification_status` is `SUCCESS`; otherwise reject.

### Express Listener Example

```js
import express from "express";
import { getAccessToken } from "./paypal-auth.js";

const app = express();
const BASE = process.env.PAYPAL_BASE_URL;

// Capture the RAW body — verification must use the exact bytes PayPal sent.
app.post("/paypal/webhook",
  express.json({ verify: (req, _res, buf) => { req.rawBody = buf; } }),
  async (req, res) => {
    const token = await getAccessToken();

    const verifyRes = await fetch(`${BASE}/v1/notifications/verify-webhook-signature`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        auth_algo: req.headers["paypal-auth-algo"],
        cert_url: req.headers["paypal-cert-url"],
        transmission_id: req.headers["paypal-transmission-id"],
        transmission_sig: req.headers["paypal-transmission-sig"],
        transmission_time: req.headers["paypal-transmission-time"],
        webhook_id: process.env.PAYPAL_WEBHOOK_ID,
        webhook_event: req.body,
      }),
    });

    const { verification_status } = await verifyRes.json();
    if (verification_status !== "SUCCESS") {
      return res.sendStatus(400);          // reject unverified events
    }

    // Idempotency: skip events already processed (track event.id).
    if (await alreadyProcessed(req.body.id)) return res.sendStatus(200);

    switch (req.body.event_type) {
      case "PAYMENT.CAPTURE.COMPLETED":
        await fulfillOrder(req.body.resource);
        break;
      case "BILLING.SUBSCRIPTION.CANCELLED":
        await revokeAccess(req.body.resource);
        break;
    }

    await markProcessed(req.body.id);
    res.sendStatus(200);                    // ACK fast
  });

app.listen(3000);
```

### Best Practices for Listeners

- **Verify every event** before acting on it.
- **ACK quickly** with `200`; do heavy work asynchronously. PayPal retries on
  non-2xx responses.
- **Be idempotent**: track each event `id` so retries/duplicates don't
  double-process.
- **Re-fetch the resource** from the API when in doubt, rather than trusting the
  payload alone.
- Use the **Webhooks Simulator** in the dashboard to send test events.

### Local Development

Webhooks need a public HTTPS URL. During development, expose your local server
with a tunnel (e.g. ngrok) and point the webhook subscription at the tunnel URL.

### Key Takeaways

- Webhooks deliver events asynchronously; subscribe per app (max **10 URLs**) to
  specific `event_types` or `*`.
- Each event includes signature headers (`PAYPAL-TRANSMISSION-*`,
  `PAYPAL-CERT-URL`, `PAYPAL-AUTH-ALGO`).
- **Verify** every event via `POST /v1/notifications/verify-webhook-signature`
  with your stored `webhook_id`; act only on `verification_status: SUCCESS`.
- ACK fast with `200`, process async, and be **idempotent** on event `id`.
- Use the **Webhooks Simulator** and tunnels for local testing.
