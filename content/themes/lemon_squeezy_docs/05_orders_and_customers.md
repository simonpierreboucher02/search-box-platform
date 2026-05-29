# Lemon Squeezy
## 5. Orders & Customers

Once a checkout completes, Lemon Squeezy records an **order** and associates it with a **customer**. These resources are how you reconcile revenue, fulfill purchases, generate invoices, and look up a buyer's history. This chapter covers reading orders and customers, refunds, invoices, and the customer portal.

### The Order Lifecycle

```
Checkout completed
   ▼
Order created (status: paid)  ──► order_created webhook
   ▼
[ optional ] Refund issued    ──► order_refunded webhook
```

An **order** represents a single completed purchase — a one-time product, or the initial payment that also spawns a subscription. Recurring renewals are *not* new orders; they are **subscription invoices** (chapter 6).

### Retrieving Orders

List orders for a store, newest first, optionally filtered by customer or email:

```bash
curl "https://api.lemonsqueezy.com/v1/orders?filter[store_id]=1" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"

# Filter by email
curl "https://api.lemonsqueezy.com/v1/orders?filter[user_email]=jane@example.com" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

Retrieve a single order, embedding its items and customer:

```bash
curl "https://api.lemonsqueezy.com/v1/orders/777?include=order-items,customer" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

### The Order Object

```json
{
  "data": {
    "type": "orders",
    "id": "777",
    "attributes": {
      "store_id": 1,
      "customer_id": 333,
      "identifier": "5f3e9c1a-...",
      "order_number": 1042,
      "user_name": "Jane Doe",
      "user_email": "jane@example.com",
      "currency": "USD",
      "currency_rate": "1.00000000",
      "subtotal": 1900,
      "discount_total": 0,
      "tax": 380,
      "total": 2280,
      "subtotal_usd": 1900,
      "tax_usd": 380,
      "total_usd": 2280,
      "tax_name": "VAT",
      "tax_rate": "20.00",
      "status": "paid",
      "status_formatted": "Paid",
      "refunded": false,
      "refunded_at": null,
      "subtotal_formatted": "$19.00",
      "tax_formatted": "$3.80",
      "total_formatted": "$22.80",
      "first_order_item": {
        "id": 901,
        "order_id": 777,
        "product_id": 10,
        "variant_id": 100,
        "product_name": "Pro Plan",
        "variant_name": "Yearly",
        "price": 1900,
        "quantity": 1
      },
      "created_at": "2026-05-20T14:05:00.000000Z"
    }
  }
}
```

Important fields:

- **`identifier`** — A UUID for the order, used to build the hosted invoice/receipt URL and customer-facing references.
- **`order_number`** — Human-readable sequential number.
- **`status`** — `pending`, `failed`, `paid`, or `refunded`.
- **Money fields** are integer cents; `*_usd` variants give a normalized USD figure regardless of `currency`. `tax` is collected and remitted by Lemon Squeezy (MoR).
- **`first_order_item`** — Convenience snapshot of the primary purchased variant. The full list lives in the `order-items` relationship.

### Order Items

For multi-line orders, fetch the `order-items` resource:

```bash
curl "https://api.lemonsqueezy.com/v1/order-items?filter[order_id]=777" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

Each item carries `product_id`, `variant_id`, `product_name`, `variant_name`, `price`, and `quantity` — enough to provision exactly what was bought.

### Generating an Invoice

Lemon Squeezy can generate a branded **PDF invoice** for an order. Use the order-invoice endpoint, supplying the billing details to print on it:

```bash
curl -X POST "https://api.lemonsqueezy.com/v1/orders/777/generate-invoice" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY" \
  -d '{
    "name": "Acme Inc.",
    "address": "123 Market St",
    "city": "Lisbon",
    "country": "PT",
    "zip_code": "1100-001",
    "notes": "PO-2026-014"
  }'
