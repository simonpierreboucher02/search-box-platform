# Wise API
## 5. Recipient (Transfer) Accounts

A **recipient account** describes *who* gets paid: the beneficiary's name, bank, and the
routing details specific to their currency and country. Crucially, the required fields
are **dynamic** — they differ for a GBP sort-code account, a US ACH account, a EUR IBAN,
and so on. This file shows how to discover those requirements and create recipients
correctly.

### Why Recipient Fields Are Dynamic

There is no single global "bank account" shape. A USD recipient needs a routing number
and account number; a EUR recipient needs an IBAN; a GBP recipient needs sort code +
account number. Hard-coding fields breaks the moment a currency or route changes.

Wise's guidance is unambiguous: **Account Requirements dynamic forms are an absolute
must for all integrations** so your app always uses the most up-to-date required fields.

### Step 1 — Discover Requirements for a Quote

After creating a quote, ask Wise what fields a recipient needs for that exact
source/target/route. Pass the quote in the query so the requirements match the route:

```bash
curl -X GET \
  'https://api.sandbox.transferwise.tech/v1/quotes/11144c35-9fe8-4c32-b7fd-d02c880f9c9c/account-requirements' \
  -H 'Authorization: Bearer <TOKEN>' \
  -H 'Accept-Minor-Version: 1'
```

The response is a list of **account types** (e.g. `iban`, `sort_code`, `aba`), each with
a `fields` array describing what to collect:

```json
[
  {
    "type": "aba",
    "title": "Local bank account",
    "fields": [
      {
        "name": "Recipient type",
        "group": [
          { "key": "legalType", "type": "select", "required": true,
            "valuesAllowed": [ {"key": "PRIVATE", "name": "Person"},
                               {"key": "BUSINESS", "name": "Business"} ] }
        ]
      },
      {
        "name": "Routing number",
        "group": [
          { "key": "abartn", "type": "text", "required": true,
            "minLength": 9, "maxLength": 9, "validationRegexp": "^\\d{9}$" } ]
      },
      {
        "name": "Account number",
        "group": [ { "key": "accountNumber", "type": "text", "required": true } ]
      }
    ]
  }
]
```

Render a form from `fields[].group[]`, honoring `required`, `type`, `valuesAllowed`,
`minLength`/`maxLength`, and `validationRegexp`. Some fields are `select` with a
`refreshRequirementsOnChange` flag — when those change, **re-fetch** requirements.

### Step 2 — Create the Recipient Account

Submit a recipient using the discovered `type` and the field keys as `details`:

```bash
curl -X POST 'https://api.sandbox.transferwise.tech/v1/accounts' \
  -H 'Authorization: Bearer <TOKEN>' \
  -H 'Content-Type: application/json' \
  -d '{
    "currency": "USD",
    "type": "aba",
    "profile": 87654321,
    "accountHolderName": "John Smith",
    "ownedByCustomer": false,
    "details": {
      "legalType": "PRIVATE",
      "abartn": "111000025",
      "accountNumber": "12345678",
      "accountType": "CHECKING",
      "address": {
        "country": "US",
        "city": "New York",
        "firstLine": "50 Main St",
        "postCode": "10001",
        "state": "NY"
      }
    }
  }'
```

Response (note the `id` — this is the recipient account ID used in the transfer):

```json
{
  "id": 4001234,
  "profile": 87654321,
  "accountHolderName": "John Smith",
  "currency": "USD",
  "country": "US",
  "type": "aba",
  "active": true,
  "ownedByCustomer": false,
  "details": { "accountNumber": "12345678", "abartn": "111000025" }
}
```

### Listing Recipients

Show a user their existing recipients, filtered by the currency you are sending:

```bash
curl -s 'https://api.sandbox.transferwise.tech/v1/accounts?profile=87654321&currency=USD' \
  -H 'Authorization: Bearer <TOKEN>'
```

When the user picks one, **update the quote** with that recipient's `id` (see file 04)
so fees and payment options reflect the chosen payout route.

### Validation & Verification Tips

- Always validate user input client-side against the `validationRegexp` returned by the
  requirements API before POSTing — it reduces `400` round-trips.
- `accountHolderName` should match the beneficiary's bank record; mismatches can delay
  or fail payouts.
- `ownedByCustomer` indicates whether the recipient is the sender themselves (e.g.
  sending to your own account in another currency).

### Key Takeaways

- Recipient fields are **route-dependent**; always drive them from the **Account
  Requirements** API rather than hard-coding.
- Discover requirements per quote at
  `GET /v1/quotes/{quoteId}/account-requirements`, then render a dynamic form.
- Re-fetch requirements when a field with `refreshRequirementsOnChange` changes.
- Create recipients at `POST /v1/accounts` with the correct `type` and `details`; keep
  the returned `id`.
- List recipients filtered by `currency`, and **update the quote** with the chosen
  recipient before creating the transfer.
