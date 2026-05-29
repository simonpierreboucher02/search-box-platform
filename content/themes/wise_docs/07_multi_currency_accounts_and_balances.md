# Wise API
## 7. Multi-Currency Accounts & Balances

The **multi-currency account (MCA)** lets a profile **hold, convert, and fund transfers**
in up to **56 currencies**. Inside the MCA sit individual **balance accounts**, each
holding one currency's funds, ledger, and (optionally) local receiving details. This
file covers opening balances, reading them, converting between them, and statements —
the funding source for the transfers in file 06.

### The Structure

```
Multi-Currency Account (per profile)
 ├── Balance account: GBP  (STANDARD)
 ├── Balance account: USD  (STANDARD)
 ├── Balance account: EUR  (STANDARD)
 └── Balance account: USD  (SAVINGS, "Holiday")
```

A **balance account** is the unit that holds a currency balance, its transaction ledger,
and account-specific details. The MCA itself is created implicitly the first time you
open a balance for a profile that does not yet have one.

### Balance Types

| Type       | Rules                                                            |
|------------|-----------------------------------------------------------------|
| `STANDARD` | The spendable currency wallet. **One per currency** per profile.|
| `SAVINGS`  | Jars/pots. **Multiple** allowed in the same currency.           |

### Opening a Balance Account

```bash
curl -X POST \
  'https://api.sandbox.transferwise.tech/v4/profiles/87654321/balances' \
  -H 'Authorization: Bearer <TOKEN>' \
  -H 'Content-Type: application/json' \
  -d '{
    "currency": "USD",
    "type": "STANDARD"
  }'
```

```json
{
  "id": 90012345,
  "currency": "USD",
  "type": "STANDARD",
  "amount": { "value": 0, "currency": "USD" },
  "reservedAmount": { "value": 0, "currency": "USD" },
  "cashAmount": { "value": 0, "currency": "USD" },
  "creationTime": "2026-05-29T09:00:00Z"
}
```

If this is the profile's first balance, the underlying MCA is created automatically.

### Listing Balances

```bash
curl -s \
  'https://api.sandbox.transferwise.tech/v4/profiles/87654321/balances?types=STANDARD' \
  -H 'Authorization: Bearer <TOKEN>'
```

```json
[
  { "id": 90012340, "currency": "GBP", "type": "STANDARD",
    "amount": { "value": 5230.55, "currency": "GBP" } },
  { "id": 90012345, "currency": "USD", "type": "STANDARD",
    "amount": { "value": 0, "currency": "USD" } }
]
```

Key money fields per balance:

| Field            | Meaning                                                  |
|------------------|----------------------------------------------------------|
| `amount`         | Total balance                                            |
| `reservedAmount` | Funds reserved (e.g. for in-flight transfers)            |
| `cashAmount`     | Spendable cash portion                                   |

**Before funding a transfer** (file 06), read the relevant balance and confirm
`amount` − `reservedAmount` covers the source amount + fee.

### Converting Between Balances

To move/convert money between two currencies you first create a **conversion quote**,
then execute it against your balances. The conversion uses an idempotency **header**:

```bash
curl -X POST \
  'https://api.sandbox.transferwise.tech/v2/profiles/87654321/balance-movements' \
  -H 'Authorization: Bearer <TOKEN>' \
  -H 'Content-Type: application/json' \
  -H 'X-idempotence-uuid: 2f1c3b7d-9a44-4c0e-8b2a-7e6f5d4c3b2a' \
  -d '{ "quoteId": "<conversion-quote-id>" }'
```

Note: convert/move-money operations use the **`X-idempotence-uuid`** header (distinct
from the transfer's `customerTransactionId`).

### Account Statements

Pull a ledger statement for reconciliation over a date range:

```bash
curl -s \
  'https://api.sandbox.transferwise.tech/v1/profiles/87654321/balance-statements/90012340/statement.json?currency=GBP&intervalStart=2026-05-01T00:00:00.000Z&intervalEnd=2026-05-29T23:59:59.999Z&type=COMPACT' \
  -H 'Authorization: Bearer <TOKEN>'
```

Reading statements is one of the **SCA-protected** actions in the EU/UK (see file 09).
The response lists `transactions[]` with running balances, references, and amounts that
you reconcile against your own records and transfer IDs.

### Receiving Money Into a Balance

A `STANDARD` balance can be assigned **local account details** (e.g. a US routing +
account number, a EUR IBAN) so the profile can *receive* incoming international payments
straight into that currency wallet — the inbound counterpart to sending money.

### Key Takeaways

- A profile's **multi-currency account** contains **balance accounts**, one per currency
  for `STANDARD` (and many for `SAVINGS`), holding funds, ledger, and details.
- Open balances at `POST /v4/profiles/{profileId}/balances`; the MCA is created on the
  first balance.
- List balances at `GET /v4/profiles/{profileId}/balances` and check
  `amount`/`reservedAmount`/`cashAmount` **before funding transfers**.
- Currency **conversions/moves** use the `X-idempotence-uuid` header, not
  `customerTransactionId`.
- Pull `balance-statements` for reconciliation; statement reads are **SCA-protected** in
  the EU/UK.
- `STANDARD` balances can hold **local receiving details** to accept incoming payments.
