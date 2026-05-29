# Square
## 3. The Payments API and Idempotency

The **Payments API** is the heart of Square's platform: it turns a payment token into actual money movement. This chapter covers creating, capturing, refunding, listing, and cancelling payments, and — critically — how **idempotency** protects you from duplicate charges.

### What CreatePayment Needs

At minimum, **CreatePayment** requires three things:

| Field | Description |
|-------|-------------|
| `source_id` | A **payment token** (from the Web Payments SDK) or a stored **card-on-file ID** |
| `idempotency_key` | A unique string that makes the request safe to retry |
| `amount_money` | A Money object: integer minor units + currency |

A `location_id` is strongly recommended so the payment is attributed correctly.

### Creating a Payment

```bash
curl https://connect.squareup.com/v2/payments \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "idempotency_key": "7b0f3ec5-086a-4871-8f13-3c81b3875218",
    "source_id": "cnon:CARD_NONCE_FROM_WEB_SDK",
    "amount_money": { "amount": 1250, "currency": "USD" },
    "location_id": "LOCATION_ID",
    "reference_id": "order-1001",
    "note": "Online order #1001"
  }'
```

In Node:

```js
import { randomUUID } from "node:crypto";

const { payment } = await client.payments.create({
  idempotencyKey: randomUUID(),
  sourceId: "cnon:CARD_NONCE_FROM_WEB_SDK",
  amountMoney: { amount: 1250n, currency: "USD" },
  locationId: process.env.SQUARE_LOCATION_ID,
});

console.log(payment.status); // "COMPLETED"
```

### Why Idempotency Matters

Networks fail. A client sends CreatePayment, the charge succeeds, but the response is lost. Without protection, a retry would charge the customer **twice**. An **idempotency key** prevents this:

- If Square sees the **same key** with the **same request body**, it returns the **original result** instead of charging again.
- If Square sees the **same key** with a **different body** (for example, a different amount), it returns an **error** — a strong signal that something is wrong in your code.

#### Idempotency Rules

1. Generate the key **before** the first attempt (e.g. `randomUUID()`), and reuse the *same* key for every retry of that logical operation.
2. Keys must be **unique per distinct operation** — never reuse a key for a different charge.
3. Treat the key as part of your operation's durable state (store it with the order) so a process crash + restart can resume safely.

```js
// Persist the key with the pending order, then retry with it on failure.
const idempotencyKey = order.paymentIdempotencyKey ?? randomUUID();
order.paymentIdempotencyKey = idempotencyKey;
await order.save();
```

### Delayed Capture (Auth + Capture)

By default a payment is captured immediately. To **authorize** funds now and **capture** later (e.g. after fulfillment), set `autocomplete: false`:

```bash
curl https://connect.squareup.com/v2/payments \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "idempotency_key": "auth-001",
    "source_id": "cnon:...",
    "amount_money": { "amount": 5000, "currency": "USD" },
    "location_id": "LOCATION_ID",
    "autocomplete": false
  }'
```

The payment status becomes `APPROVED`. Later, capture it:

```bash
curl https://connect.squareup.com/v2/payments/PAYMENT_ID/complete \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{}'
```

Authorizations expire (typically within a few days) if not captured.

### Payment Status Lifecycle

| Status | Meaning |
|--------|---------|
| `APPROVED` | Funds authorized, not yet captured (delayed capture) |
| `COMPLETED` | Captured; money is moving |
| `CANCELED` | Authorization voided before capture |
| `FAILED` | Declined or errored |

### Cancelling by Idempotency Key

If a CreatePayment response is lost and you do not know the payment's status, you can **void it by idempotency key** — the safest way to undo an unknown-state authorization:

```bash
curl https://connect.squareup.com/v2/payments/cancel \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{ "idempotency_key": "7b0f3ec5-086a-4871-8f13-3c81b3875218" }'
```

### Refunds

Refunds use the **Refunds API** and also require an idempotency key. You may refund partially or fully:

```bash
curl https://connect.squareup.com/v2/refunds \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "idempotency_key": "refund-7c2",
    "payment_id": "PAYMENT_ID",
    "amount_money": { "amount": 500, "currency": "USD" },
    "reason": "Customer goodwill"
  }'
```

### Listing and Retrieving Payments

```bash
# Retrieve one payment
curl https://connect.squareup.com/v2/payments/PAYMENT_ID \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'

# List payments in a date range, paginated by cursor
curl 'https://connect.squareup.com/v2/payments?begin_time=2026-05-01T00:00:00Z&sort_order=DESC' \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

List endpoints return a `cursor`; pass it back as `?cursor=...` to fetch the next page until it is absent.

### Handling Declines

A declined card returns a `PAYMENT_METHOD_ERROR` category with a specific code such as `CARD_DECLINED`, `INSUFFICIENT_FUNDS`, or `CVV_FAILURE`. Surface a friendly message and let the buyer retry with a fresh token — payment tokens are single-use, so the front end must re-tokenize.

### Key Takeaways

- **CreatePayment** needs a `source_id` (token or stored card), an `idempotency_key`, and `amount_money`.
- The **idempotency key** is your safety net against duplicate charges; generate it once, persist it, and reuse it on every retry.
- Use `autocomplete: false` for **auth + capture**; complete with the `/complete` endpoint before the authorization expires.
- When a response is lost and status is unknown, **cancel by idempotency key**.
- Refunds also require an idempotency key and may be partial; payment tokens are **single-use**, so re-tokenize on retry.
