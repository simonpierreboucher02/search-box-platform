# Adyen
## 1. Introduction and Fundamentals

Adyen is a global **payments platform** that lets businesses accept, process, and settle payments across online, in-app, and in-person (point-of-sale) channels through a single integration. Adyen operates as an **acquirer**, **gateway**, and **risk engine** combined, which removes the need to stitch together multiple third-party providers. This guide is a fundamentals-to-production learning path; this first chapter explains the platform model, core concepts, and how money flows through Adyen.

### What Adyen Is

Adyen is a **full-stack payment service provider (PSP)**. Unlike a pure gateway that only forwards a transaction to a separate acquiring bank, Adyen owns the entire path:

- **Gateway** – receives the payment request from your application.
- **Risk management** – screens transactions with **RevenueProtect** rules.
- **Acquiring** – Adyen holds acquiring licenses in many regions and connects directly to card schemes (Visa, Mastercard, Amex) and to local payment method networks.
- **Settlement** – funds are batched and paid out to your bank account on a settlement schedule.

A single API and a single contract cover hundreds of payment methods worldwide.

### Core Concepts and Terminology

| Term | Meaning |
|------|---------|
| **Merchant account** | The processing entity under your company account. You can have multiple merchant accounts (for example, per brand, region, or business line). |
| **Company account** | Top-level account that groups merchant accounts and global settings. |
| **PSP reference** | The unique 16-character identifier Adyen assigns to every transaction and modification. Always store it. |
| **Authorisation** | A hold on the shopper's funds confirming they are available. |
| **Capture** | The step that actually moves the authorised funds to settlement. |
| **Modification** | A follow-up action on an authorisation: capture, refund, cancel, or reversal. |
| **Webhook (notification)** | An asynchronous HTTP message Adyen sends to confirm the final state of an event. |
| **Customer Area** | The Adyen web dashboard for configuration, reporting, and account management. |

### Payment Lifecycle

A typical card payment passes through these stages:

1. **Authorisation** – the shopper's bank confirms funds and places a hold.
2. **Capture** – you (or Adyen's automatic capture) collect the held funds. By default, many merchant accounts use **immediate/automatic capture**, but you can configure **manual capture** for use cases such as shipping-before-charge.
3. **Settlement** – Adyen aggregates captured transactions and deducts fees.
4. **Payout** – net funds are transferred to your bank account.

```text
Shopper -> Your app -> Adyen (auth) -> Issuer (approve)
                          |
                       capture -> settlement -> payout -> Your bank
```

### Integration Models

Adyen offers several ways to integrate online payments, ordered from least to most engineering effort:

- **Hosted Checkout (Pay by Link / hosted payment page)** – Adyen hosts the entire payment page. Lowest PCI scope and least code.
- **Drop-in** – a pre-built, embeddable UI component that renders all of your active payment methods. Recommended for most web and mobile apps.
- **Components** – individual UI elements (Card, iDEAL, Klarna, and so on) for fully custom checkout layouts.
- **API only** – you build the entire UI and call the Checkout API directly. Highest control and highest PCI scope.

Across all of these, Adyen strongly recommends the **Sessions flow**, where a single server-side `/sessions` call bootstraps the whole payment. The alternative **Advanced flow** uses separate `/paymentMethods`, `/payments`, and `/payments/details` calls and is reserved for cases needing granular control.

### Why Choose Adyen

- **Single integration, global reach** – one API for cards plus hundreds of local methods (iDEAL, Klarna, Alipay, Boleto, and more).
- **Unified data** – online, in-app, and in-store transactions in one place, enabling features such as cross-channel tokenization.
- **Higher authorisation rates** – direct scheme connections, network tokenization, and intelligent retry logic.
- **Built-in risk management** – configurable fraud rules without a separate vendor.
- **Platform capabilities** – Adyen for Platforms supports marketplaces and SaaS platforms that pay out to sub-merchants.

### Environments

Adyen provides two isolated environments:

| Environment | Purpose | URL pattern |
|-------------|---------|-------------|
| **Test** | Development and QA. No real money moves. | `https://checkout-test.adyen.com` |
| **Live** | Production. Real transactions. Uses a company-specific prefix. | `https://[prefix]-checkout-live.adyenpayments.com` |

You will configure credentials for both. The live endpoint requires a **live URL prefix** unique to your company account, obtained from the Customer Area.

### Current Versions at a Glance

- **Checkout API**: latest is **v72**; new integrations should target it. (v69+ is required for Web v6.)
- **Adyen Web (Drop-in/Components)**: latest major is **v6**.

Always pin an explicit API version in the URL path (for example, `/v72/sessions`) so behavior is stable.

### Key Takeaways

- Adyen is a full-stack PSP combining gateway, risk, acquiring, and settlement in one platform.
- Every transaction gets a **PSP reference**; store it for all follow-up modifications and reconciliation.
- The payment lifecycle is **authorise -> capture -> settle -> payout**.
- Prefer the **Sessions flow** with **Drop-in** for the fastest, lowest-maintenance integration.
- Use the **test** environment for development; production needs a company-specific **live URL prefix**.
- Target **Checkout API v72** and **Adyen Web v6** for new builds, and always pin the API version.
