# Paddle
## 1. Introduction & Fundamentals: The Merchant of Record Model

Paddle is a **payments and billing platform** built specifically for software and SaaS companies. Unlike a traditional payment gateway, Paddle operates as a **Merchant of Record (MoR)**. This single distinction shapes everything about how you integrate, what you are responsible for, and what Paddle handles on your behalf.

This guide covers **Paddle Billing**, the current generation of the platform (the successor to the legacy "Paddle Classic" product). All API references, IDs, and endpoints in this knowledge base refer to Paddle Billing.

### What is a Merchant of Record?

A **Merchant of Record** is the legal entity that sells a product to the end customer and is responsible for the financial and legal aspects of that sale. When you sell through Paddle, **Paddle is the seller of record on the transaction**, not you.

This means Paddle takes on:

- **Payment processing** across cards, PayPal, Apple Pay, Google Pay, and local methods.
- **Sales tax, VAT, and GST** calculation, collection, and remittance worldwide.
- **Tax registration and filing** in 100+ jurisdictions.
- **Fraud prevention and chargeback handling.**
- **Customer invoicing** with Paddle's legal entity details.
- **Compliance liability** for tax errors and penalties.

You, the software vendor, remain the owner of the product, the customer relationship, and the data. Paddle is your reseller and handles the commercial plumbing.

### MoR vs. Payment Gateway

The difference is fundamental. A payment gateway (such as a raw card processor) only moves money. With a gateway, **you** are the merchant of record and you must register for tax, calculate it, file returns, and absorb compliance risk in every country where you have customers.

| Responsibility            | Payment Gateway        | Paddle (MoR)        |
|---------------------------|------------------------|---------------------|
| Move money                | You configure          | Paddle              |
| Calculate sales tax/VAT   | You / a tax engine     | Paddle              |
| Register for tax abroad   | You                    | Paddle              |
| File and remit tax        | You                    | Paddle              |
| Tax compliance liability  | You                    | Paddle              |
| Chargeback disputes       | You                    | Paddle              |
| Invoicing entity          | Your company           | Paddle              |
| Payout to you             | Per transaction        | Consolidated payout |

The trade-off: Paddle's fees are higher than a bare gateway because they bundle tax compliance, fraud, and global payment methods into one rate. For most SaaS businesses selling internationally, this removes an enormous operational burden.

### Core Building Blocks

Everything in Paddle Billing is an **entity** with a prefixed, immutable ID. Recognizing the prefixes makes the API self-documenting.

| Entity        | ID Prefix   | Description                                            |
|---------------|-------------|-------------------------------------------------------|
| Product       | `pro_`      | A thing you sell (a SaaS plan, an add-on, an e-book). |
| Price         | `pri_`      | A specific amount + billing cycle for a product.      |
| Customer      | `ctm_`      | A person or business that buys.                       |
| Address       | `add_`      | Billing address for a customer.                       |
| Business      | `biz_`      | Company details for B2B billing.                      |
| Transaction   | `txn_`      | A single payment or invoice.                          |
| Subscription  | `sub_`      | A recurring billing relationship.                     |
| Adjustment    | `adj_`      | A refund or credit against a transaction.             |
| Notification  | `ntf_`      | A delivered webhook event.                            |

### The Typical Integration Flow

A standard Paddle Billing integration follows this lifecycle:

```text
1. Catalog      ->  Create products (pro_) and prices (pri_)
2. Checkout     ->  Customer pays via Paddle.js overlay/inline checkout
3. Transaction  ->  Paddle creates a txn_ (and a sub_ if recurring)
4. Webhook      ->  Paddle notifies your backend (transaction.completed,
                    subscription.created, etc.)
5. Fulfillment  ->  Your backend grants access / provisions the account
6. Lifecycle    ->  Renewals, upgrades, cancellations via API + webhooks
```

The golden rule: **the checkout happens on the client, but provisioning happens on your backend in response to webhooks.** Never grant access purely on a client-side success callback.

### Two Worlds: Catalog vs. Custom Items

Paddle supports two ways to define what a customer pays for:

- **Catalog items** — Products and prices you create ahead of time in the dashboard or API. You pass the `price_id` to checkout. Best for stable, repeatable pricing.
- **Custom (ad-hoc) items** — Prices defined inline at checkout/transaction time without saving them to the catalog. Useful for one-off custom quotes or dynamic pricing.

### Environments

Paddle provides two fully separate environments:

| Environment | API base URL                     | Token / key markers        |
|-------------|----------------------------------|----------------------------|
| Sandbox     | `https://sandbox-api.paddle.com` | tokens `test_`, keys `sdbx_` |
| Live        | `https://api.paddle.com`         | tokens `live_`, keys `live_` |

Sandbox uses a **separate dashboard** at `sandbox-vendors.paddle.com` with its own data, keys, and tokens. Credentials are **not** interchangeable; using a sandbox key against the live API returns a forbidden error. Always build and test against sandbox first.

### Paddle Billing vs. Paddle Classic

If you find older tutorials online, be careful: they may describe **Paddle Classic**, the previous generation. Paddle Billing is a ground-up redesign with a different, fully RESTful API and a different data model. Key differences:

| Aspect              | Paddle Classic (legacy)        | Paddle Billing (current)        |
|---------------------|--------------------------------|---------------------------------|
| API style           | Form-encoded, mixed verbs      | RESTful JSON, prefixed IDs      |
| Catalog             | Plans + one-off products       | Products + flexible prices      |
| Checkout library    | Older Paddle.js                | **Paddle.js v2**                |
| Webhooks            | Public-key (RSA) verification  | **HMAC-SHA256** `Paddle-Signature` |
| Subscriptions       | Plan-centric                   | Item/price-centric, prorated    |

New integrations should always use **Paddle Billing**. Everything in this knowledge base targets Billing.

### A Note on the API Surface

The Paddle Billing API is organized around the entities listed above. Every list endpoint returns a `data` array plus a `meta` block with a `request_id` (quote this to support) and cursor `pagination`. Reads support an `include` parameter to embed related entities in one round trip. Writes accept an `Idempotency-Key` for safe retries. These conventions are uniform across products, prices, customers, transactions, and subscriptions, so once you learn one resource the rest feel familiar.

### When Paddle Is (and Isn't) a Fit

Paddle is an excellent fit when you:

- Sell **digital products or SaaS** (Paddle does not handle physical goods).
- Sell **internationally** and want to offload global tax compliance.
- Want a single consolidated platform for checkout, billing, and invoicing.

Paddle is **not** designed for:

- Physical goods, marketplaces with third-party sellers, or regulated financial products.
- Use cases where you legally must be the merchant of record yourself.

### Key Takeaways

- Paddle is a **Merchant of Record**, meaning it is the legal seller and assumes payment, tax, and compliance responsibility.
- This knowledge base covers **Paddle Billing**, the current platform generation.
- Everything is an **entity with a prefixed ID** (`pro_`, `pri_`, `txn_`, `sub_`, `ctm_`).
- The integration flow is: **catalog -> checkout -> transaction -> webhook -> fulfillment -> lifecycle**.
- Checkout runs client-side, but **provisioning must be driven by backend webhooks**.
- Build in **sandbox** (`sandbox-api.paddle.com`) before going live (`api.paddle.com`); credentials are environment-specific.
