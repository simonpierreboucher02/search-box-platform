# Wise API
## 8. Webhooks & Transfer Status Tracking

Polling for transfer status is wasteful and slow. **Webhooks** let Wise push you a
notification the instant a business event occurs — most importantly when a transfer
changes state. This file covers subscribing, the event catalog, payload shape,
**signature verification**, and how to reconcile out-of-order events.

### What a Webhook Is

A **webhook** is a user-defined callback: when a business event happens (a transfer's
status changes, a balance is credited, etc.), Wise sends an HTTP `POST` to a URL you
register. A **subscription** binds an event type to your callback URL.

### Subscription Scopes

You can subscribe at two levels:

| Scope             | Endpoint base                                    | Use                                |
|-------------------|--------------------------------------------------|------------------------------------|
| **Profile-level** | `POST /v3/profiles/{profileId}/subscriptions`    | Events for one profile             |
| **Application-level** | `POST /v3/applications/{clientId}/subscriptions` | Events across all your users (OAuth)|

### Creating a Subscription

```bash
curl -X POST \
  'https://api.sandbox.transferwise.tech/v3/profiles/87654321/subscriptions' \
  -H 'Authorization: Bearer <TOKEN>' \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Transfer status tracker",
    "trigger_on": "transfers#state-change",
    "delivery": {
      "version": "2.0.0",
      "url": "https://api.example.com/wise/webhooks"
    }
  }'
```

```json
{
  "id": "01H8...-subscription-id",
  "name": "Transfer status tracker",
  "trigger_on": "transfers#state-change",
  "delivery": { "version": "2.0.0", "url": "https://api.example.com/wise/webhooks" },
  "scope": { "domain": "profile", "id": 87654321 },
  "created_at": "2026-05-29T11:00:00Z"
}
```

### Key Event Types

| Event type                       | Fires when…                                  |
|----------------------------------|----------------------------------------------|
| `transfers#state-change`         | A transfer's status changes (any transition) |
| `transfers#active-cases`         | A case (e.g. issue/refund) opens/closes      |
| `balances#credit`                | A balance receives funds                     |
| `balances#update`                | A balance amount changes                     |
| `profiles#verification-state-change` | Profile verification status changes      |

For transfer tracking, subscribe to **`transfers#state-change`**.

### Webhook Payload (transfers#state-change)

Wise delivers a JSON body like:

```json
{
  "data": {
    "resource": {
      "id": 50000777,
      "profile_id": 87654321,
      "account_id": 4001234,
      "type": "transfer"
    },
    "current_state": "outgoing_payment_sent",
    "previous_state": "processing",
    "occurred_at": "2026-05-29T16:00:00Z"
  },
  "subscription_id": "01H8...-subscription-id",
  "event_type": "transfers#state-change",
  "schema_version": "2.0.0",
  "sent_at": "2026-05-29T16:00:01Z"
}
```

### Transfer Status Lifecycle

A transfer typically advances through:

```
incoming_payment_waiting  →  processing  →  funds_converted
   →  outgoing_payment_sent  →  (charged_back | cancelled | bounced_back)
```

| Status                     | Meaning                                       |
|----------------------------|-----------------------------------------------|
| `incoming_payment_waiting` | Created, not yet funded                        |
| `processing`               | Funded, being processed                       |
| `funds_converted`          | Currency conversion complete                  |
| `outgoing_payment_sent`    | Money sent to the recipient — success         |
| `cancelled`                | Transfer cancelled                            |
| `bounced_back`             | Payout rejected; funds returned               |

### Verifying the Signature (Critical)

Every outgoing webhook is **signed** so you can prove it came from Wise and was not
forged. Wise signs the **raw request body** with an **RSA private key** using a
**SHA-256** digest; the **Base64-encoded** signature is sent in the
**`X-Signature-SHA256`** header. Verify it against Wise's public key:

```python
import base64
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding

def verify_wise_webhook(raw_body: bytes, signature_header: str, wise_public_key_pem: bytes) -> bool:
    public_key = serialization.load_pem_public_key(wise_public_key_pem)
    signature = base64.b64decode(signature_header)
    try:
        public_key.verify(
            signature,
            raw_body,                       # verify the RAW, unparsed body
            padding.PKCS1v15(),
            hashes.SHA256(),
        )
        return True
    except Exception:
        return False
```

Use Sandbox and Production **public keys** appropriately — they differ. Always verify
against the **raw** bytes before JSON parsing; reformatting the body breaks the signature.

### Handling Delivery Reliably

- **Order is not guaranteed.** Use `data.occurred_at` to order events, not arrival time.
- **Respond fast with `2xx`.** Acknowledge immediately, then process asynchronously.
  Non-`2xx`/timeouts cause Wise to **retry**, so make handlers **idempotent**.
- **Deduplicate** on `(resource.id, current_state, occurred_at)`.
- **Test endpoints** using the subscription test facility before going live.
- Optionally secure delivery further with **mTLS for webhooks** (file 09).

### Key Takeaways

- Subscribe to events at **profile** (`/v3/profiles/{id}/subscriptions`) or
  **application** scope; use `transfers#state-change` for transfer tracking.
- Payloads carry `current_state`, `previous_state`, and `occurred_at`; track the
  lifecycle from `incoming_payment_waiting` to `outgoing_payment_sent`.
- **Always verify** the `X-Signature-SHA256` header — RSA + SHA-256, Base64 — against the
  environment's public key, using the **raw** body.
- Events can arrive **out of order and more than once**: order by `occurred_at`, dedupe,
  and make handlers **idempotent**.
- Acknowledge with a fast `2xx` and process asynchronously; failed deliveries are retried.
