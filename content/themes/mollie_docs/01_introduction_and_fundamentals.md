# Mollie
## 1. Introduction & Fundamentals

Mollie is a European **Payment Service Provider (PSP)** that lets businesses
accept online payments through a single, developer-friendly REST API. Founded
in Amsterdam, Mollie is best known for first-class support of European local
payment methods such as **iDEAL** (Netherlands), **Bancontact** (Belgium) and
**SEPA Direct Debit**, alongside global methods like cards, PayPal, Apple Pay
and Google Pay.

This knowledge base is a fundamentals-to-production learning path. By the end
you will be able to create payments, accept them through Mollie's hosted
checkout, handle webhooks reliably, set up recurring billing, process refunds,
and run a platform integration with Mollie Connect.

### Why Mollie

- **One integration, many methods.** Activate payment methods from your
  dashboard without changing code.
- **Hosted checkout.** Mollie hosts the payment page, so you offload most PCI
  scope and the complexity of bank redirects.
- **Transparent pricing.** Per-transaction fees (for example a flat fee for
  iDEAL) rather than long contracts.
- **European focus.** Deep coverage of EU local methods and currencies, plus
  strong support for **SCA / PSD2** (Strong Customer Authentication).

### Core concepts

The Mollie API is organised around a small set of resources. Understanding
these up front makes the rest of the documentation easier to follow.

| Resource | Purpose |
|----------|---------|
| **Payment** | A single charge. The central object of the API. |
| **Method** | A payment method (iDEAL, card, PayPal, etc.). |
| **Customer** | A stored customer used for recurring payments. |
| **Mandate** | Authorization to charge a customer repeatedly. |
| **Subscription** | Recurring payments on a schedule. |
| **Refund** | Returning funds for a payment. |
| **Capture** | Settling an authorized (reserved) payment. |
| **Chargeback** | A consumer-initiated dispute. |
| **Settlement** | A payout of collected funds to your bank account. |
| **Profile** | A website profile; identifies which storefront a payment belongs to. |

### The REST API

Mollie exposes a JSON REST API. The current generation is **API v2**, with the
base URL:

```
https://api.mollie.com/v2/
```

All requests are authenticated with a **Bearer token** (your API key) in the
`Authorization` header, and all responses are JSON. The API follows
**HATEOAS** principles: most responses include a `_links` object pointing to
related resources and actions (for example the hosted checkout URL).

```bash
curl -X GET https://api.mollie.com/v2/methods \
  -H "Authorization: Bearer test_YourTestApiKey"
```

### The simplest payment flow

In its simplest form, accepting a payment is **three steps**:

1. **Create a payment** with the Payments API (amount, description,
   `redirectUrl`, `webhookUrl`).
2. **Redirect the customer** to the hosted checkout URL returned in
   `_links.checkout`.
3. **Process the webhook** Mollie calls when the payment reaches a final
   status, then fetch the payment to confirm and fulfil the order.

```
Your server          Mollie API           Customer            Bank/Method
    |  create payment    |                    |                     |
    |------------------->|                    |                     |
    |  id + checkout URL |                    |                     |
    |<-------------------|                    |                     |
    |  redirect (303)    |                    |                     |
    |------------------------------------------>                    |
    |                    |   hosted checkout  |--- authorise ------>|
    |                    |<-- status update --|<--- result ---------|
    |  webhook (payment id)                   |                     |
    |<-------------------|                    |                     |
    |  GET payment -> "paid" -> fulfil order  |                     |
```

> **Important.** Never fulfil an order based purely on the redirect back to
> your site. The customer might close the browser before returning. The
> **webhook is the source of truth**; the redirect is only for user
> experience.

### Payments API vs Orders API

Historically Mollie offered two ways to take money: the **Payments API** and
the **Orders API**. As of 2026, **Mollie no longer recommends the Orders API**
for new integrations and advises using the Payments API instead. The Payments
API now supports order line items (`lines`) directly, which were previously the
main reason to reach for the Orders API.

The Orders API remains relevant only for a few legacy "pay later" and voucher
flows; see file 05 for details.

### Official SDKs

Mollie maintains official client libraries so you rarely call the raw HTTP API:

| Language | Package |
|----------|---------|
| PHP | `mollie/mollie-api-php` |
| Node.js / TypeScript | `@mollie/api-client` |
| Python | `mollie-api-python` |
| Ruby | `mollie-api-ruby` |

```bash
# Node.js
npm install @mollie/api-client

# PHP
composer require mollie/mollie-api-php
```

### What you will build through this guide

- A working hosted-checkout integration (files 02-04)
- Order line items and the legacy Orders API (file 05)
- Recurring billing and subscriptions (file 06)
- Reliable webhook handling (file 07)
- Refunds, captures and chargeback handling (file 08)
- A multi-merchant platform with Mollie Connect (file 09)
- A production-hardened deployment (file 10)

### Key Takeaways

- Mollie is a European PSP with a single REST API (**v2**, base
  `https://api.mollie.com/v2/`) and a **hosted checkout**.
- The flow is **create payment -> redirect to checkout -> handle webhook**.
- The **webhook**, not the redirect, is the source of truth for payment status.
- Resources are linked via `_links` (HATEOAS); auth is a **Bearer API key**.
- Prefer the **Payments API** over the deprecated Orders API for new builds.
- Use the official SDKs (PHP, Node, Python, Ruby) rather than raw HTTP.
