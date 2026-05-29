# PayPal
## 6. Subscriptions and Billing Plans

PayPal **Subscriptions** automate recurring billing. The flow combines three
REST APIs: the **Catalog Products API** (`/v1/catalogs/products`), the **Billing
Plans API** (`/v1/billing/plans`), and the **Subscriptions API**
(`/v1/billing/subscriptions`). This chapter builds the full product → plan →
subscription chain.

> The older `/v1/payments/billing-plans` endpoints are **deprecated**. Use the
> `/v1/billing/plans` endpoints for all new work.

### The Subscription Model

```
Product (what is sold)
   └── Plan (how it is billed: cycles, price, frequency)
          └── Subscription (a specific buyer on a plan)
```

### Step 1: Create a Product

```bash
curl -X POST https://api-m.sandbox.paypal.com/v1/catalogs/products \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "PayPal-Request-Id: $(uuidgen)" \
  -d '{
    "name": "Acme Pro Plan",
    "description": "Monthly access to Acme Pro features",
    "type": "SERVICE",
    "category": "SOFTWARE"
  }'
```

Response includes a product `id` such as `"PROD-XYAB12ABSB7654321"`.

### Step 2: Create a Billing Plan

A plan defines **billing cycles**. A typical plan has an optional trial cycle
(`TRIAL`) followed by a `REGULAR` cycle that repeats.

```bash
curl -X POST https://api-m.sandbox.paypal.com/v1/billing/plans \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "PayPal-Request-Id: $(uuidgen)" \
  -d '{
    "product_id": "PROD-XYAB12ABSB7654321",
    "name": "Pro Monthly",
    "status": "ACTIVE",
    "billing_cycles": [
      {
        "frequency": { "interval_unit": "MONTH", "interval_count": 1 },
        "tenure_type": "TRIAL",
        "sequence": 1,
        "total_cycles": 1,
        "pricing_scheme": {
          "fixed_price": { "value": "0", "currency_code": "USD" }
        }
      },
      {
        "frequency": { "interval_unit": "MONTH", "interval_count": 1 },
        "tenure_type": "REGULAR",
        "sequence": 2,
        "total_cycles": 0,
        "pricing_scheme": {
          "fixed_price": { "value": "19.99", "currency_code": "USD" }
        }
      }
    ],
    "payment_preferences": {
      "auto_bill_outstanding": true,
      "setup_fee": { "value": "0", "currency_code": "USD" },
      "setup_fee_failure_action": "CONTINUE",
      "payment_failure_threshold": 3
    }
  }'
```

Key plan fields:

| Field | Meaning |
|-------|---------|
| `tenure_type` | `TRIAL` or `REGULAR` |
| `total_cycles` | Number of repeats; `0` means infinite (for `REGULAR`) |
| `frequency.interval_unit` | `DAY`, `WEEK`, `MONTH`, `YEAR` |
| `payment_failure_threshold` | Retries before subscription suspends |
| `auto_bill_outstanding` | Recover failed amounts on next cycle |

### Pricing Models

PayPal supports **fixed** pricing and **quantity-based** tiers
(volume or graduated) via `pricing_scheme.tiers`. For tiered pricing you set
`pricing_model` to `VOLUME` or `TIERED` and supply tier ranges.

### Step 3: Create a Subscription

```bash
curl -X POST https://api-m.sandbox.paypal.com/v1/billing/subscriptions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "PayPal-Request-Id: $(uuidgen)" \
  -d '{
    "plan_id": "P-5ML4271244454362WXNWU5NQ",
    "subscriber": {
      "name": { "given_name": "Jane", "surname": "Doe" },
      "email_address": "jane@example.com"
    },
    "application_context": {
      "brand_name": "Acme",
      "user_action": "SUBSCRIBE_NOW",
      "return_url": "https://example.com/subscribe/return",
      "cancel_url": "https://example.com/subscribe/cancel"
    }
  }'
```

The response includes a subscription `id` (e.g. `"I-BW452GLLEP1G"`) and an
`approve` HATEOAS link. Redirect the buyer there to authorize the subscription;
status begins at `APPROVAL_PENDING`.

### Subscription Status Lifecycle

| Status | Meaning |
|--------|---------|
| `APPROVAL_PENDING` | Created, awaiting buyer approval |
| `APPROVED` | Buyer approved, not yet active |
| `ACTIVE` | Billing on schedule |
| `SUSPENDED` | Paused (by you or after payment failures) |
| `CANCELLED` | Terminated |
| `EXPIRED` | All cycles completed |

### Front-End: The Subscriptions Button

The JS SDK renders a subscription button by loading the `subscription` intent and
returning a **subscription id** from `createSubscription`.

```html
<script src="https://www.paypal.com/sdk/js?client-id=YOUR_CLIENT_ID&vault=true&intent=subscription"></script>
<div id="paypal-subscribe"></div>
<script>
  paypal.Buttons({
    createSubscription: (data, actions) =>
      actions.subscription.create({ plan_id: "P-5ML4271244454362WXNWU5NQ" }),
    onApprove: (data) => {
      // data.subscriptionID is now ACTIVE/APPROVED — persist it server-side.
      fetch("/api/subscriptions/" + data.subscriptionID + "/activate", { method: "POST" });
    },
  }).render("#paypal-subscribe");
</script>
```

Note the SDK URL uses `vault=true&intent=subscription`.

### Managing Subscriptions

```bash
# Show a subscription
curl -X GET https://api-m.sandbox.paypal.com/v1/billing/subscriptions/I-BW452GLLEP1G \
  -H "Authorization: Bearer $ACCESS_TOKEN"

# Suspend
curl -X POST https://api-m.sandbox.paypal.com/v1/billing/subscriptions/I-BW452GLLEP1G/suspend \
  -H "Authorization: Bearer $ACCESS_TOKEN" -H "Content-Type: application/json" \
  -d '{ "reason": "Customer requested pause" }'

# Cancel
curl -X POST https://api-m.sandbox.paypal.com/v1/billing/subscriptions/I-BW452GLLEP1G/cancel \
  -H "Authorization: Bearer $ACCESS_TOKEN" -H "Content-Type: application/json" \
  -d '{ "reason": "No longer needed" }'
```

Other actions include `/activate` (resume a suspended subscription) and
`/revise` (change plan or quantity).

### Tracking Subscription Lifecycle with Webhooks

Do not poll. Subscribe to billing events (see chapter 8):

| Event | Action |
|-------|--------|
| `BILLING.SUBSCRIPTION.ACTIVATED` | Grant access |
| `BILLING.SUBSCRIPTION.CANCELLED` | Revoke access |
| `BILLING.SUBSCRIPTION.SUSPENDED` | Pause access |
| `PAYMENT.SALE.COMPLETED` | Record a successful recurring charge |
| `BILLING.SUBSCRIPTION.PAYMENT.FAILED` | Warn the customer / dunning |

### Key Takeaways

- Subscriptions chain three APIs: **Product** → **Plan** (`/v1/billing/plans`) →
  **Subscription** (`/v1/billing/subscriptions`).
- The legacy `/v1/payments/billing-plans` endpoints are **deprecated**.
- Plans define **billing cycles** (`TRIAL`/`REGULAR`), `total_cycles: 0` =
  infinite, and a `payment_failure_threshold`.
- The JS SDK renders a subscription button with `vault=true&intent=subscription`
  and `createSubscription` returning a `plan_id`.
- Drive grant/revoke logic from **billing webhooks**, not polling.
