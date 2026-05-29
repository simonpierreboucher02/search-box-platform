# Paddle
## 6. Subscriptions: Lifecycle Management

A **subscription** (`sub_`) represents a recurring billing relationship with a customer. It records which prices the customer subscribed to, how often they renew, and any scheduled changes. Mastering the subscription lifecycle — trials, upgrades, pauses, cancellations, and proration — is the core of any SaaS billing integration.

### How Subscriptions Are Created

A crucial point: **you cannot create a subscription directly via the API.** Subscriptions are created automatically by Paddle when a customer buys a **recurring price** through:

- A **checkout** (Paddle.js overlay/inline), or
- A **transaction** with a recurring item billed via the API.

When that first transaction completes, Paddle creates the `sub_` and emits a `subscription.created` webhook. From then on you manage it via the subscriptions API.

### Subscription Statuses

| Status      | Meaning                                                        |
|-------------|---------------------------------------------------------------|
| `active`    | Live and billing on schedule.                                 |
| `trialing`  | In a free trial; will start billing when the trial ends.      |
| `past_due`  | A renewal payment failed; Paddle is retrying (dunning).       |
| `paused`    | Temporarily suspended; not billing.                           |
| `canceled`  | Ended; will not bill again.                                   |

### The Subscription API Operations

| Operation              | Method & Endpoint                          |
|------------------------|--------------------------------------------|
| List subscriptions     | `GET /subscriptions`                       |
| Get a subscription     | `GET /subscriptions/{id}`                  |
| Update a subscription  | `PATCH /subscriptions/{id}`                |
| Preview an update      | `POST /subscriptions/{id}/preview`         |
| Pause                  | `POST /subscriptions/{id}/pause`           |
| Resume                 | `POST /subscriptions/{id}/resume`          |
| Cancel                 | `POST /subscriptions/{id}/cancel`          |
| One-time charge        | `POST /subscriptions/{id}/charge`          |
| Activate (end trial)   | `POST /subscriptions/{id}/activate`        |
| Get transaction to update payment | `GET /subscriptions/{id}/update-payment-method-transaction` |

### Reading a Subscription

```bash
curl "https://sandbox-api.paddle.com/subscriptions/sub_01h...?include=next_transaction" \
  -H "Authorization: Bearer $PADDLE_API_KEY"
```

Key fields in the response include `status`, `current_billing_period`, `next_billed_at`, `items` (the prices), `scheduled_change`, and `management_urls` (hosted links the customer can use to update payment or cancel).

### Upgrades and Downgrades (Changing Items)

To change a plan, `PATCH` the subscription with the new `items` and a **proration billing mode**. Proration controls whether and when the customer is charged or credited the difference.

```bash
curl -X PATCH https://sandbox-api.paddle.com/subscriptions/sub_01h... \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      { "price_id": "pri_premium_yearly", "quantity": 1 }
    ],
    "proration_billing_mode": "prorated_immediately"
  }'
```

Proration billing modes:

| Mode                          | Behavior                                              |
|-------------------------------|------------------------------------------------------|
| `prorated_immediately`        | Charge/credit the difference now.                    |
| `prorated_next_billing_period`| Apply the change now, bill the difference next cycle. |
| `full_immediately`            | Charge the full new amount now, no proration.        |
| `full_next_billing_period`    | Apply at next renewal at the full amount.            |
| `do_not_bill`                 | Change items with no charge (use carefully).         |

### Preview Before You Charge

Always **preview** a plan change so you can show the customer the exact proration before confirming:

```bash
curl -X POST https://sandbox-api.paddle.com/subscriptions/sub_01h.../preview \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [ { "price_id": "pri_premium_yearly", "quantity": 1 } ],
    "proration_billing_mode": "prorated_immediately"
  }'
```

The preview returns the prorated charge, credit, and resulting next billing amount without committing anything.

### Pausing and Resuming

Pause lets a customer keep their data without billing. You can pause immediately or at the end of the billing period.

```bash
# Pause at the end of the current billing period
curl -X POST https://sandbox-api.paddle.com/subscriptions/sub_01h.../pause \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "effective_from": "next_billing_period" }'

# Resume immediately
curl -X POST https://sandbox-api.paddle.com/subscriptions/sub_01h.../resume \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "effective_from": "immediately" }'
```

### Cancellation

Cancel immediately or, more commonly, at the end of the paid period so the customer keeps access they already paid for.

```bash
curl -X POST https://sandbox-api.paddle.com/subscriptions/sub_01h.../cancel \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "effective_from": "next_billing_period" }'
```

A cancellation scheduled for the future appears in the subscription's `scheduled_change` field until it takes effect.

### One-Time Charges on a Subscription

Bill a subscriber for an add-on or usage overage without changing their recurring plan:

```bash
curl -X POST https://sandbox-api.paddle.com/subscriptions/sub_01h.../charge \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "effective_from": "immediately",
    "items": [
      { "price_id": "pri_overage", "quantity": 5 }
    ]
  }'
```

### Failed Payments and Dunning

When a renewal fails, Paddle moves the subscription to `past_due` and runs an automatic **dunning** sequence — retrying the payment and emailing the customer to update their card. You receive `transaction.payment_failed` and `subscription.past_due` webhooks. If recovery fails, Paddle cancels per your account's dunning settings. As the MoR, Paddle manages retries and customer recovery emails for you.

### Letting Customers Self-Serve

Each subscription exposes `management_urls` — hosted Paddle pages where customers can **update their payment method** or **cancel** without you building UI. Surfacing these links is the quickest way to add self-service account management.

### Key Takeaways

- Subscriptions (`sub_`) are **created automatically** from a recurring checkout/transaction — never directly via the API.
- Statuses: `active`, `trialing`, `past_due`, `paused`, `canceled`.
- Change plans with `PATCH .../subscriptions/{id}` plus a **`proration_billing_mode`**; always **preview** first.
- Use `/pause`, `/resume`, `/cancel`, and `/charge` for lifecycle actions, with `effective_from` controlling timing.
- Failed renewals trigger Paddle's **automatic dunning**; watch `past_due` and `payment_failed` webhooks.
- Surface `management_urls` so customers can self-serve payment updates and cancellations.
