# Coinbase Commerce
## 5. The Charge Lifecycle & Pricing

A charge is not a single moment — it is a **state machine** that moves through well-defined statuses as the customer pays and the network confirms. Understanding the **lifecycle** and the two **pricing types** is essential for correct fulfillment and accounting.

### The charge timeline

Every charge carries a **`timeline`** array. Each entry has a `time` and a `status`, recording the charge's history in order. You should treat the **latest** timeline entry as the charge's current status.

```json
"timeline": [
  { "time": "2026-05-29T12:00:00Z", "status": "NEW" },
  { "time": "2026-05-29T12:02:11Z", "status": "PENDING" },
  { "time": "2026-05-29T12:02:14Z", "status": "COMPLETED" }
]
```

### Lifecycle statuses

| Status | Meaning | Action |
|--------|---------|--------|
| `NEW` | Charge created, awaiting payment | Show checkout; do not fulfill |
| `PENDING` | Customer sent payment; awaiting onchain confirmation | Show "processing"; do not fulfill yet |
| `COMPLETED` | Payment confirmed onchain for the expected amount | **Fulfill the order** |
| `EXPIRED` | No payment before `expires_at` | Treat as abandoned cart |
| `UNRESOLVED` | Something is off (under/overpaid, delayed, multiple, or mispaid) | Investigate; see chapter 8 |
| `RESOLVED` | A previously unresolved charge was manually resolved | Fulfill if appropriate |
| `CANCELED` | Charge canceled before payment | No action |

The corresponding **webhook events** mirror these transitions (see chapter 7):

| Event | Fires when |
|-------|-----------|
| `charge:created` | A charge is created |
| `charge:pending` | Payment detected, confirming onchain |
| `charge:confirmed` | Payment confirmed (the success signal) |
| `charge:failed` | Charge expired/failed without valid payment |
| `charge:delayed` | Payment arrived late or after expiry |
| `charge:resolved` | An unresolved charge was resolved |

> The most important event for fulfillment is **`charge:confirmed`** (charge reaches `COMPLETED`). Build your fulfillment logic around it and verify state server-side before acting.

### The `UNRESOLVED` state in detail

When a charge becomes `UNRESOLVED`, Commerce records *why* via a context, such as:

- **`UNDERPAID`** — customer paid less than the requested amount.
- **`OVERPAID`** — customer paid more than requested.
- **`DELAYED`** — payment confirmed after the charge expired.
- **`MULTIPLE`** — multiple payments to the same charge.
- **`MISPAID`** — wrong asset/network or otherwise unexpected.
- **`OTHER`** — anything else needing manual review.

Chapter 8 covers how to reconcile each of these.

### Pricing types

When creating a charge you choose a **`pricing_type`**. There are exactly two:

#### `fixed_price`

The customer must pay an exact amount you define in `local_price`. This is the default for products, subscriptions, and invoices.

```bash
curl -X POST https://api.commerce.coinbase.com/charges \
  -H "Content-Type: application/json" \
  -H "X-CC-Api-Key: $COINBASE_COMMERCE_API_KEY" \
  -H "X-CC-Version: 2018-03-22" \
  -d '{
        "name": "Annual License",
        "description": "12 months of access",
        "pricing_type": "fixed_price",
        "local_price": { "amount": "199.00", "currency": "USD" }
      }'
```

- `local_price` is **required**.
- The checkout shows a fixed amount.
- Anything other than the exact amount triggers under/overpaid handling (`UNRESOLVED`).

#### `no_price`

The customer decides how much to pay. Ideal for **donations**, **tips**, and **pay-what-you-want** scenarios.

```bash
curl -X POST https://api.commerce.coinbase.com/charges \
  -H "Content-Type: application/json" \
  -H "X-CC-Api-Key: $COINBASE_COMMERCE_API_KEY" \
  -H "X-CC-Version: 2018-03-22" \
  -d '{
        "name": "Support our work",
        "description": "Donate any amount",
        "pricing_type": "no_price"
      }'
```

- `local_price` is **omitted**.
- The checkout shows an **amount-entry field**.
- Because there is no expected amount, "underpayment" is not meaningful — whatever the customer sends is the payment.

### `local_price` vs `settlement`

The charge `pricing` object holds two views of the money:

```json
"pricing": {
  "local": { "amount": "199.00", "currency": "USD" },
  "settlement": { "amount": "199.00", "currency": "USDC" }
}
```

- **`local`** — the price you specified, in your chosen fiat/display currency.
- **`settlement`** — what you actually receive, typically **USDC**.

Because the customer can pay in many assets, Coinbase converts to your settlement currency. **Always reconcile against `settlement`, not the asset the customer chose.**

### Choosing the pricing type in code

```javascript
function buildChargeBody({ name, description, amount, currency = 'USD' }) {
  if (amount == null) {
    return { name, description, pricing_type: 'no_price' };
  }
  return {
    name,
    description,
    pricing_type: 'fixed_price',
    local_price: { amount: String(amount), currency },
  };
}
```

### Expiration

Charges have an **`expires_at`** timestamp. After it passes with no valid payment, the charge becomes `EXPIRED` and can no longer be paid. For long-lived checkout sessions, create the charge as close as possible to the moment the customer is ready to pay, and regenerate if it expires.

### Key Takeaways

- A charge moves through statuses: `NEW → PENDING → COMPLETED`, with `EXPIRED`, `UNRESOLVED`/`RESOLVED`, and `CANCELED` as alternate outcomes; read the **latest `timeline` entry**.
- Fulfill on **`charge:confirmed`** (status `COMPLETED`) and always re-verify server-side.
- **`fixed_price`** requires `local_price` and enforces an exact amount; **`no_price`** lets the customer choose (donations/tips) and omits `local_price`.
- Reconcile money against the **`settlement`** value (usually USDC), not the asset the customer paid with.
- Charges **expire** at `expires_at`; create them just-in-time and regenerate when needed.
