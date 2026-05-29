# Stripe
## 8. Connect (Marketplaces and Platforms)

**Stripe Connect** lets you build platforms and marketplaces that accept money from buyers and route it to multiple sellers, service providers, or contractors — taking a platform fee along the way. Think ride-hailing, home rentals, e-commerce marketplaces, and SaaS platforms that pay out their users. This chapter covers the Connect model, account configuration, onboarding, charges, fees, and payouts.

### The Connect Mental Model

There are two parties beyond the buyer:

- **Platform** — your business (the Stripe account that owns the Connect integration).
- **Connected accounts** (`acct_`) — the sellers/providers who receive funds.

Connect handles onboarding, identity verification (KYC), payment routing, fee collection, and payouts to each connected account.

### Account Configuration: Controller Properties (Modern) vs Account Types (Legacy)

Historically connected accounts were created as one of three fixed **account types**:

| Type | Onboarding | Dashboard | Who handles support/losses |
|------|-----------|-----------|----------------------------|
| **Standard** | Stripe-hosted; seller has full Stripe account | Full Stripe Dashboard | Connected account |
| **Express** | Stripe-hosted, lightweight | Express Dashboard | Shared / platform-configurable |
| **Custom** | You build onboarding UI | No Stripe Dashboard (platform owns UX) | Platform |

Stripe now recommends configuring accounts with **controller properties** instead of fixed types. Rather than locking an account to one type, you specify discrete behaviors — for example who gets a **Stripe-hosted dashboard**, who is the **fee payer**, who is **liable for losses/disputes**, and who handles **requirement collection**. This gives finer control and is the path Stripe steers new integrations toward.

Stripe also introduced **Accounts v2** (rolled out late 2025), which models connected accounts with composable **configurations** you attach to one account:

- **merchant** — the account can accept payments.
- **customer** — the account can be charged as a customer.
- **recipient** — the account can receive transfers/payouts.

For new marketplaces in 2026, Stripe recommends building on the newer model; the legacy account types and v1 remain supported for existing integrations.

### Creating a Connected Account

```js
// Modern: configure with controller properties
const account = await stripe.accounts.create({
  country: 'US',
  email: 'seller@example.com',
  controller: {
    fees: { payer: 'application' },            // platform pays Stripe fees
    losses: { payments: 'application' },        // platform is liable
    stripe_dashboard: { type: 'express' },      // seller gets Express dashboard
  },
});
```

```python
account = stripe.Account.create(
    country="US",
    email="seller@example.com",
    controller={
        "fees": {"payer": "application"},
        "losses": {"payments": "application"},
        "stripe_dashboard": {"type": "express"},
    },
)
```

### Onboarding with Account Links

For Stripe-hosted onboarding, generate an **Account Link** and redirect the seller to complete KYC.

```js
const link = await stripe.accountLinks.create({
  account: account.id,
  type: 'account_onboarding',
  refresh_url: 'https://platform.example.com/reauth',
  return_url: 'https://platform.example.com/onboarded',
});
res.redirect(303, link.url);
```

Check `account.charges_enabled` and `account.payouts_enabled` (and the `requirements` hash) to know when an account is ready to transact.

### Charge Types

Connect supports three ways to create a payment that involves a connected account:

| Charge type | Money flows to | Statement / liability owner | Fee mechanism |
|-------------|----------------|-----------------------------|---------------|
| **Destination charge** | Platform first, then auto-transfers to connected account | Platform | `application_fee_amount` + `transfer_data.destination` |
| **Direct charge** | Created directly on the connected account | Connected account | `application_fee_amount` (with `Stripe-Account` header) |
| **Separate charges & transfers** | Platform, then you `Transfer` to accounts later | Platform | Manual `Transfer` objects |

### Destination Charge (Most Common)

The platform creates the PaymentIntent, takes a fee, and routes the remainder to the seller:

```js
const paymentIntent = await stripe.paymentIntents.create({
  amount: 10000,                  // $100.00 from buyer
  currency: 'usd',
  automatic_payment_methods: { enabled: true },
  application_fee_amount: 1000,   // platform keeps $10.00
  transfer_data: { destination: 'acct_seller123' },
});
```

### Direct Charge

The charge is created **on** the connected account using the `Stripe-Account` header; the platform collects an application fee:

```bash
curl https://api.stripe.com/v1/payment_intents \
  -u "sk_test_...:" \
  -H "Stripe-Account: acct_seller123" \
  -d amount=10000 -d currency=usd \
  -d application_fee_amount=1000 \
  -d "automatic_payment_methods[enabled]"=true
```

### Separate Charges and Transfers

Charge on the platform, then move funds to one or more connected accounts independently — useful when one payment splits across multiple sellers.

```python
# 1) Charge the buyer on the platform
pi = stripe.PaymentIntent.create(amount=10000, currency="usd",
    automatic_payment_methods={"enabled": True})

# 2) Later, transfer the seller's share
stripe.Transfer.create(
    amount=9000, currency="usd",
    destination="acct_seller123",
    transfer_group="ORDER_6735",
)
```

### Payouts to Connected Accounts

Connected accounts receive **payouts** to their bank on a schedule (daily, weekly, monthly) that the platform or account can configure. You can also push instant/manual payouts where eligible. The platform's own balance pays out separately.

### Fees and Liability

- **`application_fee_amount`** is your platform's cut, collected automatically on destination/direct charges.
- **Controller properties** decide who pays Stripe processing fees and who is liable for **refunds, disputes, and negative balances**. Choose carefully — taking liability simplifies seller UX but puts risk on your platform.

### Key Takeaways

- **Connect** powers platforms/marketplaces that collect from buyers and pay out multiple **connected accounts (`acct_`)**.
- Configure accounts with **controller properties** (modern) — who gets a dashboard, pays fees, and owns losses — rather than fixed **Standard/Express/Custom** types; new builds should use **Accounts v2 configurations** (merchant/customer/recipient).
- Onboard via **Account Links**; gate transacting on `charges_enabled` / `payouts_enabled`.
- Choose a charge model: **destination** (most common), **direct**, or **separate charges & transfers**.
- Collect your cut with **`application_fee_amount`**; controller settings determine **fee payer and dispute/loss liability**.
