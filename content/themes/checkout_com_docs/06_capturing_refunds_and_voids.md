# Checkout.com
## 6. Capturing, Refunds & Voids

Once a card payment is **authorized**, money is only reserved — not yet moved. This file
covers the post-authorization money lifecycle: **capture** (claim the funds), **void**
(cancel before capture), and **refund** (return captured funds). It also covers stored
credentials for repeat charges.

### The Money Lifecycle Recap

```
Authorized --capture--> Captured --refund--> Refunded
     |
     +--void--> Voided
```

- **Capture** can be **automatic** (`capture: true`, the default) or **manual**
  (`capture: false`).
- **Void** is only possible **before** capture.
- **Refund** is only possible **after** capture.

### Manual vs Automatic Capture

By default, `POST /payments` sets `capture: true`, so the payment is authorized and
captured in one step (`status: Captured`). For workflows like "charge on shipment",
authorize first and capture later:

```bash
curl https://api.sandbox.checkout.com/payments \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "source": { "type": "token", "token": "tok_xxxxxxxxxxxx" },
    "amount": 8000,
    "currency": "USD",
    "reference": "ORD-CAP-1",
    "capture": false
  }'
```

This returns `status: Authorized`. Authorizations expire (commonly within ~7 days,
scheme-dependent), so capture before expiry or the hold is released.

### Capturing a Payment

| Operation | Method | Path |
|-----------|--------|------|
| Capture | `POST` | `/payments/{id}/captures` |

**Full capture** (omit `amount` to capture the full authorized value):

```bash
curl https://api.sandbox.checkout.com/payments/pay_mbabizu24mvu3mela5njyhpit4/captures \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{ "reference": "ORD-CAP-1-capture" }'
```

**Partial capture** (capture less than authorized — e.g. only the items shipped):

```bash
curl https://api.sandbox.checkout.com/payments/pay_mbabizu24mvu3mela5njyhpit4/captures \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{ "amount": 5000, "reference": "ORD-CAP-1-partial" }'
```

Capture is **asynchronous**. The response is `202 Accepted`:

```json
{
  "action_id": "act_y3oqhf46pyzuxjbcn2giaqnb44",
  "reference": "ORD-CAP-1-capture",
  "_links": { "payment": { "href": ".../payments/pay_mbabizu24mvu3mela5njyhpit4" } }
}
```

The final result arrives via the `payment_captured` webhook. **Multiple partial
captures** against a single authorization are supported where the acquirer allows it.

### Voiding a Payment

| Operation | Method | Path |
|-----------|--------|------|
| Void | `POST` | `/payments/{id}/voids` |

Void cancels an authorization that has **not** been captured, releasing the hold on the
cardholder's account:

```bash
curl https://api.sandbox.checkout.com/payments/pay_mbabizu24mvu3mela5njyhpit4/voids \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{ "reference": "ORD-CAP-1-void" }'
```

Void is also asynchronous (`202 Accepted`); the `payment_voided` webhook confirms it.
You **cannot** void a captured payment — use a refund instead.

### Refunding a Payment

| Operation | Method | Path |
|-----------|--------|------|
| Refund | `POST` | `/payments/{id}/refunds` |

**Full refund:**

```bash
curl https://api.sandbox.checkout.com/payments/pay_mbabizu24mvu3mela5njyhpit4/refunds \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{ "reference": "ORD-CAP-1-refund" }'
```

**Partial refund** (return part of the captured amount):

```bash
curl https://api.sandbox.checkout.com/payments/pay_mbabizu24mvu3mela5njyhpit4/refunds \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{ "amount": 2000, "reference": "ORD-CAP-1-partial-refund" }'
```

Refunds are asynchronous; the `payment_refunded` webhook confirms completion. You may
issue **multiple partial refunds** up to the total captured amount.

### Choosing the Right Action

| Situation | Action | Endpoint |
|-----------|--------|----------|
| Payment authorized, order shipped | Capture | `/captures` |
| Payment authorized, order cancelled | Void | `/voids` |
| Payment captured, customer returns goods | Refund | `/refunds` |
| Captured, partial return | Partial refund | `/refunds` + `amount` |

> **Void vs refund:** void releases the hold (no funds ever moved, no cardholder
> statement entry); refund moves money back after settlement. Prefer **void** when the
> payment has not been captured — it is faster and cleaner for the cardholder.

### Stored Credentials for Repeat Charges

To charge a saved card later (subscriptions, one-click checkout), pay with a stored
**payment instrument** (`src_...`) and set `payment_type`:

```bash
curl https://api.sandbox.checkout.com/payments \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "source": { "type": "id", "id": "src_nwd3m4in3hkuddfpjsaevunhdy" },
    "amount": 1999,
    "currency": "USD",
    "payment_type": "Recurring",
    "merchant_initiated": true,
    "previous_payment_id": "pay_mbabizu24mvu3mela5njyhpit4"
  }'
```

| `payment_type` | Use case |
|----------------|----------|
| `Regular` | Standard one-off, cardholder present |
| `Recurring` | Fixed subscription billing |
| `Unscheduled` | Variable merchant-initiated (e.g. top-up) |

> **Merchant-initiated transactions (MIT)** should set `merchant_initiated: true` and
> reference the original `previous_payment_id` so schemes recognize the stored
> credential relationship.

### Key Takeaways

- The post-auth lifecycle is **capture**, **void**, **refund** — each its own endpoint
  under `/payments/{id}`.
- Default capture is **automatic**; set `capture: false` to authorize now and
  **capture later**, supporting full and partial captures.
- **Void** before capture (releases the hold); **refund** after capture (returns funds).
  You cannot void a captured payment.
- All three actions are **asynchronous** (`202`), confirmed by `payment_captured`,
  `payment_voided`, and `payment_refunded` webhooks.
- Charge saved cards via `source.type: "id"` with the correct `payment_type` and
  `merchant_initiated` flag for MITs.
