# Lemon Squeezy
## 8. Webhooks & Signature Verification

Webhooks are how Lemon Squeezy tells your backend that something happened — an order completed, a subscription renewed, a payment failed. Because the browser redirect after checkout is not trustworthy for fulfillment, **webhooks are the authoritative signal** for granting and revoking access. This chapter covers registering webhooks, the event catalog, payload shape, **signature verification with HMAC-SHA256**, and idempotency.

### Why Webhooks Are the Source of Truth

A user can close the tab before redirect, lose connection, or tamper with URLs. Webhooks come directly from Lemon Squeezy server-to-server, are signed, and cover events that have no browser moment at all (renewals, refunds, dunning). Build fulfillment around webhooks; treat the redirect/overlay event purely as UX.

### Registering a Webhook

Create webhooks in the dashboard (**Settings » Webhooks**) or via the API. You provide a public HTTPS `url`, a **signing secret**, and the list of `events` to subscribe to:

```bash
curl -X POST "https://api.lemonsqueezy.com/v1/webhooks" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY" \
  -d '{
    "data": {
      "type": "webhooks",
      "attributes": {
        "url": "https://app.example.com/api/lemonsqueezy/webhook",
        "events": [
          "order_created",
          "order_refunded",
          "subscription_created",
          "subscription_updated",
          "subscription_cancelled",
          "subscription_resumed",
          "subscription_expired",
          "subscription_paused",
          "subscription_unpaused",
          "subscription_payment_success",
          "subscription_payment_failed",
          "subscription_payment_recovered",
          "license_key_created",
          "license_key_updated"
        ],
        "secret": "your-long-random-signing-secret"
      },
      "relationships": {
        "store": { "data": { "type": "stores", "id": "1" } }
      }
    }
  }'
```

> The **`secret`** is what makes signature verification possible. Generate a long random string, store it server-side, and never expose it.

### Event Catalog

