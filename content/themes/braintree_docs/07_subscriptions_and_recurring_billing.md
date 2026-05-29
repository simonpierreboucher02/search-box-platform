# Braintree
## 7. Subscriptions & Recurring Billing

Braintree's **recurring billing** lets you charge customers automatically on a schedule. It is built from two pieces: **plans** (templates defining price and cadence) and **subscriptions** (active recurring agreements). This chapter covers plans, creating and managing subscriptions, trials, add-ons and discounts, proration, and the events that drive billing.

### Building Blocks

| Object | Defined where | Role |
|--------|---------------|------|
| **Plan** | Control Panel (or API) | Template: price, billing cycle, trial, add-ons/discounts. |
| **Subscription** | API | An active recurring agreement for one customer + plan. |
| **Add-on** | Control Panel | Recurring extra charge layered onto a plan. |
| **Discount** | Control Panel | Recurring reduction layered onto a plan. |

> **Plans are created in the Control Panel**, not via the API. Your code references a plan by its **`planId`**.

### Prerequisites

To start a subscription you need:

1. A **vaulted payment method** (a `paymentMethodToken` — see chapter 06).
2. A **plan** configured in the Control Panel (its `planId`).

### Creating a Subscription

**Node.js:**

```javascript
const result = await gateway.subscription.create({
  paymentMethodToken: "the_stored_token",
  planId: "monthly_pro",
});

if (result.success) {
  const sub = result.subscription;
  console.log(sub.id);            // subscription id
  console.log(sub.status);        // "Active"
  console.log(sub.nextBillingDate);
  console.log(sub.price);         // inherited from the plan
}
```

**Ruby:**

```ruby
result = Braintree::Subscription.create(
  payment_method_token: "the_stored_token",
  plan_id: "monthly_pro"
)
subscription = result.subscription if result.success?
```

The subscription inherits the plan's **price, billing cycle, trial period, add-ons, and discounts** unless you override them in the create call.

### Overriding Plan Defaults

You can customize a subscription at creation time:

```javascript
const result = await gateway.subscription.create({
  paymentMethodToken: "the_stored_token",
  planId: "monthly_pro",
  price: "39.00",                       // override the plan price
  trialPeriod: true,
  trialDuration: 14,
  trialDurationUnit: "day",
  numberOfBillingCycles: 12,            // fixed-term; omit for indefinite
});
```

### Trials

A plan or subscription can include a **free trial**. During the trial no charge occurs; the first billing happens when the trial ends.

| Field | Meaning |
|-------|---------|
| `trialPeriod` | `true` to enable a trial. |
| `trialDuration` | Length of the trial. |
| `trialDurationUnit` | `"day"` or `"month"`. |

### Add-ons and Discounts

Layer recurring extras or reductions onto a subscription:

```javascript
const result = await gateway.subscription.create({
  paymentMethodToken: "the_stored_token",
  planId: "monthly_pro",
  addOns: {
    add: [{ inheritedFromId: "extra_seat", quantity: 3, amount: "5.00" }],
  },
  discounts: {
    add: [{ inheritedFromId: "loyalty", amount: "10.00", numberOfBillingCycles: 6 }],
  },
});
```

### Updating a Subscription

Use `subscription.update` to change price, plan, or add-ons. Braintree can **prorate** the difference.

```javascript
const result = await gateway.subscription.update("the_subscription_id", {
  price: "49.00",
  planId: "monthly_premium",
  options: {
    prorateCharges: true,
    revertSubscriptionOnProrationFailure: true,
  },
});
```

| Option | Effect |
|--------|--------|
| `prorateCharges` | Charge/credit the difference immediately. |
| `revertSubscriptionOnProrationFailure` | Roll back the change if proration can't be billed. |

### Canceling a Subscription

```javascript
const result = await gateway.subscription.cancel("the_subscription_id");
// result.subscription.status === "Canceled"
```

A canceled subscription stops future billing and **cannot be reactivated**; create a new subscription to resume.

### Subscription Statuses

| Status | Meaning |
|--------|---------|
| `Active` | Billing normally. |
| `Pending` | Created but first billing not yet processed (e.g. future start date). |
| `PastDue` | A recurring charge failed; retry logic applies. |
| `Canceled` | Stopped permanently. |
| `Expired` | Completed all `numberOfBillingCycles`. |

### Handling Failed Recurring Charges

When a recurring charge fails, the subscription goes **`PastDue`**. Braintree applies your configured **retry / dunning** schedule. You learn about each attempt through **webhooks** (chapter 08):

| Webhook kind | Trigger |
|--------------|---------|
| `subscription_charged_successfully` | A recurring charge settled. |
| `subscription_charged_unsuccessfully` | A recurring charge failed. |
| `subscription_went_past_due` | Subscription entered `PastDue`. |
| `subscription_canceled` | Subscription was canceled. |
| `subscription_expired` | Reached the end of its billing cycles. |

> Recurring charges are driven by **Braintree's scheduler**, not your code. You react to them via webhooks — make sure they are configured.

### Finding Subscriptions

```javascript
const sub = await gateway.subscription.find("the_subscription_id");
console.log(sub.status, sub.nextBillingDate);

// Search
const stream = gateway.subscription.search((s) => {
  s.status().in([braintree.Subscription.Status.PastDue]);
});
```

### Recommended Subscription Flow

1. Vault the customer's payment method (chapter 06).
2. Create the subscription referencing the `paymentMethodToken` and `planId`.
3. Configure **webhooks** to track `subscription_charged_successfully/unsuccessfully`.
4. On failure events, notify the customer and/or update their payment method.
5. Cancel or update via the API as the customer changes plans.

### Key Takeaways

- Recurring billing uses **plans** (created in the Control Panel, referenced by `planId`) and **subscriptions** (created via the API).
- A subscription requires a **vaulted payment method token** plus a plan.
- Subscriptions inherit plan defaults but can override **price, trial, add-ons, discounts, and billing cycles**.
- Update with **proration** options; cancellation is permanent (create a new subscription to resume).
- Statuses include `Active`, `Pending`, `PastDue`, `Canceled`, and `Expired`.
- Recurring charges run on **Braintree's scheduler**; you must use **webhooks** to react to successes, failures, and dunning.
