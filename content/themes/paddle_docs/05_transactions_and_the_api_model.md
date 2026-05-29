# Paddle
## 5. Transactions & the API Model

A **transaction** (`txn_`) is the heart of Paddle's financial model. Every payment, invoice, renewal, and one-off charge is represented as a transaction. If you understand the transaction lifecycle and its totals breakdown, you understand how money flows through Paddle.

### What a Transaction Represents

A transaction is a record of **what a customer is being charged for, at what amount, and the current state of that charge**. It links together the customer, address, business, items (prices), and the resulting payment and tax.

Transactions are created in several ways:

- **Automatically** when a customer completes a checkout.
- **Automatically** when a subscription renews.
- **Manually** via the API — for example to bill a customer by invoice (`collection_mode: manual`).

### Transaction Statuses

A transaction moves through a well-defined set of statuses.

| Status               | Meaning                                                   |
|----------------------|-----------------------------------------------------------|
| `draft`              | Created but missing required details; not yet billable.   |
| `ready`              | Fully specified and ready to be billed.                   |
| `billed`            | An invoice has been issued (manual collection).            |
| `paid`               | Payment received (manual collection, fully paid).         |
| `completed`          | Payment captured and the transaction is finalized.        |
| `canceled`           | The transaction was canceled.                             |
| `past_due`           | A manual/invoice transaction is overdue.                  |

`completed` is the status you typically wait for before fulfilling an order.

### Collection Modes

The `collection_mode` determines how the customer pays:

- **`automatic`** — Paddle charges a payment method immediately (standard card/checkout flow).
- **`manual`** — Paddle issues an **invoice** the customer pays via bank transfer or a hosted pay link. Requires a `billing_period` / payment terms and the customer's full name.

### Creating a Transaction via the API

You can create a transaction directly — common for B2B invoicing or programmatic billing. Below is a manual (invoice) transaction:

```bash
curl https://sandbox-api.paddle.com/transactions \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      { "price_id": "pri_01h...", "quantity": 1 }
    ],
    "customer_id": "ctm_01h...",
    "address_id": "add_01h...",
    "business_id": "biz_01h...",
    "collection_mode": "manual",
    "billing_details": {
      "enable_checkout": true,
      "payment_terms": { "interval": "day", "frequency": 30 }
    },
    "custom_data": { "invoice_ref": "INV-2026-0042" }
  }'
```

You can also pass **custom (ad-hoc) items** inline instead of a catalog `price_id`, by supplying a full `price` object — handy for one-off custom amounts.

### The Totals Breakdown

A transaction returns a detailed `details.totals` object. As Merchant of Record, Paddle computes tax and its fee for you. Amounts are strings in the smallest currency unit.

```jsonc
"details": {
  "totals": {
    "subtotal": "2000",     // before tax
    "discount": "0",
    "tax": "400",           // VAT/sales tax Paddle collects
    "total": "2400",        // what the customer pays
    "credit": "0",
    "balance": "0",
    "grand_total": "2400",
    "fee": "120",           // Paddle's fee
    "earnings": "1880",     // what you receive
    "currency_code": "USD"
  }
}
```

This breakdown is the single source of truth for **revenue recognition**: `earnings` is your payout, `tax` is remitted by Paddle, and `fee` is Paddle's cut.

### Reading a Transaction with Related Entities

Use the `include` parameter to pull in related entities and a payment link in one request:

```bash
curl "https://sandbox-api.paddle.com/transactions/txn_01h...?include=customer,address,business" \
  -H "Authorization: Bearer $PADDLE_API_KEY"
```

Supported `include` values for transactions include `customer`, `address`, `business`, `discount`, and `available_payment_methods`.

### Listing and Filtering Transactions

```bash
# All completed transactions for one customer, newest first
curl "https://sandbox-api.paddle.com/transactions?customer_id=ctm_01h...&status=completed&order_by=created_at[DESC]" \
  -H "Authorization: Bearer $PADDLE_API_KEY"
```

Filters include `customer_id`, `subscription_id`, `status`, `collection_mode`, and creation/update date ranges. Pagination follows the cursor pattern in `meta.pagination.next`.

### Invoices and Receipts

For any transaction, you can fetch a hosted **invoice PDF** link:

```bash
curl https://sandbox-api.paddle.com/transactions/txn_01h.../invoice \
  -H "Authorization: Bearer $PADDLE_API_KEY"
```

The response contains a time-limited `url` to the PDF. Because Paddle is the MoR, the invoice shows **Paddle's legal entity** as the seller, with tax correctly itemized.

### Adjustments: Refunds and Credits

You do not modify a completed transaction to refund it. Instead you create an **adjustment** (`adj_`) that references the transaction:

```bash
curl https://sandbox-api.paddle.com/adjustments \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "refund",
    "transaction_id": "txn_01h...",
    "reason": "Customer requested cancellation",
    "items": [
      { "item_id": "txnitm_01h...", "type": "full" }
    ]
  }'
```

`action` can be `refund` (money back to the customer) or `credit` (credit applied to a subscription). Full refunds go through Paddle's review as the MoR.

### Previewing Transactions

Before charging, you can **preview** totals (including tax for a given location) without creating anything, via `POST /transactions/preview`. This is useful to show an accurate price with tax on your own pricing page.

### Key Takeaways

- A **transaction** (`txn_`) records every charge — checkout, renewal, invoice, or one-off.
- Statuses progress through `draft` -> `ready` -> `billed`/`paid` -> **`completed`**; wait for `completed` to fulfill.
- `collection_mode` is `automatic` (instant charge) or `manual` (invoice with payment terms).
- The `details.totals` breakdown gives **subtotal, tax, fee, and earnings** — your revenue source of truth.
- Use `include` to fetch related customer/address/business and fetch the **invoice PDF** via `/invoice`.
- **Refund via adjustments** (`adj_`), not by editing the transaction; preview totals with `/transactions/preview`.
