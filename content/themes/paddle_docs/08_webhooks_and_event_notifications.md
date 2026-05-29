# Paddle
## 8. Webhooks & Event Notifications (Signature Verification)

**Webhooks** are how Paddle tells your backend what happened — a payment completed, a subscription renewed, a card failed. They are the **authoritative trigger for fulfillment**. Because the client-side checkout event can be spoofed, your business logic (granting access, provisioning, revoking) must run in response to verified webhooks. This file covers subscribing to events, verifying signatures, and processing reliably.

### Notifications vs. Webhooks

In Paddle, an **event** is something that happened. A **notification** (`ntf_`) is a delivered copy of that event sent to a **destination**. Destinations come in two kinds:

- **Webhook destination** — Paddle `POST`s the event JSON to your HTTPS endpoint.
- **Email destination** — a human-readable email (useful for ops alerts).

You configure destinations and choose which event types to subscribe to under **Paddle > Developer Tools > Notifications**.

### Key Event Types

| Event type                    | When it fires                                  |
|-------------------------------|------------------------------------------------|
| `transaction.completed`       | A payment was captured successfully.           |
| `transaction.paid`            | A manual/invoice transaction was paid.         |
| `transaction.payment_failed`  | A payment attempt failed.                      |
| `subscription.created`        | A new subscription started.                    |
| `subscription.activated`      | A trial/subscription became active.            |
| `subscription.updated`        | Plan, items, or schedule changed.              |
| `subscription.canceled`       | A subscription ended.                          |
| `subscription.past_due`       | A renewal failed; dunning started.             |
| `customer.created` / `updated`| Customer records changed.                      |
| `adjustment.created`          | A refund or credit was issued.                 |

### The Webhook Payload Shape

Every webhook body shares a consistent envelope:

```jsonc
{
  "event_id": "evt_01h...",
  "event_type": "subscription.created",
  "occurred_at": "2026-05-29T12:00:00.000Z",
  "notification_id": "ntf_01h...",
  "data": {
    "id": "sub_01h...",
    "status": "active",
    "customer_id": "ctm_01h...",
    "items": [ /* ... */ ],
    "custom_data": { "app_user_id": "usr_98765" }
  }
}
```

The `event_type` tells you what to do; `data` is the full entity; `custom_data` (if you set it at checkout) links it back to your user.

### Why You MUST Verify Signatures

Your webhook URL is public. Anyone who discovers it could `POST` fake "payment completed" events to unlock features for free. Signature verification proves a request genuinely came from Paddle and was not tampered with.

### The Paddle-Signature Header

Each webhook includes a `Paddle-Signature` header in this format:

```text
Paddle-Signature: ts=1716984000;h1=eb1a3...c9f2
```

- `ts` — the Unix timestamp when Paddle sent the request.
- `h1` — an **HMAC-SHA256** signature of the payload.

### The Verification Algorithm

1. Read the **raw request body** exactly as received — do **not** parse or re-serialize it first.
2. Extract `ts` and `h1` from the `Paddle-Signature` header.
3. Build the **signed payload**: `ts + ":" + raw_body`.
4. Compute `HMAC-SHA256(signed_payload, endpoint_secret_key)` as a hex string. The key is the **raw secret string** (prefixed `pdl_ntfset_`) used as-is — do not base64/hex-decode it.
5. Compare your computed signature to `h1` using a **timing-safe** comparison.
6. Optionally reject the request if `ts` is older than a tolerance (e.g. 5 seconds) to block replay attacks.

### Node.js / Express Example

The most important detail: capture the **raw body**. Use `express.raw()` (or equivalent) for the webhook route so the bytes are not mutated.

