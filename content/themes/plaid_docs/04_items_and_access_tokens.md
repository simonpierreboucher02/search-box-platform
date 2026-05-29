# Plaid
## 4. Items & Access Tokens

An **Item** is the central object in Plaid: it represents a single user's login at a single financial institution. Once you have exchanged a `public_token` for an `access_token`, you own an Item and can manage its full lifecycle. This chapter covers reading Item state, managing accounts within it, refreshing connections, rotating tokens, and removing Items.

### What Exactly Is an Item?

An Item bundles together:

- The **institution** the user logged into (`institution_id`).
- One or more **accounts** (checking, savings, credit card, brokerage).
- The set of **products** enabled and **consented** scopes.
- The **status** of the connection and any error state.

One user with accounts at two banks has **two** Items. One Item can contain many accounts, each addressed by its own `account_id`.

### Inspecting an Item

Use `/item/get` to read an Item's metadata and current health:

```bash
curl -X POST https://sandbox.plaid.com/item/get \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "access_token": "access-sandbox-de3ce8ef..."
  }'
```

Response (abridged):

```json
{
  "item": {
    "item_id": "M5eVJqLnv3tbzdngLDp9FL5OlDNxlNhlE55op",
    "institution_id": "ins_109508",
    "webhook": "https://api.myapp.com/plaid/webhook",
    "available_products": ["balance", "identity"],
    "billed_products": ["auth", "transactions"],
    "consented_products": ["auth", "transactions"],
    "error": null,
    "update_type": "background"
  },
  "status": {
    "transactions": { "last_successful_update": "2026-05-29T12:00:00Z" },
    "last_webhook": { "sent_at": "2026-05-29T12:01:00Z", "code_sent": "SYNC_UPDATES_AVAILABLE" }
  },
  "request_id": "..."
}
```

Note the distinction between `available_products` (could be enabled), `billed_products` (currently billed), and `consented_products` (the user agreed to). The `error` field is `null` on a healthy Item.

### Listing Accounts in an Item

`/accounts/get` returns every account under the Item:

```bash
curl -X POST https://sandbox.plaid.com/accounts/get \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "access_token": "access-sandbox-de3ce8ef..."
  }'
```

```json
{
  "accounts": [
    {
      "account_id": "BxBXxLj1m4HMXBm9WZZmCWVbPjX16EHwv99vp",
      "name": "Plaid Checking",
      "official_name": "Plaid Gold Standard 0% Interest Checking",
      "type": "depository",
      "subtype": "checking",
      "mask": "0000",
      "balances": { "available": 100.0, "current": 110.0, "iso_currency_code": "USD" }
    }
  ],
  "item": { "item_id": "M5eVJq..." }
}
```

The `account_id` is what you pass to product calls when you want to scope a request to one account.

### The access_token Lifecycle

An `access_token` **does not expire**, but it can fall into an error state requiring user action:

| Item error code | Meaning | Resolution |
|-----------------|---------|------------|
| `ITEM_LOGIN_REQUIRED` | Credentials changed or consent expired. | Launch Link in **update mode**. |
| `PENDING_EXPIRATION` | Consent will expire soon (e.g. EU rules). | Prompt re-consent via update mode. |
| `INSTITUTION_DOWN` / `INSTITUTION_NO_LONGER_SUPPORTED` | Provider-side outage or removal. | Retry later or inform the user. |

You learn about these states either by polling `/item/get` or, preferably, via the **ITEM webhook** `ERROR` events (chapter 8).

### Rotating an access_token

If you suspect a token is compromised, invalidate it and get a fresh one for the same Item without re-linking:

```bash
curl -X POST https://sandbox.plaid.com/item/access_token/invalidate \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "access_token": "access-sandbox-de3ce8ef..."
  }'
```

The response returns a brand-new `access_token`; the old one stops working immediately. Update your stored value atomically.

### Adding Products to an Existing Item

If you initialized an Item with only `transactions` and later need `auth`, some products can be added on the fly. Calling the product endpoint may suffice for "additive" products, or you can explicitly opt in:

```bash
curl -X POST https://sandbox.plaid.com/item/products/add \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "access_token": "access-sandbox-de3ce8ef...",
    "products": ["identity"]
  }'
```

Products that require additional user consent may instead require a new Link session in update mode.

### Removing an Item

When a user disconnects a bank or deletes their account, remove the Item. This stops billing and revokes Plaid's access:

```bash
curl -X POST https://sandbox.plaid.com/item/remove \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "access_token": "access-sandbox-de3ce8ef..."
  }'
```

After removal the `access_token` is permanently invalidated. Delete your stored copy. Removing Items promptly is both a privacy best practice and a cost control.

### Mapping Items in Your Database

A clean schema keeps Item management sane:

```sql
CREATE TABLE plaid_items (
  id              UUID PRIMARY KEY,
  user_id         UUID NOT NULL REFERENCES users(id),
  item_id         TEXT NOT NULL UNIQUE,
  access_token    TEXT NOT NULL,          -- store ENCRYPTED
  institution_id  TEXT,
  transactions_cursor TEXT,               -- see chapter 6
  status          TEXT DEFAULT 'good',
  created_at      TIMESTAMPTZ DEFAULT now()
);
```

Index on `item_id` so incoming webhooks (which carry `item_id`, not `access_token`) resolve quickly.

### Key Takeaways

- An **Item** = one user's login at one institution, containing one or more **accounts**.
- `/item/get` exposes health, products, and error state; `/accounts/get` lists accounts and balances.
- An `access_token` never expires but can hit error states like `ITEM_LOGIN_REQUIRED`, fixed via **update mode**.
- Rotate tokens with `/item/access_token/invalidate`; add products with `/item/products/add`.
- Always call `/item/remove` when a user disconnects, and store `access_token` encrypted, indexed by `item_id`.
