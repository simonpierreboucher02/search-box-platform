# Mollie
## 6. Recurring Payments & Subscriptions

Mollie supports charging a returning customer **without** sending them back
through the checkout. This powers memberships, SaaS billing and any "charge me
again later" scenario. It relies on three resources: **Customers**,
**Mandates** and (optionally) **Subscriptions**.

### How it works

1. **Customer** — a stored entity (`cst_...`) representing the buyer.
2. **First payment** — a normal checkout payment with `sequenceType: "first"`
   that, on success, creates a **mandate**.
3. **Mandate** — the customer's authorization (`mdt_...`) to charge them again
   for that method (card token or SEPA Direct Debit).
4. **Recurring charge** — later payments with `sequenceType: "recurring"` that
   require **no checkout**, OR a **Subscription** that Mollie charges
   automatically on a schedule.

```
first payment (checkout)  -->  mandate created
            |
            +--> on-demand recurring payments  (you trigger each one)
            +--> subscription                  (Mollie charges on schedule)
```

### Step 1: Create a customer

```bash
curl -X POST https://api.mollie.com/v2/customers \
  -H "Authorization: Bearer test_YourTestApiKey" \
  -H "Content-Type: application/json" \
  -d '{"name": "Jan Jansen", "email": "jan@example.com"}'
```

```json
{ "resource": "customer", "id": "cst_8wmqcHMN4U", "name": "Jan Jansen" }
```

### Step 2: The first payment (creates the mandate)

The first payment is a real checkout where the customer authorizes future
charges. Set `customerId` and `sequenceType: "first"`.

```php
<?php
$payment = $mollie->payments->create([
    'customerId'   => 'cst_8wmqcHMN4U',
    'sequenceType' => 'first',
    'amount'       => ['currency' => 'EUR', 'value' => '10.00'],
    'description'  => 'First payment - subscription setup',
    'redirectUrl'  => 'https://shop.example.com/account',
    'webhookUrl'   => 'https://shop.example.com/webhooks/mollie',
]);

header('Location: ' . $payment->getCheckoutUrl(), true, 303);
```

When this payment becomes `paid`, Mollie creates a **mandate** for the
customer. You can list mandates to confirm one is `valid`:

```bash
curl https://api.mollie.com/v2/customers/cst_8wmqcHMN4U/mandates \
  -H "Authorization: Bearer test_YourTestApiKey"
```

> A `first` payment must use a method that supports recurring (cards, iDEAL ->
> SEPA Direct Debit, PayPal in supported cases, etc.). Bank-redirect methods
> like iDEAL convert the mandate into **SEPA Direct Debit** for later charges.

### Step 3a: On-demand recurring payments

Once a valid mandate exists, charge the customer with **no checkout** by
setting `sequenceType: "recurring"`. The payment goes straight to a status
without a `_links.checkout`.

```bash
curl -X POST https://api.mollie.com/v2/payments \
  -H "Authorization: Bearer test_YourTestApiKey" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "cst_8wmqcHMN4U",
    "sequenceType": "recurring",
    "amount": {"currency": "EUR", "value": "10.00"},
    "description": "Monthly charge - June 2026",
    "webhookUrl": "https://shop.example.com/webhooks/mollie"
  }'
```

If the customer has multiple mandates you can target one with `mandateId`. With
no mandate, the recurring payment fails. Always handle webhooks here too —
direct-debit charges can `fail` later (insufficient funds) and can be charged
back.

### Step 3b: Subscriptions (Mollie charges automatically)

A **Subscription** tells Mollie to create recurring payments on a schedule for
you. Create it on the customer; a valid mandate must already exist.

```bash
curl -X POST https://api.mollie.com/v2/customers/cst_8wmqcHMN4U/subscriptions \
  -H "Authorization: Bearer test_YourTestApiKey" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": {"currency": "EUR", "value": "10.00"},
    "interval": "1 month",
    "description": "Pro plan - monthly",
    "webhookUrl": "https://shop.example.com/webhooks/mollie-subscription",
    "startDate": "2026-06-01",
    "times": 12
  }'
```

| Parameter | Purpose |
|-----------|---------|
| `amount` | Amount charged each cycle. |
| `interval` | e.g. `"1 month"`, `"14 days"`, `"3 months"`, `"1 year"`. |
| `description` | Must be **unique per subscription per customer**. |
| `times` | Optional total number of charges; omit for indefinite. |
| `startDate` | Optional first charge date (defaults to today). |
| `webhookUrl` | Called for each generated payment. |

Each cycle, Mollie creates a payment and calls your `webhookUrl`. You confirm
`paid` and grant/extend access.

### Subscription statuses

| Status | Meaning |
|--------|---------|
| `pending` | Created but not yet active (e.g. future `startDate`, awaiting mandate). |
| `active` | Running and being charged. |
| `suspended` | Paused, typically after a failed direct-debit charge. |
| `canceled` | Stopped permanently. |
| `completed` | Reached its `times` limit. |

### Managing subscriptions

```bash
# List a customer's subscriptions
curl https://api.mollie.com/v2/customers/cst_8wmqcHMN4U/subscriptions \
  -H "Authorization: Bearer test_YourTestApiKey"

# Cancel a subscription
curl -X DELETE https://api.mollie.com/v2/customers/cst_8wmqcHMN4U/subscriptions/sub_rVKGtNd6s3 \
  -H "Authorization: Bearer test_YourTestApiKey"
```

You can update an active subscription's `amount`, `interval`, `description` or
`mandateId` via `PATCH`. To change billing dates mid-stream, you often cancel
and recreate.

### Mandates

A mandate (`mdt_...`) can be `valid`, `pending`, or `invalid`. SEPA mandates
may be `pending` until verified. You can also **create a mandate directly** (for
example when migrating existing SEPA authorizations) via the Mandates API, and
**revoke** one with `DELETE`.

### On-demand vs subscription: which to use

| Use | Choose |
|-----|--------|
| Fixed plan, predictable cadence | **Subscription** (Mollie schedules it) |
| Usage-based / variable amounts / irregular timing | **On-demand recurring** (you trigger each charge) |

### Key Takeaways

- Recurring billing = **Customer + first payment (`sequenceType: first`) ->
  mandate -> recurring charges**.
- The **first** payment goes through checkout; **recurring** charges do **not**
  and have no `_links.checkout`.
- **Subscriptions** let Mollie auto-charge on an `interval`; `description` must
  be unique per customer, and a **valid mandate** is required.
- Subscription lifecycle: `pending -> active -> suspended/canceled/completed`.
- Recurring/direct-debit charges can **fail or be charged back later** —
  always handle webhooks.
- Use **subscriptions** for fixed plans, **on-demand recurring** for variable
  or usage-based billing.
