# Square
## 6. Customers and Cards on File

The **Customers API** manages a seller's customer directory — profiles with contact details, addresses, and custom attributes — while the **Cards API** securely stores reusable cards on file. Together they enable repeat purchases, faster checkout, and recurring billing without ever handling raw card data on your server.

> Important: storing cards via the **Customers API** card endpoints is **deprecated**. Use the dedicated **Cards API** (`/v2/cards`) for all card-on-file functionality.

### Creating a Customer

A customer profile is keyed by a Square-generated `id`. Most fields are optional, but supplying an email or phone improves matching and dedup.

```bash
curl https://connect.squareup.com/v2/customers \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "idempotency_key": "cust-001",
    "given_name": "Ada",
    "family_name": "Lovelace",
    "email_address": "ada@example.com",
    "phone_number": "+15551234567",
    "reference_id": "user-42"
  }'
```

The response includes the new `customer.id`, which you persist alongside your own user record.

### Retrieving, Updating, and Searching

```bash
# Retrieve
curl https://connect.squareup.com/v2/customers/CUSTOMER_ID \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'

# Search by email
curl https://connect.squareup.com/v2/customers/search \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "query": {
      "filter": { "email_address": { "exact": "ada@example.com" } }
    }
  }'
```

Updates are sparse — send only the fields you want to change. To clear a field, send it with an empty value. Customer search supports filters on email, phone, reference ID, creation/update time, and sorting.

### Storing a Card on File

Storing a card is a two-step dance between the browser and your server:

1. **Browser** — use the Web Payments SDK with `intent: "STORE"` (Chapter 4) to produce a payment token, optionally with buyer verification.
2. **Server** — call **CreateCard** with that token and the `customer_id`.

```bash
curl https://connect.squareup.com/v2/cards \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "idempotency_key": "card-001",
    "source_id": "cnon:TOKEN_FROM_WEB_SDK",
    "card": {
      "customer_id": "CUSTOMER_ID",
      "cardholder_name": "Ada Lovelace",
      "billing_address": {
        "address_line_1": "1 Analytical Way",
        "locality": "London",
        "country": "GB"
      }
    }
  }'
```

The response returns a permanent **card-on-file ID** (e.g. `ccof:...`) plus non-sensitive metadata: brand, `last_4`, `exp_month`, `exp_year`, and `enabled`.

### Charging a Stored Card

To charge a stored card, pass its ID as the `source_id` in CreatePayment, along with the owning `customer_id`:

```bash
curl https://connect.squareup.com/v2/payments \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "idempotency_key": "pay-cof-001",
    "source_id": "ccof:STORED_CARD_ID",
    "customer_id": "CUSTOMER_ID",
    "amount_money": { "amount": 1999, "currency": "USD" },
    "location_id": "LOCATION_ID"
  }'
```

### Managing Stored Cards

The Cards API gives you read and lifecycle operations (cards cannot be edited — disable and re-add to change one):

| Operation | Endpoint |
|-----------|----------|
| List a customer's cards | `GET /v2/cards?customer_id=...` |
| Retrieve one card | `GET /v2/cards/{card_id}` |
| Disable a card | `POST /v2/cards/{card_id}/disable` |

```bash
curl https://connect.squareup.com/v2/cards/CARD_ID/disable \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'
```

A disabled card can no longer be charged but remains visible for record-keeping.

### Security Benefits of the Cards API

The Cards API provides meaningful protections beyond convenience:

- **Network tokenization** — cards are stored as network tokens for faster, more secure, lower-fraud transactions.
- **Card-on-file updates** — Square automatically refreshes stored card data when issuing banks report expirations or reissues, reducing involuntary declines.
- **SCA integration** — buyer verification (3DS) flows are supported during storage so the card is ready for compliant future charges.

### Shared vs On-File Cards

A standard card on file belongs to one seller. For multi-party scenarios, Square also supports **shared cards on file**, where a card stored by one application can be used by another with the buyer's consent. Most integrations use the standard single-seller pattern.

### Linking to Your Data Model

A clean pattern:

```text
your_user.id  ->  square_customer_id  ->  [ ccof:card_1, ccof:card_2 ]
```

Store the `square_customer_id` once and reference card IDs for repeat purchases. Never store PANs yourself.

### Key Takeaways

- The **Customers API** holds profiles; the **Cards API** (`/v2/cards`) stores cards — the old **Customers card endpoints are deprecated**.
- Storing a card is two steps: tokenize in the browser with `intent: "STORE"`, then **CreateCard** server-side with the token and `customer_id`.
- Charge a stored card by passing its `ccof:` ID as `source_id` together with `customer_id`.
- Cards are immutable: **disable** and re-add rather than edit.
- Cards-on-file gain **network tokenization**, **automatic card updates**, and **SCA** support — never store raw PANs yourself.
