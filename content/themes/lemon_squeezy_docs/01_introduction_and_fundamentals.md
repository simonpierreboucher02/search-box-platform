# Lemon Squeezy
## 1. Introduction & Fundamentals (Merchant of Record)

Lemon Squeezy is an all-in-one platform for selling **digital products**, **software**, **SaaS subscriptions**, and **license-keyed downloads**. Its defining characteristic is that it operates as a **Merchant of Record (MoR)**. This single fact shapes nearly every architectural and business decision you will make when integrating it.

This guide is the first stop in a fundamentals → production learning path. By the end of this series you will be able to set up a store, create checkouts, sync state with webhooks, manage subscriptions and license keys, and ship a compliant, production-grade integration.

### What "Merchant of Record" Means

When you sell through a **Merchant of Record**, Lemon Squeezy becomes the legal seller of your product to the end customer. You sell to Lemon Squeezy; Lemon Squeezy sells to the buyer. This has concrete consequences:

- **Lemon Squeezy is liable for sales tax / VAT / GST collection and remittance** in jurisdictions worldwide. You do not register for VAT in the EU, file sales-tax returns in US states, or track economic nexus thresholds.
- **Lemon Squeezy handles payment processing, fraud, and chargebacks** as the contracting party with the payment networks.
- **The customer's bank statement and invoice show Lemon Squeezy** (with your store name), not your own legal entity.
- **You receive payouts** of net revenue, with tax and fees already handled.

Contrast this with a payment *processor* like Stripe in its raw form: there, *you* are the merchant of record and *you* are responsible for global tax compliance. The MoR model trades a slightly higher per-transaction fee for the removal of an enormous operational and legal burden.

### Who Lemon Squeezy Is For

| Use case | Fit |
|----------|-----|
| Indie SaaS founder selling globally | Excellent — no tax registration overhead |
| Desktop/mobile app sold with license keys | Excellent — built-in License API |
| Digital downloads (ebooks, templates, assets) | Excellent — hosted file delivery |
| Usage-based metered billing | Good — supported via subscription items |
| Physical goods / shipping | Not supported — digital only |
| Marketplace with third-party sellers | Not the target model |

### Core Concepts and Object Model

Lemon Squeezy organizes everything around a small set of resources. Understanding their hierarchy now will make the API chapters straightforward.

- **Store** — Your top-level selling entity (branding, domain, currency, settings). One account can have multiple stores.
- **Product** — A thing you sell (e.g., "Pro Plan", "Design Toolkit").
- **Variant** — A specific purchasable version of a product (e.g., "Monthly", "Yearly", "Single License", "5-Seat License"). Pricing lives at the variant level. Every product has at least one variant.
- **Price** — The pricing configuration attached to a variant (amount, interval, usage-based settings). Stored as a separate resource so price changes are versioned.
- **Checkout** — A hosted (or overlay) purchase session for one or more variants.
- **Order** — A completed one-time or first purchase.
- **Order item** — A line within an order.
- **Subscription** — A recurring billing agreement created when a customer buys a subscription variant.
- **Subscription invoice** — An individual billing event (renewal, initial charge) on a subscription.
- **Customer** — A buyer record scoped to a store, keyed by email.
- **License key** — An issued key for software licensing, with one or more **license key instances** (activations).
- **Discount** — A coupon/promo configuration.
- **Webhook** — A registered endpoint that receives event notifications.

### How a Purchase Flows

```
Customer clicks buy
   │
   ▼
Checkout (hosted page or Lemon.js overlay)
   │  payment + tax handled by Lemon Squeezy
   ▼
Order created  ──────────────► order_created webhook
   │
   ├── subscription variant?  ──► Subscription created ──► subscription_created webhook
   │
   └── license-enabled variant? ─► License key issued ──► license_key_created webhook
   │
   ▼
Your backend grants access (provision account / unlock features)
```

The critical takeaway for integration design: **payment success is communicated to your backend through webhooks, not through the browser redirect.** The redirect is for user experience; the webhook is the source of truth.

### Live Mode vs. Test Mode

