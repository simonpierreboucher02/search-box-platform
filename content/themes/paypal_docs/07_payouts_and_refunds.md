# PayPal
## 7. Payouts and Refunds

This chapter covers **moving money out**: refunding a captured payment back to a
buyer with the **Payments API**, and sending money to many recipients at once
with the **Payouts API**. Both are sensitive, money-moving operations where
**idempotency** matters most.

### Refunds

You refund a **capture**, not an order. The capture `id` comes from the
`payments.captures[]` array in the capture response (chapter 3).

**Endpoint:** `POST /v2/payments/captures/{capture_id}/refund`

#### Full Refund

For a full refund, send an **empty body**.

```bash
curl -X POST https://api-m.sandbox.paypal.com/v2/payments/captures/3C679366HH908993F/refund \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "PayPal-Request-Id: $(uuidgen)" \
  -d '{}'
```

#### Partial Refund

For a partial refund, include an `amount` (and optionally `note_to_payer`).

```bash
curl -X POST https://api-m.sandbox.paypal.com/v2/payments/captures/3C679366HH908993F/refund \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "PayPal-Request-Id: $(uuidgen)" \
  -d '{
    "amount": { "value": "25.00", "currency_code": "USD" },
    "note_to_payer": "Partial refund for returned item",
    "invoice_id": "INV-2026-0042"
  }'
```

#### Refund Response

```json
{
  "id": "1Y107995YT783435V",
  "status": "COMPLETED",
  "amount": { "currency_code": "USD", "value": "25.00" },
  "seller_payable_breakdown": {
    "gross_amount": { "currency_code": "USD", "value": "25.00" },
    "paypal_fee":   { "currency_code": "USD", "value": "0.94" },
    "net_amount":   { "currency_code": "USD", "value": "24.06" }
  }
}
```

> A successful refund returns **HTTP 201** (or **200** for an idempotent repeat).
> Note that the original `paypal_fee` on the capture is partially returned in
> proportion to the refunded amount in many regions.

#### Inspect a Refund

```bash
curl -X GET https://api-m.sandbox.paypal.com/v2/payments/refunds/1Y107995YT783435V \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### Payouts (Mass Disbursement)

The **Payouts API** sends money to up to thousands of recipients in a single
batch — useful for marketplace seller payments, rewards, rebates, and gig
payouts. Recipients are identified by **email, phone, or PayPal payer ID**.

**Endpoint:** `POST /v1/payments/payouts`

```bash
curl -X POST https://api-m.sandbox.paypal.com/v1/payments/payouts \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -d '{
    "sender_batch_header": {
      "sender_batch_id": "batch-2026-05-29-001",
      "email_subject": "You have a payment from Acme",
      "email_message": "Thanks for selling on Acme!"
    },
    "items": [
      {
        "recipient_type": "EMAIL",
        "amount": { "value": "75.00", "currency": "USD" },
        "receiver": "seller1@example.com",
        "note": "May payout",
        "sender_item_id": "item-001"
      },
      {
        "recipient_type": "EMAIL",
        "amount": { "value": "120.50", "currency": "USD" },
        "receiver": "seller2@example.com",
        "note": "May payout",
        "sender_item_id": "item-002"
      }
    ]
  }'
```

Key fields:

| Field | Purpose |
|-------|---------|
| `sender_batch_id` | **Your** unique batch ID — prevents duplicate batches |
| `recipient_type` | `EMAIL`, `PHONE`, or `PAYPAL_ID` |
| `amount.currency` | Note: Payouts v1 uses `currency`, not `currency_code` |
| `sender_item_id` | Your unique ID per item, for reconciliation |

#### Payouts Response

```json
{
  "batch_header": {
    "payout_batch_id": "FYXMPQTX4JC9N",
    "batch_status": "PENDING",
    "sender_batch_header": { "sender_batch_id": "batch-2026-05-29-001" }
  }
}
```

#### Check Batch Status

```bash
curl -X GET https://api-m.sandbox.paypal.com/v1/payments/payouts/FYXMPQTX4JC9N \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

Batch status progresses: `PENDING → PROCESSING → SUCCESS` (or `DENIED`).
Each item also has its own `transaction_status` such as `SUCCESS`, `UNCLAIMED`,
`FAILED`, or `RETURNED`.

#### Single-Item Payouts

For one recipient you can call `GET`/`POST` on
`/v1/payments/payouts-item/{payouts_item_id}` to inspect or **cancel** an
**unclaimed** item.

### Idempotency for Money Movement

This is the most important safety practice in the platform.

- **Refunds**: send a stable `PayPal-Request-Id`. Retrying with the same ID
  returns the original refund instead of issuing a second one.
- **Payouts**: the `sender_batch_id` is your idempotency key. PayPal rejects a
  second batch with a duplicate `sender_batch_id`, preventing double payouts.
- PayPal stores `PayPal-Request-Id` values for up to **45 days**.

```
First attempt:  POST refund  +  PayPal-Request-Id: 9f3c...   ->  201 created
Timeout/retry:  POST refund  +  PayPal-Request-Id: 9f3c...   ->  200 same refund
```

### Confirm Outcomes via Webhooks

Refunds and payouts are best confirmed asynchronously:

| Event | Meaning |
|-------|---------|
| `PAYMENT.CAPTURE.REFUNDED` | A capture was refunded |
| `PAYMENT.PAYOUTS-ITEM.SUCCEEDED` | A payout item paid out |
| `PAYMENT.PAYOUTS-ITEM.FAILED` | A payout item failed |
| `PAYMENT.PAYOUTSBATCH.SUCCESS` | The whole batch completed |

### Key Takeaways

- Refund a **capture** at `POST /v2/payments/captures/{id}/refund`: empty body =
  full refund, `amount` object = partial refund.
- Payouts send money to many recipients via `POST /v1/payments/payouts`;
  recipients are identified by **email/phone/payer ID**.
- Payouts v1 uses `currency` (not `currency_code`) inside `amount`.
- Use **idempotency keys** religiously: `PayPal-Request-Id` for refunds,
  `sender_batch_id` for payout batches.
- Confirm final outcomes through **webhooks**, not synchronous status alone.
