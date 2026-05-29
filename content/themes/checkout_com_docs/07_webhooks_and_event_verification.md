# Checkout.com
## 7. Webhooks & Event Verification

Many payment outcomes are **asynchronous**: 3DS authentications, APM redirects, captures,
refunds, and payouts all complete after your initial API call returns. **Webhooks** are
how Checkout.com tells your server the final result. This file covers receiving,
verifying, and processing them reliably.

### Why Webhooks Matter

You should never rely solely on the synchronous API response or a browser redirect to
determine a payment's fate. The **source of truth** is the webhook (backed by
`GET /payments/{id}`). Webhooks let you:

- Confirm a `Pending` payment was finally `Captured` or `Declined`.
- React to disputes, refunds, and payout completions.
- Drive order fulfilment and customer notifications.

### Configuring a Webhook

Create a webhook in the Dashboard (or via the API), pointing at a public HTTPS endpoint,
and subscribe to the event types you care about. When you create it, generate a
**signature key** — this secret is used to sign every payload so you can verify
authenticity.

| Setting | Notes |
|---------|-------|
| **URL** | Public, HTTPS, must respond within **10 seconds** |
| **Events** | Subscribe only to what you process |
| **Signature key** | Secret used for the `Cko-Signature` HMAC |

### Common Event Types

| Event type | Meaning |
|------------|---------|
| `payment_approved` | Authorization approved |
| `payment_captured` | Funds captured |
| `payment_declined` | Issuer/risk declined |
| `payment_voided` | Authorization cancelled |
| `payment_refunded` | Funds returned |
| `payment_pending` | Awaiting an async step |
| `payment_expired` | Authorization lapsed |
| `dispute_received` | Chargeback opened |
| `payment_paid` | APM payment completed |

### Anatomy of a Webhook Payload

```json
{
  "id": "evt_az5sblvku4ge3dwpztvyizgcau",
  "type": "payment_captured",
  "created_on": "2026-05-29T10:15:42.000Z",
  "data": {
    "id": "pay_mbabizu24mvu3mela5njyhpit4",
    "amount": 6540,
    "currency": "USD",
    "reference": "ORD-2024-0918",
    "action_id": "act_y3oqhf46pyzuxjbcn2giaqnb44",
    "response_code": "10000",
    "response_summary": "Approved"
  },
  "_links": {
    "self": { "href": ".../events/evt_az5sblvku4ge3dwpztvyizgcau" },
    "payment": { "href": ".../payments/pay_mbabizu24mvu3mela5njyhpit4" }
  }
}
```

### Verifying the Signature

Checkout.com signs the **raw request body** with HMAC-SHA256 using your **signature
key** and sends the result in the **hex-encoded (Base16) `Cko-Signature` header**. To
verify, recompute the HMAC over the exact bytes received and compare.

> **Critical:** Compute the HMAC over the **raw, unparsed body**. If you deserialize the
> JSON and re-serialize it, number precision and key order can change, breaking the
> comparison.

**Node.js / Express verification:**

```js
import express from 'express';
import crypto from 'crypto';

const app = express();
const SIGNATURE_KEY = process.env.CKO_WEBHOOK_KEY;

// Capture the RAW body — do not let a JSON parser touch it first.
app.post('/webhooks/checkout',
  express.raw({ type: 'application/json' }),
  (req, res) => {
    const signature = req.get('Cko-Signature');
    const expected = crypto
      .createHmac('sha256', SIGNATURE_KEY)
      .update(req.body)            // req.body is a Buffer of the raw bytes
      .digest('hex');

    const ok =
      signature &&
      signature.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));

    if (!ok) return res.status(401).send('Invalid signature');

    const event = JSON.parse(req.body.toString('utf8'));
    handleEvent(event);          // process AFTER verifying
    return res.status(200).send('OK');
  });
```

**Python / Flask verification:**

```python
import hmac, hashlib, os
from flask import Flask, request, abort

app = Flask(__name__)
KEY = os.environ["CKO_WEBHOOK_KEY"].encode()

@app.post("/webhooks/checkout")
def webhook():
    raw = request.get_data()  # raw bytes, before any JSON parsing
    expected = hmac.new(KEY, raw, hashlib.sha256).hexdigest()
    received = request.headers.get("Cko-Signature", "")
    if not hmac.compare_digest(expected, received):
        abort(401)
    event = request.get_json()
    handle_event(event)
    return "", 200
```

> Always use a **constant-time comparison** (`timingSafeEqual` / `compare_digest`) to
> avoid timing attacks.

### Acknowledging and Retries

Your endpoint must return a **2xx status within 10 seconds**. If it does not (timeout,
5xx, network error), Checkout.com **automatically retries up to eight times** at
increasing intervals.

Best practices for the handler:

1. **Verify the signature first**, before any processing.
2. **Acknowledge fast.** Return `200` immediately, then process heavy work async (queue).
3. **Be idempotent.** The same `evt_...` id may arrive more than once; dedupe on it.
4. **Re-fetch on doubt.** For critical actions, call `GET /payments/{id}` to confirm
   the authoritative state.

```js
function handleEvent(event) {
  if (alreadyProcessed(event.id)) return; // idempotency by event id
  markProcessed(event.id);
  enqueue(event);                         // do the real work off the request path
}
```

### Mapping Events to Order State

| Event | Order action |
|-------|--------------|
| `payment_captured` / `payment_paid` | Mark paid, fulfil |
| `payment_declined` | Mark failed, notify customer |
| `payment_refunded` | Mark refunded, adjust inventory |
| `dispute_received` | Flag for review, gather evidence |

### Testing Webhooks

In the **sandbox**, trigger real events by making test payments (file 09) and watch your
endpoint receive them. For local development, expose your server with a tunnel (e.g.
ngrok) and point the webhook URL at the tunnel. The Dashboard shows recent delivery
attempts and their response codes for debugging.

### Key Takeaways

- Webhooks are the **source of truth** for asynchronous outcomes; never rely only on
  the sync response or browser redirect.
- Verify every payload with **HMAC-SHA256** over the **raw body**, comparing against the
  hex **`Cko-Signature`** header using a **constant-time** comparison.
- Respond **2xx within 10 seconds**; failures are **retried up to eight times**.
- Make handlers **idempotent** (dedupe on `evt_...` id) and do heavy work
  asynchronously.
- Re-confirm critical states with **`GET /payments/{id}`**.
