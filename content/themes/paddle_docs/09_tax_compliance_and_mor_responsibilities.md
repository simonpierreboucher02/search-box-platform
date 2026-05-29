# Paddle
## 9. Tax, Compliance & MoR Responsibilities

The single biggest reason businesses choose Paddle is **tax**. As your **Merchant of Record**, Paddle calculates, collects, and remits sales tax, VAT, and GST worldwide, and absorbs the compliance liability. This file explains exactly what Paddle takes on, what you keep, and how the mechanics surface in your integration.

### What "Merchant of Record" Means for Tax

When Paddle is the MoR, **Paddle is the legal seller** to the end customer. That legal position is what lets Paddle handle tax on your behalf. Concretely, Paddle is responsible for:

- **Registering** for tax in 100+ jurisdictions worldwide.
- **Determining** the correct tax for each sale based on the customer's location and the product's tax category.
- **Charging** the right amount at checkout.
- **Collecting** the tax as part of the transaction total.
- **Filing and remitting** tax to each authority.
- **Bearing liability** for non-compliance fines and penalties — not you.

You never register for foreign VAT, never file a foreign return, and never carry the audit risk for those jurisdictions. That risk sits with Paddle.

### What You Still Own

The MoR model offloads **transaction taxes** (VAT/GST/sales tax). It does **not** replace your own business obligations:

- **Corporate income tax** on the earnings Paddle pays you — that is between you and your own tax authority.
- **Choosing the correct product tax category** so Paddle applies the right rate.
- **Your local business registration and bookkeeping.**

In short: Paddle handles the tax *on the sale to the customer*; you handle the tax *on your business income*.

### How Tax Is Calculated

Two inputs drive the tax on every transaction:

1. **The customer's location** — primarily the `country_code` on their address (file 07), corroborated by IP and card data for compliance.
2. **The product's tax category** — set on the product (file 03). Different categories (e.g. `ebooks`, `saas`, `standard`) can carry different rates in the same country.

Paddle resolves these against its tax engine and applies the correct rate automatically at checkout. You see the result in `details.totals.tax` on the transaction (file 05).

### Tax-Inclusive vs. Tax-Exclusive Pricing

The `tax_mode` on a price (file 03) controls presentation:

| `tax_mode`        | Customer in a 20% VAT country sees...                       |
|-------------------|------------------------------------------------------------|
| `internal`        | Price **includes** tax — $20 total, $16.67 + $3.33 tax.    |
| `external`        | Tax **added on top** — $20 + $4 tax = $24 total.           |
| `account_setting` | Whatever your account default is.                          |

Many regions (especially the EU) expect consumer prices to be **tax-inclusive**, so `internal` is common for B2C. Choose deliberately to avoid surprising customers at checkout.

### B2B and the Reverse Charge Mechanism

For cross-border **business-to-business** sales within tax regimes like the EU, the **reverse charge** rule applies. If a VAT-registered business buys and enters a **valid VAT ID** at checkout:

1. Paddle validates the VAT ID.
2. Paddle does **not** charge VAT on that transaction.
3. The **buying business** becomes responsible for self-accounting the VAT in its own country's return.

In your integration, this is enabled by capturing the buyer's company details in a **business** entity (`biz_`) with a `tax_identifier`. The checkout exposes a field for the customer to add their VAT/business number; valid IDs zero out the VAT line.

```jsonc
// A B2B transaction where reverse charge applied
"details": {
  "totals": {
    "subtotal": "20000",
    "tax": "0",          // zeroed by valid VAT ID + reverse charge
    "total": "20000",
    "currency_code": "EUR"
  }
}
```

### Jurisdictions and Ongoing Compliance

Because Paddle is registered in 100+ jurisdictions, it stays current with constantly changing rules so you do not have to. Examples Paddle tracks on your behalf include EU VAT rules and reporting regimes such as the EU's **CESOP** payment-data reporting requirements. When a country changes its digital-services tax rate or thresholds, Paddle updates its engine centrally.

### Invoices Show Paddle as Seller

Because Paddle is the legal seller, the **invoice/receipt** issued for each transaction shows **Paddle's legal entity and tax registration**, with tax correctly itemized for the customer's jurisdiction. You retrieve the hosted invoice via `GET /transactions/{id}/invoice` (file 05). This is exactly what makes the compliance transfer legally sound — the document trail names Paddle as merchant.

### Refunds, Chargebacks & Disputes

As MoR, Paddle also owns the downstream financial events:

- **Refunds** are issued as **adjustments** (`adj_`) and the associated tax is reversed by Paddle (file 05).
- **Chargebacks and fraud disputes** are handled by Paddle; the dispute is between the cardholder and Paddle as the merchant of record.

This removes both the operational work and the financial exposure of disputes from your plate.

### Your Integration Checklist for Correct Tax

- [ ] Set an accurate **tax category** on every product.
- [ ] Always capture the customer's **country** (address) before/at checkout.
- [ ] Choose `tax_mode` deliberately (`internal` for inclusive B2C, `external` for exclusive B2B).
- [ ] Support a **VAT ID / business** field for B2B reverse charge.
- [ ] Use `/transactions/preview` to show **tax-accurate** prices on your own pages.
- [ ] Read tax from `details.totals` for your own reporting — do not recompute it.

### Limits & Considerations

- Paddle's MoR model is designed for **digital products and SaaS**, not physical goods (which have different tax rules).
- Some product **tax categories require Paddle's approval** before use in live mode.
- Tax handled by Paddle reduces your `earnings` payout because the customer's total includes tax that Paddle remits — your earnings reflect the post-tax, post-fee amount.

### Key Takeaways

- As **Merchant of Record**, Paddle calculates, collects, remits, and is **liable** for sales tax/VAT/GST worldwide.
- You still owe **corporate income tax** on your earnings and must set correct **tax categories**.
- Tax is driven by **customer location** + **product tax category**; the result appears in `details.totals.tax`.
- `tax_mode` controls **inclusive vs. exclusive** pricing — pick to match your market's expectations.
- A valid **VAT ID on a business entity** triggers **B2B reverse charge**, zeroing the VAT line.
- **Invoices name Paddle as seller**, and Paddle handles refunds' tax reversal, chargebacks, and disputes.