```

The response includes a temporary download URL for the PDF. Because Lemon Squeezy is the MoR, the invoice is issued by Lemon Squeezy on your behalf with correct tax breakdown.

### Issuing Refunds

Refund an order (full or partial) by PATCHing it. A refund triggers the `order_refunded` webhook so your backend can revoke access:

```bash
curl -X PATCH "https://api.lemonsqueezy.com/v1/orders/777" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY" \
  -d '{
    "data": {
      "type": "orders",
      "id": "777",
      "attributes": { "amount": 2280 }
    }
  }'
```

Omit a partial amount to refund the full order. Refunds can also be issued from the dashboard.

### Customers

A **customer** is a buyer record scoped to a store and keyed by email. The same person buying in two stores produces two customer records.

```bash
# List customers
curl "https://api.lemonsqueezy.com/v1/customers?filter[store_id]=1" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"

# Find by email
curl "https://api.lemonsqueezy.com/v1/customers?filter[email]=jane@example.com" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

```json
{
  "data": {
    "type": "customers",
    "id": "333",
    "attributes": {
      "store_id": 1,
      "name": "Jane Doe",
      "email": "jane@example.com",
      "status": "subscribed",
      "city": "Lisbon",
      "region": "Lisbon",
      "country": "PT",
      "total_revenue_currency": 22800,
      "mrr": 1583,
      "status_formatted": "Subscribed",
      "country_formatted": "Portugal",
      "total_revenue_currency_formatted": "$228.00",
      "mrr_formatted": "$15.83",
      "urls": {
        "customer_portal": "https://my-store.lemonsqueezy.com/billing?expires=...&signature=..."
      },
      "created_at": "2025-08-01T09:00:00.000000Z"
    }
  }
}
```

Notable customer fields:

- **`status`** — `subscribed`, `unsubscribed`, `archived`, etc. (email marketing consent state).
- **`total_revenue_currency`** and **`mrr`** — Lifetime value and monthly recurring revenue rollups (cents).
- **`urls.customer_portal`** — A signed, time-limited link to the self-service customer portal.

### Creating & Updating Customers

You can create a customer via the API (e.g., to pre-create a record before a checkout) and update name/email or archive them:

```bash
curl -X POST "https://api.lemonsqueezy.com/v1/customers" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY" \
  -d '{
    "data": {
      "type": "customers",
      "attributes": { "name": "Jane Doe", "email": "jane@example.com" },
      "relationships": {
        "store": { "data": { "type": "stores", "id": "1" } }
      }
    }
  }'
```

### The Customer Portal

The **customer portal** (also called the "My Orders"/billing page) is a hosted, no-code UI where customers can:

- View past orders and download invoices.
- Manage subscriptions (upgrade, downgrade, pause, cancel — chapter 6).
- Update their payment method.

You surface it by linking to the signed `urls.customer_portal` returned on the customer (and on subscription objects). Because the URL is signed and expires, generate it fresh server-side when the user requests it; never hardcode it.

```js
const { data } = await ls(`/customers/333`);
const portalUrl = data.data.attributes.urls.customer_portal;
// Redirect the authenticated user to portalUrl
```

### Reconciling Orders to Your Users

The robust pattern:

1. On checkout creation, set `checkout_data.custom.user_id` (chapter 4).
2. On the `order_created` webhook (chapter 8), read `meta.custom_data.user_id` to know exactly who paid.
3. Use `customer_id` to link future events (renewals, refunds) to the same user.
4. Treat the order's `status` and the webhook event as the authority for granting/revoking access.

### Key Takeaways

- An **order** is a single completed purchase; recurring **renewals are subscription invoices**, not new orders.
- All order money fields are **integer cents**; `tax` is collected and remitted by Lemon Squeezy as **MoR**, and `*_usd` fields give normalized totals.
- Generate **PDF invoices** via `generate-invoice` and issue full/partial **refunds** by PATCHing the order (which fires `order_refunded`).
- A **customer** is store-scoped and keyed by email, exposing `mrr`, lifetime revenue, and a signed **customer-portal URL**.
- Use the **customer portal** for self-service billing, and reconcile purchases to your users via **`custom_data` + `customer_id`** rather than email matching alone.
