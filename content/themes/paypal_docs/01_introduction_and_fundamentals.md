# PayPal
## 1. Introduction and Fundamentals

The **PayPal Developer Platform** lets you accept payments, manage recurring
billing, send mass payouts, and automate money movement through a set of modern
**REST APIs**. This guide is a fundamentals-to-production learning path for the
current PayPal REST stack used in 2026, centered on **Orders v2**, the
**JavaScript SDK**, **Subscriptions**, **Payouts**, and **Webhooks**.

### What PayPal Offers Developers

PayPal exposes several product families. The ones covered in this knowledge base
are the publicly documented REST APIs.

| Product | Primary API | Use case |
|---------|-------------|----------|
| **Checkout** | Orders v2 (`/v2/checkout/orders`) | One-time purchases, PayPal/Venmo/card |
| **Payments** | Payments v2 (`/v2/payments`) | Authorize, capture, refund |
| **Subscriptions** | Subscriptions v1 (`/v1/billing`) | Recurring billing & plans |
| **Catalog Products** | Catalog v1 (`/v1/catalogs/products`) | Goods/services for plans |
| **Payouts** | Payouts v1 (`/v1/payments/payouts`) | Send money to many recipients |
| **Webhooks** | Webhooks v1 (`/v1/notifications`) | Async event delivery |
| **Identity / OAuth2** | OAuth2 v1 (`/v1/oauth2/token`) | Access tokens |

### Core Concepts

- **Buyer (payer)**: the person paying. They approve a payment in a PayPal
  window or pay directly with a card.
- **Merchant**: your business account that receives the funds.
- **Order**: a container that describes what the buyer is purchasing. It has a
  lifecycle: `CREATED` → `APPROVED` → `COMPLETED`.
- **Capture**: the act of moving approved funds into the merchant account.
- **Intent**: either `CAPTURE` (charge immediately) or `AUTHORIZE` (hold funds
  to capture later, up to 29 days).

### The Two Environments

PayPal provides two completely isolated environments. They use different base
URLs and different credentials.

| Environment | REST base URL | Purpose |
|-------------|---------------|---------|
| **Sandbox** | `https://api-m.sandbox.paypal.com` | Testing with fake money |
| **Live (Production)** | `https://api-m.paypal.com` | Real transactions |

> The `api-m` host is the modern, performance-optimized API gateway. Older docs
> may reference `api.paypal.com`; prefer `api-m.paypal.com` for new work.

### How a Typical Payment Flows

A standard PayPal Checkout integration follows this sequence. Notice that the
**create** and **capture** steps happen on your server, while approval happens
in the buyer's browser.

```
Buyer's browser            Your server               PayPal
     |                          |                       |
     |-- click PayPal button -->|                       |
     |                          |-- POST create order ->|
     |                          |<-- order id ----------|
     |<-- order id -------------|                       |
     |-- approve in popup --------------------------->  |
     |<-- onApprove fires ------|                       |
     |-- capture(orderId) ----->|                       |
     |                          |-- POST capture ------>|
     |                          |<-- COMPLETED ---------|
     |<-- success --------------|                       |
```

This **server-side create + server-side capture** pattern is the recommended,
secure baseline. The browser never sees your secret credentials; it only handles
the order ID and the approval UI.

### REST Conventions You Will See Everywhere

PayPal REST APIs are consistent in how they behave:

- **Authentication**: every call carries `Authorization: Bearer <access_token>`.
- **JSON**: requests and responses use `Content-Type: application/json`.
- **HATEOAS links**: many responses include a `links` array with `rel` values
  such as `approve`, `self`, and `capture` so you can discover next actions.
- **Idempotency**: POST calls accept a `PayPal-Request-Id` header to make retries
  safe.
- **Representation**: send `Prefer: return=representation` to get the full
  resource instead of a minimal response.

Example of HATEOAS links returned when an order is created:

```json
{
  "id": "5O190127TN364715T",
  "status": "CREATED",
  "links": [
    { "href": "https://api-m.sandbox.paypal.com/v2/checkout/orders/5O190127TN364715T", "rel": "self", "method": "GET" },
    { "href": "https://www.sandbox.paypal.com/checkoutnow?token=5O190127TN364715T", "rel": "approve", "method": "GET" },
    { "href": "https://api-m.sandbox.paypal.com/v2/checkout/orders/5O190127TN364715T/capture", "rel": "capture", "method": "POST" }
  ]
}
```

### Money Representation

PayPal always represents amounts as an object with a **currency code** and a
**string value**. Never use floats for the value.

```json
{
  "currency_code": "USD",
  "value": "100.00"
}
```

The value string must respect the currency's decimal rules (for example, USD
uses two decimals, JPY uses zero).

### What You Need to Get Started

1. A **PayPal Business account** (or a sandbox business account).
2. A **REST app** in the developer dashboard, which gives you a **client ID** and
   a **client secret**.
3. A server capable of making outbound HTTPS calls and holding secrets.
4. (For Checkout) a web page able to load the JavaScript SDK.

### Key Takeaways

- The modern PayPal stack is built on **REST APIs** with **Orders v2** at the
  center of checkout.
- There are two isolated environments: **sandbox** (`api-m.sandbox.paypal.com`)
  and **live** (`api-m.paypal.com`).
- Orders move through `CREATED → APPROVED → COMPLETED`, with **intent** of
  `CAPTURE` or `AUTHORIZE`.
- The recommended flow is **server-side create + server-side capture**, keeping
  secrets off the browser.
- Responses use **HATEOAS links**, amounts are **currency + string value**, and
  POSTs support **idempotency** via `PayPal-Request-Id`.
