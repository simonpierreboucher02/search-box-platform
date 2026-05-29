# Coinbase Commerce
## 8. Reconciling Payments & Handling Under/Overpayment

Crypto payments are not always clean. A customer might send slightly too little because of a wallet fee, pay twice, or have a transaction confirm after the charge expired. Coinbase Commerce surfaces these as **`UNRESOLVED`** charges. This chapter explains how to detect, classify, and reconcile them so your books and your fulfillment stay correct.

### Why discrepancies happen

- **Network/wallet fees** deducted on the sender's side reduce the amount you receive.
- **Price movement** between charge creation and payment for volatile assets.
- **Customer error** — sending the wrong amount, asset, or to an expired charge.
- **Multiple transactions** toward the same charge.

### The reconciliation source of truth

For every charge, the two authoritative structures are:

```json
"pricing": {
  "local": { "amount": "100.00", "currency": "USD" },
  "settlement": { "amount": "100.00", "currency": "USDC" }
},
"payments": [
  {
    "network": "base",
    "transaction_id": "0xabc...",
    "status": "CONFIRMED",
    "value": {
      "local": { "amount": "98.50", "currency": "USD" },
      "crypto": { "amount": "98.50", "currency": "USDC" }
    }
  }
]
```

Reconciliation means comparing the **sum of confirmed `payments`** against the **expected `pricing.settlement` (or `local`) amount**.

### The `UNRESOLVED` contexts

When a charge can't be auto-completed it becomes `UNRESOLVED` with a reason:

| Context | Meaning | Common resolution |
|---------|---------|-------------------|
| `UNDERPAID` | Paid less than required | Refund, request top-up, or accept |
| `OVERPAID` | Paid more than required | Refund the difference, or credit |
| `DELAYED` | Confirmed after expiry | Honor the order or refund |
| `MULTIPLE` | More than one payment | Sum and reconcile, refund extras |
| `MISPAID` | Wrong asset/network | Manual review/refund |
| `OTHER` | Anything else | Manual review |

These appear on the charge and are accompanied by `charge:delayed` or other webhook signals; you can also poll the charge to inspect its state.

### Detecting under/overpayment in code

```javascript
function classifyPayment(charge) {
  const expected = Number(charge.pricing?.settlement?.amount ?? charge.pricing?.local?.amount ?? 0);

  const paid = (charge.payments || [])
    .filter((p) => p.status === 'CONFIRMED')
    .reduce((sum, p) => sum + Number(p.value?.local?.amount ?? 0), 0);

  // Tolerance for tiny rounding/fee dust (tune to your risk appetite)
  const TOLERANCE = 0.01;

  if (paid + TOLERANCE < expected) return { kind: 'UNDERPAID', expected, paid };
  if (paid > expected + TOLERANCE) return { kind: 'OVERPAID', expected, paid };
  return { kind: 'EXACT', expected, paid };
}
```

### Handling each case

#### Underpayment

For `no_price` charges underpayment is irrelevant — any amount is valid. For `fixed_price`:

```javascript
async function handleUnderpaid(charge, { expected, paid }) {
  const shortfall = (expected - paid).toFixed(2);
  await db.orders.update(charge.metadata.order_id, {
    status: 'underpaid',
    expected, paid, shortfall,
  });
  // Business choice: notify customer to top up, partially fulfill, or refund.
  await notifyCustomerOfShortfall(charge, shortfall);
}
```

Options:
- **Request a top-up** — ask the customer to send the remaining balance.
- **Refund** — return what was received (minus network fees) and cancel the order.
- **Accept** — for small dust shortfalls within your tolerance, fulfill anyway.

#### Overpayment

```javascript
async function handleOverpaid(charge, { expected, paid }) {
  const surplus = (paid - expected).toFixed(2);
  await db.orders.update(charge.metadata.order_id, { status: 'overpaid', surplus });
  // Fulfill, then refund the surplus or issue store credit.
  await fulfillOrder(charge);
  await scheduleRefund(charge, surplus);
}
```

Most merchants **fulfill** on overpayment and refund the surplus or grant store credit.

#### Delayed payments

A `charge:delayed` event means a payment confirmed after `expires_at`. Decide a policy: honor late payments up to some window, otherwise refund.

```javascript
function shouldHonorDelayed(charge, graceHours = 24) {
  const expiry = new Date(charge.expires_at).getTime();
  const confirmedAt = Date.now(); // or parse from timeline/payment
  return confirmedAt - expiry <= graceHours * 3600 * 1000;
}
```

#### Multiple payments

Sum all `CONFIRMED` entries in `payments` (the `classifyPayment` helper already does this), then apply the under/over logic to the total.

### Resolving in the dashboard

For genuinely ambiguous cases, the **dashboard** lets you mark an `UNRESOLVED` charge as **resolved** after manual review (e.g. you decided to honor a small underpayment). Doing so emits a **`charge:resolved`** webhook, which your handler can treat as a fulfillment trigger.

### Building a reconciliation report

Periodically reconcile your Commerce ledger against your order database:

```javascript
async function reconcileDaily() {
  const charges = await listAllCharges(); // from chapter 3
  const report = { matched: 0, underpaid: [], overpaid: [], orphaned: [] };

  for (const c of charges) {
    const status = c.timeline.at(-1)?.status;
    if (status !== 'COMPLETED' && status !== 'RESOLVED') continue;

    const order = await db.orders.findByChargeId(c.id);
    if (!order) { report.orphaned.push(c.id); continue; }

    const { kind } = classifyPayment(c);
    if (kind === 'UNDERPAID') report.underpaid.push(c.id);
    else if (kind === 'OVERPAID') report.overpaid.push(c.id);
    else report.matched += 1;
  }
  return report;
}
```

Flag **orphaned** charges (paid but no matching order) and **missing** charges (fulfilled order with no completed charge) for manual investigation.

### Accounting notes

- Record amounts in your **settlement currency (USDC)** for consistency; store the original `local` amount and the `crypto` asset for reference.
- Keep `transaction_id` and `network` from `payments[]` for audit and tax records.
- The Coinbase **1% fee** reduces net settlement — account for it as a processing cost.

### Key Takeaways

- Discrepancies surface as **`UNRESOLVED`** charges with a context: `UNDERPAID`, `OVERPAID`, `DELAYED`, `MULTIPLE`, `MISPAID`, or `OTHER`.
- Reconcile by summing **confirmed `payments`** against the expected **`pricing.settlement`** amount, applying a small **tolerance** for dust.
- Policies: top-up/refund/accept underpayments; fulfill-and-refund overpayments; define a **grace window** for delayed payments.
- Mark ambiguous charges **resolved** in the dashboard (emits `charge:resolved`) after manual review.
- Run a periodic **reconciliation report** to catch orphaned/missing charges, and book amounts in **USDC** while retaining `transaction_id`/`network` for audit.