Every Lemon Squeezy account has a **test mode** that mirrors live mode. Test mode uses separate data, separate API keys, and accepts test card numbers without real charges. You build and verify your entire integration in test mode, then swap to live API keys for production. Test mode is covered in depth in chapter 9.

### Pricing and Fees (High Level)

Lemon Squeezy charges a per-transaction fee (a percentage plus a fixed amount) that covers MoR services, payment processing, and tax handling. Because tax remittance is bundled, the effective cost is often comparable to running Stripe plus a separate tax-compliance service plus the engineering to glue them together. Always confirm current rates on the official pricing page before committing.

### MoR vs. Payment Processor: A Decision Framework

Choosing Lemon Squeezy (MoR) over a raw payment processor (where you are the merchant) comes down to where you want to spend effort and risk.

| Concern | Lemon Squeezy (MoR) | Raw processor (you are MoR) |
|---------|---------------------|------------------------------|
| Global sales tax/VAT/GST | Handled for you | Your legal obligation |
| Tax registration & filings | None for you | You register & file everywhere you have nexus |
| Invoices & compliance docs | Issued for you | You build/issue them |
| Fraud & chargebacks | Lemon Squeezy is the contracting party | You manage them |
| Per-transaction cost | Higher (bundled services) | Lower base, but add tooling + ops |
| Engineering surface | Smaller (one integration) | Larger (processor + tax engine + invoicing) |
| Best for | Indie/SaaS selling globally | Teams with tax/finance resources wanting control |

The rule of thumb: if a dedicated finance/tax function isn't something you want to build, the MoR model removes the largest hidden cost of selling digital goods internationally.

### The Two APIs You Will Use

A point that trips up newcomers: Lemon Squeezy exposes **two** distinct programmatic surfaces.

- **The main REST API** (`https://api.lemonsqueezy.com/v1/`) — a JSON:API, authenticated with a Bearer API key, used server-side to read your catalog and create checkouts, manage subscriptions, generate invoices, register webhooks, and so on. Covered starting in chapter 2.
- **The License API** (`https://api.lemonsqueezy.com/v1/licenses/*`) — a separate, form-encoded, **unauthenticated** API (the license key itself is the credential) that your *client* software calls to activate, validate, and deactivate license keys. Covered in chapter 7.

Plus **Lemon.js**, a tiny browser library for the checkout overlay (chapter 4). Keep these three surfaces straight and the rest of the series will fit together cleanly.

### Glossary Quick Reference

| Term | One-line definition |
|------|---------------------|
| MoR | Merchant of Record — the legal seller to the customer |
| Store | Your top-level selling entity and branding |
| Variant | The actual purchasable item; pricing lives here |
| Checkout | A purchase session (hosted page or overlay) |
| Order | A completed one-time or first purchase |
| Subscription | A recurring billing agreement |
| Subscription invoice | One billing event on a subscription |
| License key | An issued key for software licensing |
| Webhook | A signed server-to-server event notification |
| Test mode | Sandbox mirror of live mode with separate data/keys |

### What You Will Build in This Series

1. **Chapter 2** — Account setup, API keys, and the JSON:API request model.
2. **Chapter 3** — Stores, products, and variants.
3. **Chapter 4** — Checkouts and the Lemon.js overlay.
4. **Chapter 5** — Orders and customers.
5. **Chapter 6** — Subscriptions and billing.
6. **Chapter 7** — License key management and the License API.
7. **Chapter 8** — Webhooks and signature verification.
8. **Chapter 9** — Tax, compliance, and test mode.
9. **Chapter 10** — Production best practices.

### Key Takeaways

- **Lemon Squeezy is a Merchant of Record**: it is the legal seller, handling global sales tax, VAT/GST, fraud, and chargebacks so you don't have to.
- The trade-off is a higher per-transaction fee in exchange for eliminating tax registration and compliance work worldwide.
- It sells **digital products, SaaS, and license-keyed software** — not physical goods.
- The object model is small and hierarchical: **Store → Product → Variant → Price**, with Checkouts, Orders, Subscriptions, Customers, and License Keys layered on top.
- **Webhooks are the source of truth** for granting access — never rely on the browser redirect alone.
- Everything can be built and tested safely in **test mode** before going live.
