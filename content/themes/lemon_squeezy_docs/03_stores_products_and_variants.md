# Lemon Squeezy
## 3. Stores, Products & Variants

Catalog modeling is the foundation of every Lemon Squeezy integration. This chapter covers the **Store → Product → Variant → Price** hierarchy, how to read these resources via the API, and how to choose IDs for building checkouts later.

### The Catalog Hierarchy

```
Store
 └── Product            ("Pro Plan", "Design Toolkit")
      └── Variant       ("Monthly", "Yearly", "5-Seat License")
           └── Price    (amount, interval, usage-based config)
```

- A **Store** is the selling entity (one account can own several).
- A **Product** is a logical offering and a container for variants.
- A **Variant** is what a customer actually buys. **Pricing, license settings, and file delivery are configured at the variant level.**
- A **Price** is a versioned pricing record attached to a variant. When you change a variant's price, a new price record is created so historical orders keep their original terms.

Every product has at least one variant, even single-price products (a default variant is created automatically).

### Stores

List your stores to discover the `store_id` you'll need everywhere else:

```bash
curl "https://api.lemonsqueezy.com/v1/stores" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

```json
{
  "data": [
    {
      "type": "stores",
      "id": "1",
      "attributes": {
        "name": "My Store",
        "slug": "my-store",
        "domain": "my-store.lemonsqueezy.com",
        "url": "https://my-store.lemonsqueezy.com",
        "currency": "USD",
        "plan": "fresh",
        "country": "US",
        "total_sales": 1240,
        "total_revenue": 38990,
        "thirty_day_sales": 42,
        "created_at": "2024-01-10T09:00:00.000000Z"
      }
    }
  ]
}
```

Useful store attributes: `currency` (the store's settlement currency), `domain`/`url` (the hosted storefront), and the rollup sales/revenue figures for quick dashboards.

### Products

Create products in the **dashboard** (Products section). The API is primarily for *reading* the catalog and *building checkouts*; product/variant creation is a dashboard workflow. List products for a store:

```bash
curl "https://api.lemonsqueezy.com/v1/products?filter[store_id]=1" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

A product resource:

```json
{
  "data": {
    "type": "products",
    "id": "10",
    "attributes": {
      "store_id": 1,
      "name": "Pro Plan",
      "slug": "pro-plan",
      "description": "<p>Everything you need to go pro.</p>",
      "status": "published",
      "status_formatted": "Published",
      "price": 1900,
      "price_formatted": "$19.00",
      "from_price": 1900,
      "to_price": 19000,
      "buy_now_url": "https://my-store.lemonsqueezy.com/checkout/buy/10",
      "created_at": "2024-02-01T10:00:00.000000Z"
    }
  }
}
```

Notable fields:

- **`status`** — `published` or `draft`. Only published products are purchasable.
- **`price`** — Lowest variant price, **in cents**. All money in the API is integer cents.
- **`from_price` / `to_price`** — Range across variants (useful for "from $19" labels).
- **`buy_now_url`** — A ready-made hosted checkout link for the product's default variant.

### Variants

Variants carry the purchasable configuration. Fetch a product's variants with `include`, or list them directly:

```bash
# Embedded
curl "https://api.lemonsqueezy.com/v1/products/10?include=variants" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"

# Direct
curl "https://api.lemonsqueezy.com/v1/variants?filter[product_id]=10" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

A variant resource:

```json
{
  "data": {
    "type": "variants",
    "id": "100",
    "attributes": {
      "product_id": 10,
      "name": "Yearly",
      "slug": "yearly",
      "description": "<p>Save 20% with annual billing.</p>",
      "is_subscription": true,
      "interval": "year",
      "interval_count": 1,
      "has_free_trial": true,
      "trial_interval": "day",
      "trial_interval_count": 14,
      "has_license_keys": false,
      "status": "published",
      "sort": 1,
      "created_at": "2024-02-01T10:00:00.000000Z"
    }
  }
}
```

Key variant attributes:

| Attribute | Meaning |
|-----------|---------|
| `is_subscription` | `true` if buying creates a recurring subscription |
| `interval` / `interval_count` | Billing cadence (`day`, `week`, `month`, `year`) |
| `has_free_trial` + `trial_*` | Free trial configuration |
| `has_license_keys` | Whether purchase issues a license key (chapter 7) |
| `status` | `published`, `draft`, or `pending` |
| `sort` | Display ordering on the storefront |

> The **`variant.id` is the single most important value for your integration** — it is what you pass to checkouts and Lemon.js to sell a specific thing.

### Prices

Pricing detail lives in the separate `prices` resource. List a variant's prices (the current one and historical versions):

```bash
curl "https://api.lemonsqueezy.com/v1/prices?filter[variant_id]=100" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

```json
{
  "data": {
    "type": "prices",
    "id": "555",
    "attributes": {
      "variant_id": 100,
      "category": "subscription",
      "scheme": "graduated",
      "usage_aggregation": null,
      "unit_price": 19000,
      "unit_price_decimal": null,
      "package_size": 1,
      "renewal_interval_unit": "year",
      "renewal_interval_quantity": 1,
      "trial_interval_unit": "day",
      "trial_interval_quantity": 14,
      "min_price": null,
      "suggested_price": null,
      "tax_code": "eservice"
    }
  }
}
```

Price `category` values you'll encounter:

- **`one_time`** — A single charge (one-off products).
- **`subscription`** — Recurring billing.
- **`lead_magnet`** — Free / pay-what-you-want lead capture.
- Usage-based pricing is modeled via `scheme` (`standard`, `package`, `graduated`, `volume`) and `usage_aggregation` (covered in chapter 6).

### Pricing Models Supported

| Model | How it's modeled |
|-------|------------------|
| One-time purchase | One-time variant + `one_time` price |
| Flat-rate subscription | Subscription variant + `subscription` price |
| Multiple tiers | Multiple variants on one product (Monthly/Yearly, Basic/Pro) |
| Pay-what-you-want | `min_price` + `suggested_price`, or custom price at checkout |
| Usage-based / metered | Subscription price with `usage_aggregation` + tiers |
| Free trial | `has_free_trial` on the variant / trial fields on the price |

### Practical: Resolving IDs for a Checkout

A common startup task is mapping your app's plan names to Lemon Squeezy IDs:

```js
import { listProducts, listVariants } from "@lemonsqueezy/lemonsqueezy.js";

const { data: products } = await listProducts({ filter: { storeId: 1 } });

for (const p of products.data) {
  const { data: variants } = await listVariants({
    filter: { productId: p.id },
  });
  for (const v of variants.data) {
    console.log(`${p.attributes.name} / ${v.attributes.name} → variant ${v.id}`);
  }
}
// Pro Plan / Monthly → variant 99
// Pro Plan / Yearly  → variant 100
```

Cache this mapping (or store the variant IDs in your config/env) rather than resolving it on every request.

### Key Takeaways

- The catalog hierarchy is **Store → Product → Variant → Price**; pricing, licensing, and delivery are configured **per variant**.
- All monetary values in the API are **integer cents**.
- Create products/variants in the **dashboard**; use the API to **read** the catalog and **build checkouts**.
- The **`variant.id`** is the key value you carry into checkouts and Lemon.js.
- The **`prices`** resource is versioned and exposes one-time vs. subscription vs. usage-based configuration via `category`, `scheme`, and `usage_aggregation`.
- Resolve and **cache your plan → variant ID mapping** once rather than per request.