| Event | Fires when |
|-------|-----------|
| `order_created` | A purchase completes (one-time or subscription's first charge) |
| `order_refunded` | An order is refunded |
| `subscription_created` | A subscription starts |
| `subscription_updated` | Plan change, status change, renewal scheduling, etc. |
| `subscription_cancelled` | Customer cancels (still active until `ends_at`) |
| `subscription_resumed` | A cancelled subscription is un-cancelled |
| `subscription_expired` | Reached end of term — revoke access |
| `subscription_paused` / `subscription_unpaused` | Pause toggled |
| `subscription_payment_success` | A renewal/initial charge succeeded |
| `subscription_payment_failed` | A charge failed (entering dunning) |
| `subscription_payment_recovered` | Dunning succeeded after failure |
| `subscription_plan_changed` | Variant/plan changed |
| `license_key_created` | A license key was issued |
| `license_key_updated` | A license key changed (e.g., disabled, status) |

### Webhook Request Headers

Each delivery includes:

| Header | Meaning |
|--------|---------|
| `X-Event-Name` | The event, e.g. `order_created` |
| `X-Signature` | HMAC-SHA256 hex digest of the raw body |
| `Content-Type` | `application/json` |

### Payload Shape

The body is JSON:API-flavored, with a top-level `meta` carrying the event name and **your custom data** from checkout:

```json
{
  "meta": {
    "event_name": "subscription_created",
    "custom_data": { "user_id": "42", "plan": "pro" }
  },
  "data": {
    "type": "subscriptions",
    "id": "4001",
    "attributes": {
      "store_id": 1,
      "customer_id": 333,
      "order_id": 777,
      "variant_id": 100,
      "status": "active",
      "user_email": "jane@example.com",
      "renews_at": "2027-05-20T14:05:00.000000Z",
      "ends_at": null
    }
  }
}
```

The `data` object is the same shape as the corresponding REST resource (an order, subscription, customer, or license key). **`meta.custom_data`** echoes the `checkout_data.custom` you set in chapter 4 — your bridge back to the right user.

### Verifying the Signature (HMAC-SHA256)

The `X-Signature` header is a hex HMAC-SHA256 of the **raw request body** using your webhook `secret`. You must compute the same HMAC and compare in **constant time**.

> Critical: verify against the **raw bytes** of the body, not a re-serialized JSON object. Re-serializing changes whitespace/key order and breaks the hash. Configure your framework to expose the raw body.

#### Node.js (Express, raw body)

```js
import crypto from "node:crypto";
import express from "express";

const app = express();
const SECRET = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;

// Capture the raw body for this route
app.post(
  "/api/lemonsqueezy/webhook",
  express.raw({ type: "application/json" }),
  (req, res) => {
    const signature = req.get("X-Signature") || "";
    const digest = crypto
      .createHmac("sha256", SECRET)
      .update(req.body)            // Buffer of raw bytes
      .digest("hex");

    const a = Buffer.from(digest, "hex");
    const b = Buffer.from(signature, "hex");
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(401).send("Invalid signature");
    }

    const event = req.get("X-Event-Name");
    const payload = JSON.parse(req.body.toString("utf8"));
    handleEvent(event, payload);   // do real work async; respond fast

    res.status(200).send("ok");
  }
);
```

#### Next.js (App Router, route handler)

```ts
import crypto from "node:crypto";

export async function POST(req: Request) {
  const raw = await req.text();                 // raw body string
  const signature = req.headers.get("x-signature") ?? "";
  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET!;

  const digest = crypto.createHmac("sha256", secret).update(raw).digest("hex");
  const valid =
    digest.length === signature.length &&
    crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signature));

  if (!valid) return new Response("Invalid signature", { status: 401 });

  const event = req.headers.get("x-event-name");
  const payload = JSON.parse(raw);
  await handleEvent(event, payload);
  return new Response("ok", { status: 200 });
}
```

#### PHP

```php
$secret    = getenv('LEMONSQUEEZY_WEBHOOK_SECRET');
$payload   = file_get_contents('php://input');          // raw body
$signature = $_SERVER['HTTP_X_SIGNATURE'] ?? '';

$expected = hash_hmac('sha256', $payload, $secret);

if (!hash_equals($expected, $signature)) {
    http_response_code(401);
    exit('Invalid signature');
}

$event = $_SERVER['HTTP_X_EVENT_NAME'] ?? '';
$data  = json_decode($payload, true);
// handle $event / $data ...
http_response_code(200);
echo 'ok';
```

#### Python (Flask)

```python
import hashlib, hmac
from flask import Flask, request, abort

app = Flask(__name__)
SECRET = os.environ["LEMONSQUEEZY_WEBHOOK_SECRET"].encode()

@app.post("/api/lemonsqueezy/webhook")
def webhook():
    raw = request.get_data()                       # raw bytes
    signature = request.headers.get("X-Signature", "")
    digest = hmac.new(SECRET, raw, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(digest, signature):
        abort(401)
    event = request.headers.get("X-Event-Name")
    handle_event(event, request.get_json())
    return "ok", 200
```

### Idempotency & Reliability

Lemon Squeezy retries failed deliveries, so the **same event can arrive more than once**. Make handlers idempotent:

- Key processing on a stable identifier (e.g., `data.id` + `event_name`, or order `identifier`). Record processed IDs and skip duplicates.
- Respond **2xx quickly** (ideally < a few seconds). Offload heavy work (emails, provisioning) to a queue/background job; a slow handler causes timeouts and retries.
- Treat a missing or mismatched signature as a hard `401` and do no work.
- Log every event with its `X-Event-Name` and `data.id` for auditing and replay.

### Mapping Events to Access

```js
function handleEvent(event, payload) {
  const userId = payload.meta.custom_data?.user_id;
  const attrs = payload.data.attributes;
  switch (event) {
    case "order_created":
    case "subscription_created":
    case "subscription_resumed":
    case "subscription_payment_recovered":
      grantAccess(userId, attrs); break;
    case "subscription_expired":
    case "order_refunded":
      revokeAccess(userId, attrs); break;
    case "subscription_payment_failed":
      flagPastDue(userId); break;       // start your grace window
    case "subscription_updated":
      syncStatus(userId, attrs.status); break;
  }
}
```

### Testing Webhooks

Use a tunneling tool (ngrok, Cloudflare Tunnel) to expose a local endpoint, register a **test-mode** webhook to that URL, and trigger events with a test-mode purchase. The dashboard's webhook log shows each delivery, its response code, and lets you redeliver — invaluable for debugging signature mismatches.

### Key Takeaways

- **Webhooks are the source of truth** for fulfillment; the browser redirect/overlay event is UX only.
- Register an HTTPS endpoint with a **signing secret** and subscribe to the order/subscription/license events you need.
- Each delivery carries **`X-Event-Name`** and **`X-Signature`**; the body's **`meta.custom_data`** links the event to your user.
- **Verify `X-Signature` as an HMAC-SHA256 of the raw body** using your secret, compared in **constant time** — reject mismatches with 401.
- Handlers must be **idempotent** (events can repeat) and **fast** (offload work, return 2xx quickly).
- Test against **test-mode** webhooks via a tunnel and use the dashboard's delivery log + redeliver to debug.