```js
const express = require("express");
const crypto = require("crypto");
const app = express();

const SECRET = process.env.PADDLE_WEBHOOK_SECRET; // pdl_ntfset_...

app.post(
  "/webhooks/paddle",
  express.raw({ type: "application/json" }), // raw body, not JSON-parsed
  (req, res) => {
    const sigHeader = req.header("Paddle-Signature") || "";
    const parts = Object.fromEntries(
      sigHeader.split(";").map((kv) => kv.split("="))
    );
    const { ts, h1 } = parts;
    if (!ts || !h1) return res.status(400).send("Missing signature");

    const rawBody = req.body.toString("utf8");
    const signedPayload = `${ts}:${rawBody}`;

    const expected = crypto
      .createHmac("sha256", SECRET)
      .update(signedPayload)
      .digest("hex");

    const valid = crypto.timingSafeEqual(
      Buffer.from(expected),
      Buffer.from(h1)
    );
    if (!valid) return res.status(401).send("Invalid signature");

    // Optional replay protection
    const ageSeconds = Math.abs(Date.now() / 1000 - Number(ts));
    if (ageSeconds > 5) return res.status(408).send("Stale webhook");

    const event = JSON.parse(rawBody);
    handleEvent(event); // your business logic
    res.status(200).send("ok"); // ack quickly
  }
);
```

> Note: Many official **Paddle SDKs** provide a one-call helper (e.g. `paddle.webhooks.unmarshal(rawBody, secret, signature)`) that performs this verification and parsing for you, including replay protection. Prefer the SDK helper when available.

### Python Example

```python
import hmac, hashlib

def verify(raw_body: bytes, signature_header: str, secret: str) -> bool:
    parts = dict(p.split("=", 1) for p in signature_header.split(";"))
    ts, h1 = parts["ts"], parts["h1"]
    signed = f"{ts}:{raw_body.decode('utf-8')}".encode("utf-8")
    expected = hmac.new(secret.encode(), signed, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, h1)
```

### Responding Correctly

- **Acknowledge fast.** Return a `2xx` quickly. Do heavy work asynchronously (queue it) so Paddle does not time out and retry.
- **Non-2xx triggers retries.** If your endpoint errors or times out, Paddle **retries with backoff**, so your handler must tolerate redelivery.

### Idempotency: Handle Duplicates

Because of retries, **the same event can arrive more than once.** Deduplicate on `event_id` (or `notification_id`):

```js
async function handleEvent(event) {
  if (await alreadyProcessed(event.event_id)) return; // skip duplicate
  await markProcessing(event.event_id);
  switch (event.event_type) {
    case "transaction.completed":
      await grantAccess(event.data);
      break;
    case "subscription.canceled":
      await revokeAccess(event.data);
      break;
  }
  await markProcessed(event.event_id);
}
```

### Testing Webhooks Locally

- Use the **Notifications simulator** in the Paddle dashboard to send sample events to your endpoint.
- Tunnel localhost with a tool like **ngrok** so Paddle can reach your dev machine.
- Inspect delivery logs and **replay** failed notifications from the dashboard.

### Common Pitfalls

- **Parsing the body before verifying** — JSON re-serialization changes the bytes and breaks the HMAC. Always use the raw body.
- **Wrong secret** — each destination has its own `pdl_ntfset_` secret; use the one for that endpoint.
- **Lowercased headers** — read `Paddle-Signature` case-insensitively.
- **Slow handlers** — offload work and ack quickly to avoid retry storms.

### Key Takeaways

- Webhooks are the **authoritative trigger for fulfillment** — never rely on the client checkout event.
- The payload envelope carries `event_type`, `data`, and your `custom_data` for reconciliation.
- **Verify every webhook**: build `ts + ":" + raw_body`, compute **HMAC-SHA256** with the `pdl_ntfset_` secret used as-is, and compare timing-safely.
- Use the **raw request body** — never parse before verifying.
- **Ack with 2xx fast**, process async, and **deduplicate on `event_id`** because Paddle retries.
- Prefer the **official SDK's verification helper** when available; test with the dashboard simulator + ngrok.
