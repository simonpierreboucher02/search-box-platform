# Adyen
## 8. Adyen for Platforms (Marketplaces)

**Adyen for Platforms** lets marketplaces and SaaS platforms process payments on behalf of their users (sub-merchants/sellers), split funds between parties, deduct fees, hold balances, and pay out to bank accounts. It is built on the **balance platform** model with **account holders**, **balance accounts**, and **transfer instruments**. This chapter explains the account structure, split payments, and payouts.

### What Adyen for Platforms Solves

A marketplace collects a payment from a buyer but must distribute the proceeds to one or more sellers, while keeping a commission. Doing this compliantly (KYC, fund segregation, regulatory) is hard. Adyen for Platforms handles onboarding/verification, fund-splitting, balance holding, and payouts under Adyen's licenses, so you do not have to become a money transmitter.

Capabilities include: splitting payments between users, deducting costs/commission, holding funds until payout, on-demand or automated payouts, and moving funds between users (debit/credit) within the platform.

### Account Structure

The balance platform organizes resources hierarchically:

| Resource | Role |
|----------|------|
| **Balance platform** | The top-level container for your platform. |
| **Account holder** | Represents one of your users (a seller/sub-merchant). Holds verification status and capabilities. |
| **Balance account** | Holds funds for an account holder. All financial activity (payouts, transfers) flows through balance accounts. |
| **Transfer instrument** | A bank account (or similar) tied to an account holder for payouts. |
| **Payment instrument** | An issued card or virtual account, where issuing is used. |

```text
Balance platform
  └── Account holder (Seller A)
        ├── Balance account (funds)
        └── Transfer instrument (bank account for payout)
```

A seller can have multiple balance accounts (for example, per currency or business unit), and you also maintain a **liable balance account** for your own platform funds (commissions, fees).

### Onboarding Account Holders

Create users and run KYC/verification through the **Legal Entity Management API** and **Configuration API**, or via **Adyen-hosted onboarding** (a hosted flow that collects the legal data and documents Adyen needs to verify the user). Each account holder must obtain the **capabilities** it needs (for example, `receivePayments`, `sendToTransferInstrument`, `payouts`) before money can move; capabilities are granted as verification clears.

### Capabilities

Capabilities gate what an account holder may do. Common ones:

| Capability | Allows |
|------------|--------|
| `receivePayments` | Receive funds from processed transactions. |
| `sendToBalanceAccount` | Move funds to another balance account. |
| `sendToTransferInstrument` | Pay out to a bank account. |
| `issueBankAccount` | Get an account number for receiving funds. |

Capabilities have a status (for example, requested, pending, allowed) reflecting verification progress.

### Splitting Payments

When you process a payment, you provide **split** instructions so Adyen settles each part to the right balance account. With the Checkout API you include a `splits` array, referencing the seller's balance account and your commission.

```json
{
  "merchantAccount": "YourPlatformECOM",
  "amount": { "currency": "EUR", "value": 10000 },
  "reference": "ORDER-9001",
  "splits": [
    {
      "amount": { "value": 8500 },
      "type": "BalanceAccount",
      "account": "BA_SELLER_A_001",
      "reference": "split-seller-A"
    },
    {
      "amount": { "value": 1200 },
      "type": "Commission",
      "reference": "platform-commission"
    },
    {
      "type": "PaymentFee",
      "reference": "adyen-processing-fee"
    }
  ]
}
```

Common split `type` values: **`BalanceAccount`** (funds to a seller), **`Commission`** (your marketplace fee), **`PaymentFee`** (who bears Adyen's processing fee), and **`Default`**/**`Remainder`** handling for the leftover. After processing, Adyen settles funds to each balance account according to these instructions while deducting fees as defined.

### Moving Funds and Payouts

Use the **Transfers API** to move money:

- **Pay out** to a seller's bank account via their transfer instrument.
- **Transfer** between balance accounts within your platform (debit/credit users).

```bash
curl https://balanceplatform-api-test.adyen.com/btl/v4/transfers \
  -H "X-API-Key: YOUR_BALANCE_PLATFORM_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": { "currency": "EUR", "value": 8500 },
    "balanceAccountId": "BA_SELLER_A_001",
    "category": "bank",
    "counterparty": { "transferInstrumentId": "SE_TI_SELLER_A" },
    "priority": "regular",
    "reference": "payout-seller-A-2026-05",
    "description": "Weekly payout"
  }'
```

Payouts can be **automated** on a schedule or **on demand** (push). Reporting such as the **Balance Platform Balance Report** lets you reconcile balances per account holder, balance account, and currency.

### 2026 Customer Area Note

Adyen is consolidating dashboards: starting in **Q3 2025**, Balance Platform Customer Area users transition to the **unified Customer Area**, and the legacy Balance Platform Customer Area is **no longer accessible after February 28, 2026**. Manage platform resources through the unified Customer Area and the balance platform APIs.

### Webhooks for Platforms

Beyond payment webhooks (chapter 7), platforms subscribe to **balance platform webhooks** for events such as account holder status changes, capability updates, and transfer status. Verify these with HMAC the same way as standard notifications.

### Key Takeaways

- **Adyen for Platforms** lets marketplaces split funds, hold balances, and pay out sellers under Adyen's licenses.
- The hierarchy is **balance platform > account holder > balance account / transfer instrument**.
- **Account holders** need verified **capabilities** before money moves; use Legal Entity Management or **Adyen-hosted onboarding**.
- Use the `splits` array at payment time to distribute funds (`BalanceAccount`, `Commission`, `PaymentFee`).
- Move money with the **Transfers API**, via automated or on-demand payouts; reconcile with the Balance Report.
- The legacy Balance Platform Customer Area is **retired after Feb 28, 2026**; use the unified Customer Area.
