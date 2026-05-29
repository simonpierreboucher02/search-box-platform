# Lemon Squeezy
## 6. Subscriptions & Billing

Subscriptions are recurring billing agreements created when a customer buys a **subscription variant**. This chapter covers the subscription object and its statuses, plan changes (upgrade/downgrade with proration), pausing and resuming, cancellation and resumption, free trials, and usage-based billing via subscription items.

### How Subscriptions Are Created

You don't create subscriptions directly. A customer completes a checkout for a variant where `is_subscription = true`; Lemon Squeezy creates the **order** (initial payment) **and** a **subscription**. You learn about it through the `subscription_created` webhook (chapter 8).

```
Checkout (subscription variant)
   ▼
Order created  +  Subscription created  ──► subscription_created webhook
   ▼  (each billing cycle)
Subscription invoice (renewal) ──► subscription_payment_success webhook
```

### The Subscription Object

```bash
curl "https://api.lemonsqueezy.com/v1/subscriptions/4001" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

```json
{
  "data": {
    "type": "subscriptions",
    "id": "4001",
    "attributes": {
      "store_id": 1,
      "customer_id": 333,
      "order_id": 777,
      "product_id": 10,
      "variant_id": 100,
      "product_name": "Pro Plan",
      "variant_name": "Yearly",
      "user_email": "jane@example.com",
      "status": "active",
      "status_formatted": "Active",
      "card_brand": "visa",
      "card_last_four": "4242",
      "cancelled": false,
      "trial_ends_at": null,
      "renews_at": "2027-05-20T14:05:00.000000Z",
      "ends_at": null,
      "pause": null,
      "first_subscription_item": {
        "id": 8801,
        "subscription_id": 4001,
        "price_id": 555,
        "quantity": 1,
        "is_usage_based": false
      },
      "urls": {
        "update_payment_method": "https://my-store.lemonsqueezy.com/subscription/...",
        "customer_portal": "https://my-store.lemonsqueezy.com/billing?..."
      },
      "created_at": "2026-05-20T14:05:00.000000Z"
    }
  }
}
```

### Subscription Statuses

| Status | Meaning |
|--------|---------|
| `on_trial` | In a free-trial period; not yet charged the full amount |
| `active` | Paid and current |
| `paused` | Billing paused (still "active" relationship, no charges) |
| `past_due` | A renewal payment failed; in dunning/retry |
| `unpaid` | Dunning exhausted; payments repeatedly failed |
| `cancelled` | Will not renew; access typically until `ends_at` |
| `expired` | Reached end of term after cancellation |

> Provisioning rule of thumb: grant access for `on_trial`, `active`, `paused`, and `cancelled` until `ends_at`. Revoke on `expired`, and decide your grace policy for `past_due`/`unpaid`.

### Changing Plans (Upgrade / Downgrade)

To move a customer to a different variant, PATCH the subscription with a new `variant_id`. Lemon Squeezy applies **proration** by default:

```bash
curl -X PATCH "https://api.lemonsqueezy.com/v1/subscriptions/4001" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY" \
  -d '{
    "data": {
      "type": "subscriptions",
      "id": "4001",
      "attributes": {
        "variant_id": 101,
        "invoice_immediately": false,
        "disable_prorations": false
      }
    }
  }'
```

- **`invoice_immediately: true`** charges the prorated difference now instead of on the next renewal.
- **`disable_prorations: true`** switches plans without any proration math.

### Pausing & Resuming

Pausing keeps the subscription but stops charging. Set the `pause` object:

```bash
curl -X PATCH "https://api.lemonsqueezy.com/v1/subscriptions/4001" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY" \
  -d '{
    "data": {
      "type": "subscriptions",
      "id": "4001",
      "attributes": {
        "pause": {
          "mode": "void",
          "resumes_at": "2026-09-01T00:00:00Z"
        }
      }
    }
  }'
