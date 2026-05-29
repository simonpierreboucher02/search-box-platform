# Wise API
## 6. Creating & Funding Transfers

A **transfer** is the actual payment order — it binds a **quote** to a **recipient** and,
once **funded**, instructs Wise to move the money. This file covers the two final steps
of the send-money pipeline: creating the transfer and funding it from your balance.

### Prerequisites

Before this step you must already have:

1. An **authenticated quote** (`quoteId`) whose rate has not expired — see file 04.
2. A **recipient account** (`id`) created via the requirements flow — see file 05.
3. Sufficient funds in the matching **balance** if funding by `BALANCE` — see file 07.

### Step 1 — Create the Transfer

```bash
curl -X POST 'https://api.sandbox.transferwise.tech/v1/transfers' \
  -H 'Authorization: Bearer <TOKEN>' \
  -H 'Content-Type: application/json' \
  -d '{
    "targetAccount": 4001234,
    "quoteUuid": "11144c35-9fe8-4c32-b7fd-d02c880f9c9c",
    "customerTransactionId": "6f7a9c0e-4d2b-4f3a-9b1e-2c3d4e5f6a7b",
    "details": {
      "reference": "Invoice 2026-0142",
      "transferPurpose": "verification.transfers.purpose.pay.bills",
      "sourceOfFunds": "verification.source.of.funds.other"
    }
  }'
```

Field notes:

| Field                    | Meaning                                                       |
|--------------------------|--------------------------------------------------------------|
| `targetAccount`          | The recipient account `id` (file 05)                        |
| `quoteUuid`              | The authenticated `quoteId` (file 04)                        |
| `customerTransactionId`  | A **UUID you generate** — the idempotency key for the create |
| `details.reference`      | The reference shown to the recipient (length limits by route)|
| `details.transferPurpose`| Required on some routes/corridors                            |

**Idempotency:** reuse the same `customerTransactionId` on retries. Wise will not create
a duplicate transfer for the same value, protecting you from network-timeout double-sends.

Response:

```json
{
  "id": 50000777,
  "user": 11111,
  "targetAccount": 4001234,
  "quoteUuid": "11144c35-9fe8-4c32-b7fd-d02c880f9c9c",
  "status": "incoming_payment_waiting",
  "reference": "Invoice 2026-0142",
  "sourceCurrency": "GBP",
  "targetCurrency": "USD",
  "sourceValue": 1000,
  "targetValue": 1265.42,
  "created": "2026-05-29T10:20:00.000Z"
}
```

The `id` here is your **`transferId`**. A freshly created transfer sits in
`incoming_payment_waiting` — it does nothing until funded.

### Step 2 — Fund the Transfer

Fund the transfer from your Wise multi-currency **balance**. This is the call that
actually starts processing:

```bash
curl -X POST \
  'https://api.sandbox.transferwise.tech/v3/profiles/87654321/transfers/50000777/payments' \
  -H 'Authorization: Bearer <TOKEN>' \
  -H 'Content-Type: application/json' \
  -d '{ "type": "BALANCE" }'
```

```json
{
  "type": "BALANCE",
  "status": "COMPLETED",
  "errorCode": null
}
```

Funding notes:

- `"type": "BALANCE"` pulls funds from a Wise balance in the transfer's source currency.
  This is the transfer-by-transfer settlement model.
- This endpoint is **SCA-protected** when applicable: it may return `403` with an
  `x-2fa-approval` header, requiring you to clear a Strong Customer Authentication
  challenge before retrying (see file 09).
- **Check available balance first.** Wise recommends verifying you have enough funds
  before calling `/payments` to avoid rejections for insufficient balance.

### Alternative Funding: Bank Transfer

If you do not pre-fund a balance, you can instead pay Wise by bank transfer. In that
model you retrieve Wise's settlement/deposit details and send the source amount to them;
once received, the transfer proceeds. For balance-funded integrations, `BALANCE` is the
common, fully-automated path.

### After Funding

Once funded, the transfer advances through processing states such as
`processing` → `funds_converted` → `outgoing_payment_sent`. You can poll the transfer or
— far better — subscribe to **`transfers#state-change`** webhooks (file 08) to react in
real time.

### Cancelling a Transfer

A transfer can be cancelled while it is still cancellable (typically before it has been
sent out):

```bash
curl -X PUT \
  'https://api.sandbox.transferwise.tech/v1/transfers/50000777/cancel' \
  -H 'Authorization: Bearer <TOKEN>'
```

### Full Pipeline Recap

```
POST /v3/profiles/{id}/quotes              → quoteId
GET  /v1/quotes/{quoteId}/account-requirements
POST /v1/accounts                          → recipient id
POST /v1/transfers                         → transferId  (status: incoming_payment_waiting)
POST /v3/profiles/{id}/transfers/{tid}/payments {type:BALANCE}  → processing begins
```

### Key Takeaways

- A **transfer** combines a `quoteUuid` and a recipient `targetAccount`; create it at
  `POST /v1/transfers`.
- Always send a unique `customerTransactionId` (UUID) and **reuse it on retries** for
  idempotency.
- A new transfer is inert (`incoming_payment_waiting`) until you **fund** it.
- Fund from balance via
  `POST /v3/profiles/{profileId}/transfers/{transferId}/payments` with `{"type":"BALANCE"}`.
- The funding call is **SCA-protected** (may return `403` + `x-2fa-approval`) and you
  should **check balance first**.
- Track post-funding progress via `transfers#state-change` webhooks rather than polling.
