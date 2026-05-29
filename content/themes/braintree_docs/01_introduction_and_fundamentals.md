# Braintree
## 1. Introduction & Fundamentals

Braintree is a **full-stack payments platform** owned by **PayPal** that lets businesses accept, process, and split payments online and in mobile apps. It provides a **payment gateway**, a **merchant account** option, fraud tooling, recurring billing, and a developer-friendly set of **client and server SDKs**. This first chapter explains what Braintree is, where it fits in the payments ecosystem, and the core concepts you will use throughout the rest of this knowledge base.

### What Braintree Provides

Braintree sits between your application and the global card networks / alternative payment methods. Instead of integrating individually with Visa, Mastercard, PayPal, Venmo, Apple Pay, Google Pay, and bank rails, you integrate once with Braintree.

| Capability | Description |
|------------|-------------|
| **Gateway** | Routes authorization and settlement requests to processors and networks. |
| **Drop-in UI** | A pre-built, ready-to-use payment form rendered on the client. |
| **Hosted Fields** | Customizable, PCI-friendly card input fields hosted in iframes. |
| **The Vault** | Secure storage of customers and tokenized payment methods. |
| **Recurring Billing** | Plans and subscriptions for automated recurring charges. |
| **Fraud Tools** | Risk scoring, AVS/CVV rules, and 3-D Secure support. |
| **Webhooks** | Server-to-server event notifications (disputes, disbursements, subscriptions). |

### The Two Sides of Every Integration

Every Braintree integration has a **client side** and a **server side**. Understanding this split is the single most important concept for the whole platform.

- **Client side (browser / mobile app):** Collects the customer's payment details using the Braintree client SDK (Drop-in or Hosted Fields). Sensitive data goes **directly to Braintree**, never to your server. Braintree returns a one-time **payment method nonce**.
- **Server side (your backend):** Receives the nonce from your client, then uses a server SDK with your secret API keys to create a transaction, vault a customer, or start a subscription.

```
Customer Browser            Your Server              Braintree
     |                          |                        |
     |  1. request page         |                        |
     |------------------------> |                        |
     |                          |  2. client token       |
     |                          |----------------------> |
     |  3. client token         | <--------------------- |
     | <----------------------- |                        |
     |                                                    |
     |  4. card data (direct to Braintree)               |
     |-------------------------------------------------> |
     |  5. payment method nonce                          |
     | <------------------------------------------------ |
     |                          |                        |
     |  6. send nonce           |                        |
     |------------------------> |  7. transaction.sale   |
     |                          |----------------------> |
     |                          |  8. result             |
     |  9. confirmation         | <--------------------- |
     | <----------------------- |                        |
```

### Core Vocabulary

These terms recur in every chapter. Learn them now.

- **Merchant ID:** Your unique Braintree account identifier.
- **API keys:** A **public key** and **private key** pair used by the server SDK to authenticate.
- **Client token:** A short-lived, signed token your server generates and hands to the client SDK so it can talk to Braintree safely.
- **Payment method nonce:** A secure, **single-use** reference to payment data (e.g. a card or PayPal account). Produced on the client, consumed on the server.
- **Payment method token:** A **permanent** reference to a payment method stored in the Vault, reusable for future transactions.
- **Transaction:** A single charge (or refund) with a lifecycle of statuses such as `authorized`, `submitted_for_settlement`, and `settled`.
- **Vault:** Braintree's secure storage for customers and their payment methods.
- **Plan / Subscription:** A recurring billing template and an active recurring agreement built from it.
- **Webhook:** A signed HTTP notification Braintree sends your server when an event occurs.

### Sandbox vs. Production

Braintree runs two completely separate **environments**:

| Environment | Purpose | Real money |
|-------------|---------|-----------|
| **Sandbox** | Development and testing. Uses fake test cards and test nonces. | No |
| **Production** | Live customer traffic. | Yes |

Each environment has its own merchant ID and API keys. You **cannot** mix credentials between them. The server SDK selects the environment explicitly:

```javascript
const braintree = require("braintree");

const gateway = new braintree.BraintreeGateway({
  environment: braintree.Environment.Sandbox, // or .Production
  merchantId: process.env.BT_MERCHANT_ID,
  publicKey: process.env.BT_PUBLIC_KEY,
  privateKey: process.env.BT_PRIVATE_KEY,
});
```

### Payment Methods Supported

Braintree can accept a broad mix of payment types through a single integration:

- **Cards:** Visa, Mastercard, American Express, Discover, JCB, etc.
- **PayPal** and **PayPal Pay Later**
- **Venmo** (US)
- **Apple Pay** and **Google Pay**
- **ACH Direct Debit** (US bank accounts)
- **Local / regional methods** depending on merchant configuration

Because each method returns the **same kind of nonce**, your server-side transaction code is largely identical regardless of how the customer paid. This is one of Braintree's biggest advantages.

### Why the Nonce Model Matters

The nonce architecture keeps raw card data off your servers. Because customers' card numbers flow **directly from the browser to Braintree**, your **PCI DSS compliance scope** is dramatically reduced (typically to the simpler **SAQ A** self-assessment when using Drop-in or Hosted Fields). Security chapter 09 covers this in detail.

### A Minimal End-to-End Picture

1. Server generates a **client token** and sends it to the browser.
2. Browser initializes **Drop-in UI** with that token.
3. Customer enters card details; Braintree returns a **payment method nonce** to the browser.
4. Browser posts the nonce to your server.
5. Server calls `transaction.sale` with the nonce and an amount.
6. Braintree authorizes (and optionally settles) the charge and returns a result.

The remaining chapters expand each step, then layer on the Vault, subscriptions, webhooks, security, and production hardening.

### Key Takeaways

- Braintree is a **PayPal-owned, full-stack payments platform** with client SDKs, server SDKs, the Vault, recurring billing, and webhooks.
- Every integration has a **client side** (collects data, returns a **nonce**) and a **server side** (uses secret keys to create transactions).
- A **client token** authorizes the client SDK; a **payment method nonce** is a one-time reference to payment data; a **payment method token** is a permanent Vault reference.
- **Sandbox** and **production** are fully separate environments with separate credentials.
- The nonce model keeps raw card data off your servers, minimizing **PCI compliance scope**.
- One integration accepts cards, PayPal, Venmo, Apple Pay, Google Pay, and more, all via the same nonce flow.