```

- **`mode: "void"`** — You cannot provide the service during the pause; access should be withheld.
- **`mode: "free"`** — You continue offering the product free during the pause.
- **`resumes_at`** — Optional auto-resume date. Omit for an indefinite pause.

**Resume** by setting `pause` to `null`:

```bash
curl -X PATCH "https://api.lemonsqueezy.com/v1/subscriptions/4001" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -d '{ "data": { "type": "subscriptions", "id": "4001",
        "attributes": { "pause": null } } }'
```

### Cancelling & Un-cancelling

Cancel by sending a DELETE (or PATCH `cancelled: true`). Cancellation is **at period end** — the subscription stays usable until `ends_at`, then becomes `expired`:

```bash
curl -X DELETE "https://api.lemonsqueezy.com/v1/subscriptions/4001" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

A cancelled subscription can be **resumed before `ends_at`** by setting `cancelled` back to false:

```bash
curl -X PATCH "https://api.lemonsqueezy.com/v1/subscriptions/4001" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY" \
  -d '{ "data": { "type": "subscriptions", "id": "4001",
        "attributes": { "cancelled": false } } }'
```

### Free Trials

Trials are configured on the variant (chapter 3). During a trial the subscription status is `on_trial` and `trial_ends_at` is set. When the trial ends, the first real charge runs and status moves to `active` (or `past_due` if the card fails). You typically grant full access during `on_trial`.

### Failed Payments & Dunning

When a renewal fails, Lemon Squeezy moves the subscription to `past_due` and runs automatic retry/dunning, emailing the customer to update their card. Listen for `subscription_payment_failed` and `subscription_payment_success` to adjust access. If dunning is exhausted the subscription becomes `unpaid`.

### Subscription Invoices

Each successful charge produces a **subscription invoice**:

```bash
curl "https://api.lemonsqueezy.com/v1/subscription-invoices?filter[subscription_id]=4001" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

Invoices carry `billing_reason` (`initial`, `renewal`, `updated`), `status` (`paid`, `pending`, `void`, `refunded`), and full tax-inclusive totals. You can also generate a PDF for an invoice and issue subscription refunds against it.

### Usage-Based Billing

For metered pricing, the variant's price uses `usage_aggregation` and the subscription item has `is_usage_based: true`. You report usage by creating **usage records** against the subscription item:

```bash
curl -X POST "https://api.lemonsqueezy.com/v1/usage-records" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY" \
  -d '{
    "data": {
      "type": "usage-records",
      "attributes": {
        "quantity": 150,
        "action": "increment"
      },
      "relationships": {
        "subscription-item": {
          "data": { "type": "subscription-items", "id": "8801" }
        }
      }
    }
  }'
```

- **`action: "increment"`** adds to the period's usage; **`"set"`** overwrites it.
- At renewal, Lemon Squeezy aggregates usage (sum / max / last, per `usage_aggregation`) and bills accordingly.

For seat-based (non-usage) plans, change quantity by PATCHing the **subscription item**:

```bash
curl -X PATCH "https://api.lemonsqueezy.com/v1/subscription-items/8801" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY" \
  -d '{ "data": { "type": "subscription-items", "id": "8801",
        "attributes": { "quantity": 5, "invoice_immediately": true } } }'
```

### Key Takeaways

- Subscriptions are **created by checkout**, not by the API; you track them via webhooks and the `subscriptions` resource.
- Drive access from **status**: allow `on_trial`/`active`/`paused`/cancelled-until-`ends_at`; revoke on `expired`.
- **Change plans** by PATCHing `variant_id`, with `invoice_immediately` and `disable_prorations` controlling proration behavior.
- **Pause** with `pause.mode` (`void`/`free`) + optional `resumes_at`; **resume** by setting `pause: null`.
- **Cancellation is period-end** (`ends_at`) and can be undone with `cancelled: false` before it expires.
- **Usage-based billing** uses `usage-records` (`increment`/`set`); **seat changes** PATCH the subscription item's `quantity`.
- Each charge is a **subscription invoice**; failed renewals enter `past_due` dunning — listen to payment webhooks to react.
