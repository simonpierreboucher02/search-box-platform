# Stripe
## 6. Billing and Subscriptions

**Stripe Billing** handles recurring revenue: subscriptions, invoices, trials, proration, taxes, dunning, and modern **usage-based / metered** pricing. This chapter covers the Billing object model and the lifecycle of a subscription from creation to cancellation.

### The Billing Object Model

| Object | ID prefix | Role |
|--------|-----------|------|
| **Product** | `prod_` | A thing you sell (e.g. "Pro plan") |
| **Price** | `price_` | The cost + interval for a Product |
| **Subscription** | `sub_` | A customer's recurring relationship to Prices |
| **SubscriptionItem** | `si_` | A single Price line within a subscription |
| **Invoice** | `in_` | The itemized bill generated each cycle |
| **InvoiceItem** | `ii_` | A one-off line added to an invoice |
| **Meter** | `mtr_` | A usage meter for metered billing |

A **Product** is *what* you sell; a **Price** is *how much and how often*. One Product can have many Prices (monthly vs annual, USD vs EUR, tiers).

### Creating Products and Prices

```bash
# Create a product
curl https://api.stripe.com/v1/products \
  -u "sk_test_...:" \
  -d name="Pro plan"

# Create a recurring monthly price ($15/mo)
curl https://api.stripe.com/v1/prices \
  -u "sk_test_...:" \
  -d product=prod_123 \
  -d unit_amount=1500 \
  -d currency=usd \
  -d "recurring[interval]"=month
```

```python
product = stripe.Product.create(name="Pro plan")
price = stripe.Price.create(
    product=product.id,
    unit_amount=1500,
    currency="usd",
    recurring={"interval": "month"},
)
```

### Pricing Models

Stripe Billing supports a wide range of pricing structures:

| Model | Description |
|-------|-------------|
| **Flat recurring** | Fixed amount per interval |
| **Per-seat** | `quantity` multiplies the price |
| **Tiered** | Price changes by volume bracket (`billing_scheme: tiered`) |
| **Usage-based / metered** | Charge by reported consumption |
| **Credit-based** | Customer buys and draws down credits |
| **Hybrid** | Base subscription + metered add-ons |

### Starting a Subscription

The recommended path is **Checkout in subscription mode** (Chapter 5) so Stripe collects the payment method and handles SCA. To create a subscription directly via the API (customer already has a default payment method):

```js
const subscription = await stripe.subscriptions.create({
  customer: 'cus_123',
  items: [{ price: 'price_monthly_pro' }],
  payment_behavior: 'default_incomplete',
  expand: ['latest_invoice.payment_intent'],
});
// Use latest_invoice.payment_intent.client_secret to confirm on the client if SCA is needed.
```

`default_incomplete` leaves the subscription `incomplete` until the first invoice's PaymentIntent succeeds — the correct pattern for SCA-aware subscription creation.

### Subscription Lifecycle and Statuses

| Status | Meaning |
|--------|---------|
| `trialing` | In a free trial |
| `active` | Paid and current |
| `past_due` | Latest invoice unpaid; retrying |
| `incomplete` | First payment not yet confirmed |
| `unpaid` / `canceled` | Dunning exhausted / ended |

### Trials

```python
sub = stripe.Subscription.create(
    customer="cus_123",
    items=[{"price": "price_monthly_pro"}],
    trial_period_days=14,
)
```

### Changing Plans and Proration

Upgrade/downgrade by updating the subscription item's Price. Stripe **prorates** by default, crediting unused time and charging the difference.

```js
const sub = await stripe.subscriptions.retrieve('sub_123');
await stripe.subscriptions.update('sub_123', {
  items: [{ id: sub.items.data[0].id, price: 'price_annual_pro' }],
  proration_behavior: 'create_prorations', // or 'none' / 'always_invoice'
});
```

### Usage-Based / Metered Billing

For consumption pricing (API calls, tokens processed, GB stored), create a **Meter**, attach a metered Price, then report usage by sending **meter events**. Stripe can ingest very high event volumes in real time and convert them into charges at invoice time.

```bash
# Report usage to a meter
curl https://api.stripe.com/v1/billing/meter_events \
  -u "sk_test_...:" \
  -d event_name=api_requests \
  -d "payload[stripe_customer_id]"=cus_123 \
  -d "payload[value]"=250
```

```python
stripe.billing.MeterEvent.create(
    event_name="api_requests",
    payload={"stripe_customer_id": "cus_123", "value": 250},
)
```

At the end of the period Stripe aggregates the meter and bills according to the metered Price (per-unit, tiered, or package). This is how AI and SaaS products charge for tokens, compute, or agent tasks.

### Invoices and Dunning

Each cycle Stripe generates an **Invoice**, attempts payment with the customer's default PaymentMethod, and emits invoice webhooks. If a charge fails, Stripe's **Smart Retries** / dunning automatically retries on a schedule and can email the customer. Configure retry rules and the **subscription lifecycle** in Dashboard → Billing settings.

Key invoice webhooks to handle (Chapter 7):

- `invoice.paid` — grant/extend access for the period.
- `invoice.payment_failed` — flag the account, prompt card update.
- `customer.subscription.updated` / `.deleted` — sync status changes.

### Customer Portal

Stripe's **Customer Portal** is a hosted page where customers update cards, change plans, view invoices, and cancel — no UI to build.

```js
const portal = await stripe.billingPortal.sessions.create({
  customer: 'cus_123',
  return_url: 'https://example.com/account',
});
res.redirect(303, portal.url);
```

### Canceling

```python
# Cancel at period end (keeps access until paid period ends)
stripe.Subscription.modify("sub_123", cancel_at_period_end=True)

# Cancel immediately
stripe.Subscription.cancel("sub_123")
```

### Key Takeaways

- **Products** define *what* you sell; **Prices** define *how much/how often*; **Subscriptions** tie a Customer to Prices.
- Create SCA-safe subscriptions with **`payment_behavior: default_incomplete`** (or use Checkout subscription mode).
- Supports **flat, per-seat, tiered, usage-based/metered, credit, and hybrid** pricing.
- **Metered billing** uses **Meters** + **meter events** to bill real-time consumption — the basis for AI/SaaS usage pricing.
- Stripe handles **proration, invoices, dunning/Smart Retries**, and offers a hosted **Customer Portal**.
- Drive your app's access logic from **invoice and subscription webhooks**, not from client redirects.
