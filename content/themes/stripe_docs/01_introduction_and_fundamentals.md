# Stripe
## 1. Introduction and Fundamentals

Stripe is a **payments platform** and a suite of programmable financial APIs that lets businesses accept payments, run subscriptions, manage marketplaces, and move money online. Instead of integrating directly with banks, card networks, and acquirers, you talk to a single, consistent **REST API** and let Stripe handle the underlying complexity of processing, compliance, and settlement.

This knowledge base is a fundamentals-to-production learning path. This first chapter sets the mental model you will reuse in every later chapter.

### Why Stripe Exists

Accepting card payments traditionally required a merchant account, a payment gateway, an acquiring bank relationship, and a heavy **PCI DSS** burden. Stripe collapses all of that into developer-friendly APIs and prebuilt UI components. The core promises are:

- **Developer-first**: clean REST endpoints, idempotent requests, official SDKs, great docs.
- **Card-data offload**: card details go straight to Stripe via tokenization, so most integrations qualify for the simplest PCI questionnaire (**SAQ A**).
- **Global reach**: 135+ currencies and dozens of local payment methods from one integration.
- **Composable products**: Payments, Billing, Connect, Radar, Tax, Issuing, Terminal, and more share the same object model.

### The Stripe Product Family

| Product | What it does |
|---------|--------------|
| **Payments** | One-time online payments (Payment Intents, Payment Element, Checkout) |
| **Billing** | Recurring subscriptions, invoices, usage-based and metered pricing |
| **Connect** | Marketplaces and platforms that route money to multiple parties |
| **Radar** | Machine-learning fraud detection and rules |
| **Tax** | Automatic sales tax / VAT / GST calculation and collection |
| **Checkout** | Stripe-hosted, conversion-optimized payment page |
| **Issuing** | Create and manage physical/virtual cards |
| **Terminal** | In-person (card-present) payments |

This series focuses on **Payments, Billing, Connect, webhooks, and security**.

### The Core Mental Model

Everything in Stripe is an **object** addressed by a unique ID with a type prefix. You create, retrieve, update, and list objects over HTTPS. Common objects:

| Object | ID prefix | Role |
|--------|-----------|------|
| Customer | `cus_` | A buyer you can charge repeatedly |
| PaymentMethod | `pm_` | A card, wallet, or bank account |
| PaymentIntent | `pi_` | The lifecycle of collecting one payment |
| Charge | `ch_` | A single attempt to move money |
| Invoice | `in_` | An itemized bill |
| Subscription | `sub_` | A recurring billing relationship |
| Event | `evt_` | A record of something that happened |

### Test Mode vs Live Mode

Every Stripe account has two fully isolated environments: a **sandbox / test mode** and **live mode**. They have separate API keys, separate data, and separate dashboards. Test mode uses **test cards** (for example `4242 4242 4242 4242`) and never moves real money. Always build and verify in test mode first.

### Your First API Request

The simplest way to confirm your credentials work is a single `curl`. Stripe authenticates with your **secret API key** sent as the HTTP Basic Auth username (no password).

```bash
curl https://api.stripe.com/v1/customers \
  -u "sk_test_REPLACE_WITH_YOUR_KEY:" \
  -d "email=jenny.rosen@example.com" \
  -d "name=Jenny Rosen"
```

The same call in **Node.js** using the official SDK:

```js
const Stripe = require('stripe');
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const customer = await stripe.customers.create({
  email: 'jenny.rosen@example.com',
  name: 'Jenny Rosen',
});
console.log(customer.id); // cus_...
```

And in **Python**:

```python
import stripe
import os

stripe.api_key = os.environ["STRIPE_SECRET_KEY"]

customer = stripe.Customer.create(
    email="jenny.rosen@example.com",
    name="Jenny Rosen",
)
print(customer.id)  # cus_...
```

### How a Payment Flows (High Level)

1. Your server creates a **PaymentIntent** describing amount and currency.
2. The client confirms the payment with the **Payment Element** (or Checkout).
3. Stripe handles authentication (**3D Secure / SCA**) when required.
4. Stripe creates a **Charge** and the PaymentIntent reaches `succeeded`.
5. Stripe sends a **webhook** so your backend can fulfill the order.
6. Funds settle to your bank on a payout schedule.

This loop — *intent on the server, confirmation on the client, fulfillment via webhook* — is the backbone of nearly every Stripe integration.

### API Versioning

Stripe pins your account to a dated **API version** (for example `2026-05-27`). Breaking changes ship under new dated versions, so existing integrations keep working. You can override the version per request with the `Stripe-Version` header. We cover versioning and upgrades in Chapter 10.

### Idempotency in One Sentence

Network calls can fail after Stripe already processed them; sending an **`Idempotency-Key`** header lets you safely retry a `POST` without creating duplicate charges. This is a fundamental that appears throughout the series.

### Key Takeaways

- **Stripe is an API-first payments platform** that offloads card handling, compliance, and money movement.
- Everything is an **object with a typed ID**; you create/retrieve/update/list over REST.
- The integration backbone is **intent (server) → confirm (client) → fulfill (webhook)**.
- **Test mode and live mode** are fully isolated with separate keys.
- Authentication uses your **secret key** as HTTP Basic Auth; client-side uses the publishable key.
- Stripe is **versioned by date** and supports **idempotent** requests for safe retries.
