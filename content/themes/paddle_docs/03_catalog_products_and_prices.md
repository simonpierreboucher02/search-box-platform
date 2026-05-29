# Paddle
## 3. Catalog: Products & Prices

Your **catalog** is the foundation of everything you sell. In Paddle Billing the catalog is built from two related entities: **products** and **prices**. Understanding the relationship between them — one product, many prices — unlocks flexible plans, regional pricing, and trials.

### The Product / Price Relationship

A **product** (`pro_`) describes *what* you sell: a name, description, tax category, and image. It carries **no amount**.

A **price** (`pri_`) describes *how much* and *how often* a product is charged. A price belongs to exactly one product, and **a product can have many prices**.

```text
pro_premium_plan
 ├── pri_monthly   ($20 / month)
 ├── pri_yearly    ($200 / year)
 └── pri_yearly_eu (€190 / year, EUR override)
```

This separation is powerful. A single "Premium Plan" product can have monthly and annual prices, currency-specific overrides, and prices with trial periods — all reusable across checkouts.

### Creating a Product

Products are created with a `name`, a `tax_category`, and a `type`. The **tax category is critical**: it determines how Paddle calculates sales tax/VAT for the item as your Merchant of Record.

```bash
curl https://sandbox-api.paddle.com/products \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Premium Plan",
    "description": "Full access to all features.",
    "type": "standard",
    "tax_category": "standard",
    "image_url": "https://example.com/premium.png",
    "custom_data": { "internal_sku": "PREM-001" }
  }'
```

Common **tax categories** include:

| Tax category                  | Use for                                  |
|-------------------------------|------------------------------------------|
| `standard`                    | General digital goods / most SaaS        |
| `saas`                        | Software-as-a-service                    |
| `digital-goods`               | Downloadable digital products            |
| `ebooks`                      | Electronic books (often reduced rate)    |
| `software-programming-services`| Programming/IT services                 |

Choosing the correct tax category lets Paddle apply the right rate per jurisdiction. Some categories require approval before use in live mode.

### Creating a Price

A **price** ties an amount and a billing cycle to a product. Amounts are always in the **smallest currency unit** (e.g. cents), passed as a string.

```bash
curl https://sandbox-api.paddle.com/prices \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "product_id": "pro_01h...",
    "description": "Premium monthly",
    "unit_price": { "amount": "2000", "currency_code": "USD" },
    "billing_cycle": { "interval": "month", "frequency": 1 },
    "tax_mode": "account_setting",
    "quantity": { "minimum": 1, "maximum": 100 }
  }'
```

`"amount": "2000"` with `"currency_code": "USD"` means **$20.00**.

### One-Time vs. Recurring Prices

The presence of `billing_cycle` is what makes a price recurring.

- **Recurring price** — include `billing_cycle`. The customer is charged every interval. A `billing_cycle` of `{ "interval": "month", "frequency": 3 }` bills every 3 months.
- **One-time price** — omit `billing_cycle`. The customer is charged once.

```jsonc
// Recurring: $200/year
{
  "unit_price": { "amount": "20000", "currency_code": "USD" },
  "billing_cycle": { "interval": "year", "frequency": 1 }
}

// One-time: $49 lifetime license (no billing_cycle)
{
  "unit_price": { "amount": "4900", "currency_code": "USD" }
}
```

### Trial Periods

Add a free trial by setting `trial_period` on a recurring price. The customer is not charged until the trial ends.

```jsonc
{
  "unit_price": { "amount": "2000", "currency_code": "USD" },
  "billing_cycle": { "interval": "month", "frequency": 1 },
  "trial_period": { "interval": "day", "frequency": 14 }
}
```

### Tax Mode

Each price has a `tax_mode` controlling how tax is shown relative to the amount:

| `tax_mode`         | Meaning                                             |
|--------------------|-----------------------------------------------------|
| `account_setting`  | Use the default configured on your Paddle account.  |
| `internal`         | The `amount` already **includes** tax.              |
| `external`         | Tax is **added on top** of the `amount`.            |

### Multi-Currency and Price Overrides

By default Paddle converts your base price into the customer's currency automatically. For full control you can specify **unit price overrides** so a specific currency uses a fixed amount instead of an FX conversion:

```jsonc
{
  "unit_price": { "amount": "2000", "currency_code": "USD" },
  "unit_price_overrides": [
    {
      "country_codes": ["GB"],
      "unit_price": { "amount": "1800", "currency_code": "GBP" }
    },
    {
      "country_codes": ["DE", "FR", "ES"],
      "unit_price": { "amount": "1900", "currency_code": "EUR" }
    }
  ]
}
```

### Archiving, Not Deleting

Catalog entities are **immutable in spirit** — to keep historical transactions accurate, you do not delete products or prices. Instead you set `status` to `archived`:

```bash
curl -X PATCH https://sandbox-api.paddle.com/prices/pri_01h... \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "status": "archived" }'
```

Archived prices can no longer be added to new checkouts but remain attached to existing subscriptions and transactions.

### Discounts

Discounts are a separate entity (`dsc_`) you can create for percentage or flat-amount reductions, with optional expiry, usage limits, and product restrictions. They are applied at checkout or against a transaction via a discount code or ID.

### Reading Your Catalog

```bash
# List active prices, including their parent products
curl "https://sandbox-api.paddle.com/prices?status=active&include=product" \
  -H "Authorization: Bearer $PADDLE_API_KEY"
```

The `include=product` parameter returns the related product entity inline, saving a second request.

### Key Takeaways

- A **product** (`pro_`) defines *what* you sell; a **price** (`pri_`) defines *how much and how often*. One product, many prices.
- The product **tax category** drives correct global tax — choose it carefully.
- Amounts are strings in the **smallest currency unit** (`"2000"` = $20.00).
- Add `billing_cycle` for **recurring**, omit it for **one-time**; add `trial_period` for free trials.
- Use `unit_price_overrides` for fixed per-region/currency pricing instead of automatic FX.
- **Archive** catalog items rather than deleting them to preserve transaction history.
