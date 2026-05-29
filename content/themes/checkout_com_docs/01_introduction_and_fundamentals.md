# Checkout.com
## 1. Introduction & Fundamentals

Checkout.com is a global **payment service provider (PSP)** and acquirer that gives
merchants a single, programmable platform to **accept payments**, **authenticate
cardholders**, **manage the money lifecycle** (capture, refund, void), and **pay out**
funds to cards and bank accounts. Everything is exposed through a single REST API —
the **Unified Payments API** — so the same integration that takes money in can also
send money out.

This knowledge base is a fundamentals-to-production learning path. Read the files in
order; each one builds on the previous.

### What Checkout.com Is

Checkout.com sits between your application and the **card networks** (Visa, Mastercard,
American Express), **alternative payment methods** (APMs such as iDEAL, Klarna, PayPal),
and **digital wallets** (Apple Pay, Google Pay). It acts as both the **gateway** (the
software that routes transactions) and, in many regions, the **acquirer** (the licensed
entity that settles funds into your account).

| Role | What it means |
|------|---------------|
| **Gateway** | Routes and orchestrates transaction requests |
| **Acquirer** | Holds the merchant account, settles funds |
| **Processor** | Communicates with card schemes for auth/clearing |
| **Tokenization provider** | Replaces sensitive card data with safe tokens |

Because Checkout.com can play all of these roles, you integrate once and gain access to
new payment methods and corridors as they are added behind the same API.

### Core Concepts

The platform is organized around a small set of objects. Understanding them up front
makes the rest of the documentation straightforward.

- **Payment** — an object representing a single transaction. Created with `POST /payments`.
  It has an `id` (prefixed `pay_...`), a `status`, and a `source`.
- **Source** — where the money comes from. Common `source.type` values are `token`,
  `network_token`, `id` (a saved payment instrument), or an APM identifier.
- **Token** — a short-lived, single-use representation of card details, generated
  client-side by **Flow** or **Frames** so raw card data never touches your server.
- **Payment Session** — a server-created object that initializes a **Flow** integration
  and describes the payment context (amount, currency, customer).
- **Payment Instrument** — a long-lived, reusable representation of a card or bank
  account, stored in the **Vault** (`src_...`).
- **Event / Webhook** — an asynchronous notification (for example
  `payment_captured`) delivered to your server.
- **Transfer / Payout** — an outbound payment to a card or bank account.

### The Payment Lifecycle

A typical card transaction moves through these states:

```
Authorize  ->  Capture  ->  Settle
   |             |
   |             +--> Refund (full or partial)
   +--> Void (before capture)
```

1. **Authorization** — funds are reserved on the cardholder's account.
2. **Capture** — you claim the authorized funds. Can be automatic or manual.
3. **Settlement** — Checkout.com moves money into your merchant account.
4. **Refund** — return captured funds to the cardholder.
5. **Void** — cancel an authorization before it is captured.

The `status` field on a payment reflects this lifecycle. The most important values are:

| Status | Meaning |
|--------|---------|
| `Pending` | Awaiting an asynchronous step (e.g. 3DS, APM redirect) |
| `Authorized` | Funds reserved, not yet captured |
| `Captured` | Funds claimed |
| `Declined` | Issuer or risk engine refused the payment |
| `Refunded` | Captured funds returned |
| `Voided` | Authorization cancelled |
| `Expired` | Authorization lapsed before capture |

### Integration Options

Checkout.com offers several front-end integration styles. Choose based on your PCI
scope and the level of UI control you need.

| Option | Description | PCI scope |
|--------|-------------|-----------|
| **Flow** | Drop-in, pre-built UI for cards + APMs. Recommended. | SAQ A |
| **Frames** | Hosted iframes for card fields. **Deprecated 30 June 2026.** | SAQ A |
| **Payment Sessions / Payment Setup API** | Server-driven, build your own UI | SAQ A |
| **Direct Payments API with full card data** | Full control | SAQ D |

> **Important:** **Frames** is being deprecated on **30 June 2026**. New integrations
> should use **Flow** and **Payment Sessions**. See file 04 for the migration path.

### A First Glance at a Request

Every server-side call is a REST request authenticated with a bearer token. A minimal
payment request looks like this (full flow is covered in file 03):

```bash
curl https://api.sandbox.checkout.com/payments \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "source": { "type": "token", "token": "tok_xxxxxxxxxxxx" },
    "amount": 2000,
    "currency": "USD",
    "reference": "ORD-1001"
  }'
```

> **Note on amounts:** `amount` is always an integer in the currency's **minor unit**.
> `2000` USD means $20.00. Zero-decimal currencies (e.g. JPY) use the major unit
> directly, and three-decimal currencies (e.g. BHD) use thousandths.

### Who This Is For

This documentation assumes you are a developer or technical architect integrating
payments. You should be comfortable with HTTP, JSON, and running server-side code.
No prior payments experience is required — concepts like authorization, 3DS, and PCI
are explained as they appear.

### Key Takeaways

- Checkout.com is a **Unified Payments API** covering acceptance, authentication,
  money management, and payouts through one integration.
- The central objects are **Payment**, **Source**, **Token**, **Payment Session**,
  **Payment Instrument**, **Event**, and **Transfer**.
- The lifecycle is **authorize -> capture -> settle**, with **void** and **refund**
  branches; the `status` field tracks position in that lifecycle.
- Prefer **Flow** for front-end collection; **Frames is deprecated 30 June 2026**.
- Amounts are integers in the currency's **minor unit**.
