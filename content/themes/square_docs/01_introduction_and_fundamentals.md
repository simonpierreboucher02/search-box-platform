# Square
## 1. Introduction and Fundamentals

The **Square Developer Platform** is a suite of REST APIs and client SDKs that lets you accept payments, manage orders and catalogs, store customer data, run subscriptions, and integrate deeply with Square's commerce ecosystem. Whether you are building an online store, a custom point-of-sale, a marketplace, or a SaaS that acts on behalf of many sellers, Square exposes the same primitives that power its own products.

This knowledge base walks you from fundamentals to a production-ready integration. This first chapter establishes the mental model, vocabulary, and request conventions you will reuse in every later chapter.

### What You Can Build

Square groups its capabilities into a small set of cohesive APIs. The most commonly used ones are:

| API | Purpose |
|-----|---------|
| **Payments API** | Charge a payment token, refund, list, and cancel payments |
| **Web Payments SDK** | Browser-side, PCI-friendly card and digital-wallet entry that returns a payment token |
| **Orders API** | Model carts/orders with line items, taxes, discounts, and fulfillment |
| **Catalog API** | Items, variations, categories, modifiers, taxes, and discounts |
| **Customers API** | Customer profiles and directory management |
| **Cards API** | Store cards on file (replaces the deprecated Customers card endpoints) |
| **Subscriptions API** | Recurring billing built on Catalog plans, Orders, and Invoices |
| **Invoices API** | Send and collect itemized invoices |
| **OAuth API** | Authorize your app to act on behalf of other Square sellers |
| **Webhooks** | Receive server-to-server event notifications |

### Core Concepts

A few terms appear throughout the platform:

- **Merchant / Seller** — the Square account that owns the money and the data. Your app either *is* the seller (single-account) or acts on behalf of sellers via **OAuth**.
- **Location** — every Square account has one or more `location_id` values. Payments, orders, and inventory are scoped to a location. You will almost always need a location ID.
- **Access token** — the bearer credential sent on every request. Sandbox and production tokens are distinct.
- **Payment token (a.k.a. nonce)** — a one-time, short-lived token produced by the Web Payments SDK that represents card data without exposing it to your server.
- **Idempotency key** — a unique string you attach to write operations so retries never double-charge.
- **Money object** — amounts are always integers in the smallest currency unit (cents), paired with a currency code.

### The Money Object

Square never uses floating-point amounts. A `$12.50` USD charge is expressed as:

```json
{
  "amount": 1250,
  "currency": "USD"
}
```

This avoids rounding errors. `amount` is a 64-bit integer; for zero-decimal currencies like JPY the integer *is* the whole-unit amount.

### Request Anatomy

Every Square REST call shares the same shape. Here is a minimal authenticated request that lists your locations:

```bash
curl https://connect.squareup.com/v2/locations \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json'
```

Three headers matter on nearly every call:

| Header | Why it matters |
|--------|----------------|
| `Authorization: Bearer ...` | Your sandbox or production access token |
| `Square-Version` | Pins the **API version** (date-based) so behavior stays stable |
| `Content-Type: application/json` | Required for any request with a body |

### API Versioning

Square uses **date-based versioning**. The `Square-Version` header (for example `2026-01-22`) locks your integration to a snapshot of API behavior. If you omit the header, the version defaults to whatever was assigned to your application in the Developer Console. **Always set it explicitly** so an upstream change never silently alters responses. When you are ready to adopt a newer version, bump the header in a non-production environment and retest.

### Environments

| Environment | Base URL | Token source |
|-------------|----------|--------------|
| **Sandbox** | `https://connect.squareupsandbox.com` | Sandbox access token (Developer Console) |
| **Production** | `https://connect.squareup.com` | Production access token / OAuth token |

Sandbox is a fully isolated copy of the API with **test cards**, fake balances, and no real money movement. Build and test everything in Sandbox first.

### A First End-to-End Flow

The canonical "take an online payment" flow ties several APIs together:

1. The **browser** loads the **Web Payments SDK**, renders a card form, and calls `tokenize()` to get a **payment token**.
2. The browser POSTs that token to **your server**.
3. Your server calls **CreatePayment** with the token, an **idempotency key**, an **amount**, and a **location ID**.
4. Square returns a `Payment` object with a status of `COMPLETED` (or `APPROVED` if you delayed capture).
5. A **webhook** (`payment.updated`) confirms the final state asynchronously.

Every chapter that follows expands one of these steps.

### Choosing an SDK

You can call the raw REST API with `curl` or any HTTP client, but Square publishes idiomatic SDKs that handle auth, retries, and typed models:

- **Node.js / TypeScript** — `square` (npm)
- **Python** — `squareup` (PyPI)
- **Java**, **.NET**, **PHP**, **Ruby**, **Go**

A minimal Node client:

```js
import { SquareClient, SquareEnvironment } from "square";

const client = new SquareClient({
  token: process.env.SQUARE_ACCESS_TOKEN,
  environment: SquareEnvironment.Sandbox,
});

const { locations } = await client.locations.list();
console.log(locations);
```

### Rate Limits and Errors

Square returns standard HTTP status codes. A `429` means you are being rate-limited and should back off; `4xx` errors carry a machine-readable `errors` array:

```json
{
  "errors": [
    {
      "category": "INVALID_REQUEST_ERROR",
      "code": "MISSING_REQUIRED_PARAMETER",
      "detail": "Missing required parameter.",
      "field": "amount_money"
    }
  ]
}
```

Always read `category` and `code` rather than parsing the human `detail` string.

### Key Takeaways

- Square is a family of REST APIs plus client SDKs; you compose them for payments, commerce, and recurring billing.
- Amounts are always **integer minor units** inside a **Money object** with a currency code.
- Send `Authorization`, `Square-Version`, and `Content-Type` on essentially every request, and pin the **date-based API version** explicitly.
- **Sandbox** and **production** are separate environments with separate base URLs and tokens.
- The classic online-payment flow is: Web Payments SDK token to your server to CreatePayment, confirmed by a webhook.
- Read errors from the structured `errors[]` array, and respect `429` rate limits with backoff.
