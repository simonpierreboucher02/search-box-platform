# Coinbase Commerce
## 1. Introduction & Fundamentals

**Coinbase Commerce** is a merchant payments platform that lets businesses accept **cryptocurrency payments** from customers anywhere in the world, with settlement into a stable currency such as **USDC**. This first chapter explains the crypto-payments model, the moving parts of a Commerce integration, and the vocabulary you will use throughout the rest of this knowledge base.

### What problem does Coinbase Commerce solve?

Traditional card rails are expensive (2.9% + fixed fees), geographically fragmented, reversible (chargebacks), and slow to settle. Coinbase Commerce offers an alternative:

- **Global by default** — anyone with a crypto wallet can pay.
- **Low, flat fees** — a transparent **1% fee per transaction**, with no monthly subscription and no setup cost.
- **No chargebacks** — onchain payments are final once confirmed.
- **Fast settlement** — payments on **Base** (Coinbase's Ethereum L2) settle in roughly two seconds with network fees often under one cent.
- **Volatility-free** — merchants can settle in **USDC**, a stablecoin redeemable 1:1 for US dollars, so you are not exposed to crypto price swings.

### The two generations of Coinbase Commerce

It is important to understand that Commerce has evolved through two architectures. You will encounter both in older tutorials, so know the difference:

| Generation | Model | How payment works |
|------------|-------|-------------------|
| **Legacy (multi-asset)** | Address-per-charge | Commerce generated a unique deposit address per asset; the customer sent funds to that address. Supported ~13 assets. |
| **Onchain Payment Protocol** | Smart-contract based | A customer pays through an open-source onchain protocol on **Base** and other EVM networks; supports hundreds of input currencies, all settled in USDC. |

The **Onchain Payment Protocol** (open-sourced by Coinbase, with the **Commerce Payments Protocol** later co-developed with Shopify and Stripe in 2025) is the modern path. It supports advanced flows — **authorizations**, **captures**, **escrow**, and **refunds** — directly onchain.

The good news for developers: the **Charges API** surface stays largely the same across both generations. You create a charge, send the customer to a hosted checkout, and react to webhooks. This documentation focuses on that stable API surface.

### Core concepts

- **Charge** — a request for payment. It has an amount, a description, a unique `code`, and a `hosted_url` where the customer pays. This is the central object you will work with.
- **Hosted checkout** — a Coinbase-hosted page (`hosted_url`) where the customer selects a wallet/asset and completes payment. Zero PCI scope; you never touch private keys.
- **Pricing type** — either `fixed_price` (a defined amount) or `no_price` (customer decides, e.g. donations). See chapter 5.
- **Webhook** — an HTTPS callback Coinbase sends to your server when a charge changes state (created, pending, confirmed, failed, resolved). See chapter 7.
- **Settlement currency** — the asset you receive, typically **USDC**, regardless of what the customer paid with.

### A high-level payment flow

```
Customer clicks "Pay with Crypto"
        │
        ▼
Your server → POST /charges (Charges API)  ──► Coinbase returns { id, code, hosted_url }
        │
        ▼
Redirect customer to hosted_url
        │
        ▼
Customer pays onchain (Base / EVM / supported asset)
        │
        ▼
Coinbase confirms payment onchain
        │
        ▼
Webhook → POST https://yourapp.com/webhooks/coinbase (charge:confirmed)
        │
        ▼
Your server verifies signature → fulfills the order
```

### A minimal "hello world" charge

The single most important call in Commerce is creating a charge. Here is the smallest possible example using `curl`:

```bash
curl -X POST https://api.commerce.coinbase.com/charges \
  -H "Content-Type: application/json" \
  -H "X-CC-Api-Key: YOUR_API_KEY" \
  -H "X-CC-Version: 2018-03-22" \
  -d '{
        "name": "Premium Plan",
        "description": "One month of premium access",
        "pricing_type": "fixed_price",
        "local_price": { "amount": "20.00", "currency": "USD" }
      }'
```

The response contains a `hosted_url` you redirect the customer to. That is genuinely all it takes to accept a crypto payment — everything else in this guide is about doing it **robustly and securely** in production.

### Who should use Coinbase Commerce?

- **SaaS and digital goods** sellers wanting a global, low-fee checkout.
- **Donation platforms and nonprofits** (use `no_price` charges).
- **Marketplaces and merchants** that want USDC settlement without managing wallets.
- **Onchain-native apps** that want programmable payment flows (escrow, refunds) via the protocol.

### What you will learn in this knowledge base

1. **Fundamentals** (this chapter) — the model and vocabulary.
2. **Setup** — API keys, dashboard, environments.
3. **Charges API** — create, retrieve, list.
4. **Hosted checkout & payment buttons** — the customer-facing UI.
5. **Charge lifecycle & pricing** — states and `fixed_price` vs `no_price`.
6. **Supported assets & networks** — what customers can pay with.
7. **Webhooks & signature verification** — reliable server notifications.
8. **Reconciliation** — under/overpayment and accounting.
9. **Security & testing** — protecting keys and validating flows.
10. **Production best practices** — going live with confidence.

### Key Takeaways

- **Coinbase Commerce** lets merchants accept crypto and settle in **USDC** with a flat **1% fee**, no chargebacks, and fast onchain settlement.
- The modern architecture is the **Onchain Payment Protocol** on **Base**/EVM, but the **Charges API** surface is stable across generations.
- The fundamental workflow is: **create a charge → redirect to `hosted_url` → verify the confirming webhook → fulfill**.
- A charge is the central object; `hosted_url` keeps you out of PCI and private-key scope.
- Always treat **webhooks** as the source of truth for fulfillment, not the redirect.
