# Wise API
## 4. Quotes & Pricing

A **quote** is the foundation of every transfer. It captures *what* you want to convert
(currencies and amount), locks the **mid-market exchange rate**, and returns the **fees**,
**delivery estimate**, and available **payment options**. No transfer can be created
without a quote.

### Authenticated vs. Unauthenticated Quotes

Wise supports two kinds of quote:

| Quote type        | Endpoint                                  | Purpose                                  |
|-------------------|-------------------------------------------|------------------------------------------|
| **Unauthenticated** | `POST /v3/quotes`                       | Pricing preview before login (no rate lock used for a real transfer) |
| **Authenticated**   | `POST /v3/profiles/{profileId}/quotes`  | Real quote tied to a profile; **rate is locked ~30 min** and can back a transfer |

Use an unauthenticated quote to show indicative pricing on a checkout page; use an
**authenticated quote** to actually create and fund a transfer.

### Creating an Authenticated Quote

```bash
curl -X POST \
  'https://api.sandbox.transferwise.tech/v3/profiles/87654321/quotes' \
  -H 'Authorization: Bearer <TOKEN>' \
  -H 'Content-Type: application/json' \
  -d '{
    "sourceCurrency": "GBP",
    "targetCurrency": "USD",
    "sourceAmount": 1000,
    "targetAmount": null,
    "payOut": "BANK_TRANSFER",
    "preferredPayIn": "BALANCE"
  }'
```

Specify **either** `sourceAmount` (fixed send amount) **or** `targetAmount` (fixed
receive amount) — set the other to `null`. The two are mutually exclusive.

### Quote Response

```json
{
  "id": "11144c35-9fe8-4c32-b7fd-d02c880f9c9c",
  "sourceCurrency": "GBP",
  "targetCurrency": "USD",
  "sourceAmount": 1000,
  "targetAmount": 1265.42,
  "rate": 1.2810,
  "rateType": "FIXED",
  "rateExpirationTime": "2026-05-29T10:45:00Z",
  "profile": 87654321,
  "status": "PENDING",
  "paymentOptions": [
    {
      "payIn": "BALANCE",
      "payOut": "BANK_TRANSFER",
      "fee": { "transferwise": 4.58, "payIn": 0, "total": 4.58 },
      "sourceAmount": 1000,
      "targetAmount": 1265.42,
      "estimatedDelivery": "2026-05-29T16:00:00Z",
      "disabled": false
    }
  ]
}
```

Key fields:

| Field                 | Meaning                                                       |
|-----------------------|--------------------------------------------------------------|
| `id`                  | The `quoteId` you pass when creating a transfer              |
| `rate`                | The locked mid-market exchange rate                          |
| `rateExpirationTime`  | When the locked rate expires (~30 minutes after creation)   |
| `paymentOptions[]`    | Each combination of `payIn`/`payOut` with its own fee & ETA |
| `fee.total`           | Total Wise fee for that payment option                       |
| `estimatedDelivery`   | Predicted arrival time for that option                       |

### Pay-In and Pay-Out Methods

A quote enumerates **payment options**, each a pair of:

- **`payIn`** — how *you* fund the transfer: `BALANCE` (from your Wise balance),
  `BANK_TRANSFER`, `SWIFT`, etc.
- **`payOut`** — how the recipient receives: `BANK_TRANSFER`, `SWIFT`, etc.

Pick the option whose `disabled` is `false` and whose fee/ETA suit your use case. For
balance-funded payouts you typically want `payIn: BALANCE`, `payOut: BANK_TRANSFER`.

### Updating a Quote With a Recipient

Once the user selects a recipient, **update** the quote so the payment options are
recalculated for that exact payout route:

```bash
curl -X PATCH \
  'https://api.sandbox.transferwise.tech/v3/profiles/87654321/quotes/11144c35-9fe8-4c32-b7fd-d02c880f9c9c' \
  -H 'Authorization: Bearer <TOKEN>' \
  -H 'Content-Type: application/json' \
  -d '{ "targetAccount": 4001234, "payOut": "BANK_TRANSFER" }'
```

This re-evaluates fees because some routes (e.g. SWIFT vs. local) carry different costs.

### Pricing Mechanics

- Wise converts at the **mid-market rate** — the rate you see on Reuters/Google — not a
  marked-up rate.
- The **fee** is explicit and shown per payment option in `paymentOptions[].fee`.
- The locked rate is valid for roughly **30 minutes**; after `rateExpirationTime` you
  must create a fresh quote.

### Key Takeaways

- A **quote** locks the **mid-market rate** and returns fees, ETAs, and payment options;
  it is required before any transfer.
- Use **unauthenticated** quotes (`POST /v3/quotes`) for previews and **authenticated**
  quotes (`POST /v3/profiles/{profileId}/quotes`) for real transfers.
- Provide **either** `sourceAmount` **or** `targetAmount`, never both.
- Inspect `paymentOptions[]` to choose a `payIn`/`payOut` pair by `fee` and
  `estimatedDelivery`; skip options where `disabled` is `true`.
- The locked `rate` expires at `rateExpirationTime` (~30 min) — refresh the quote after
  selecting a recipient and before funding if it has expired.
