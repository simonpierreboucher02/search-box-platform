# Square
## 5. Orders and Catalog

The **Orders API** models a cart or transaction — line items, taxes, discounts, service charges, and fulfillment — while the **Catalog API** stores the reusable product data those orders reference. Together they let you build itemized commerce that automatically computes totals and keeps inventory in sync.

### Catalog Fundamentals

The **Catalog** is Square's item library. Every catalog entry is a **CatalogObject** with a `type` and a type-specific payload. The most common types:

| Type | Represents |
|------|-----------|
| `ITEM` | A product or service (a sandwich, a haircut) |
| `ITEM_VARIATION` | A purchasable variant of an item (size, color) with a price |
| `CATEGORY` | A grouping of items |
| `MODIFIER_LIST` / `MODIFIER` | Add-ons (extra cheese) |
| `TAX` | A reusable tax rule |
| `DISCOUNT` | A reusable discount |

Prices live on the **variation**, not the item — even a simple product has at least one variation.

### Creating Catalog Objects

Catalog writes use **UpsertCatalogObject** (single) or **BatchUpsertCatalogObjects** (many). New objects use a temporary client-side ID prefixed with `#`, which Square maps to a permanent ID in the response:

```bash
curl https://connect.squareup.com/v2/catalog/object \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "idempotency_key": "cat-001",
    "object": {
      "type": "ITEM",
      "id": "#coffee",
      "item_data": {
        "name": "Drip Coffee",
        "description": "Fresh brewed",
        "variations": [
          {
            "type": "ITEM_VARIATION",
            "id": "#coffee-small",
            "item_variation_data": {
              "name": "Small",
              "pricing_type": "FIXED_PRICING",
              "price_money": { "amount": 300, "currency": "USD" }
            }
          }
        ]
      }
    }
  }'
```

### Retrieving Catalog Data

```bash
# List all items, paginated by cursor
curl 'https://connect.squareup.com/v2/catalog/list?types=ITEM' \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN'

# Batch retrieve with related objects (e.g. taxes, categories)
curl https://connect.squareup.com/v2/catalog/batch-retrieve \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{ "object_ids": ["VARIATION_ID"], "include_related_objects": true }'
```

For structured queries (by name, category, or custom attribute) use **SearchCatalogObjects** or **SearchCatalogItems**.

### Orders Fundamentals

An **Order** is a collection of **line items** plus computed taxes, discounts, and totals, scoped to a `location_id`. A line item can be:

- **Ad hoc** — you supply the name and price inline.
- **Catalog-linked** — you supply a `catalog_object_id` (a variation ID) and Square pulls the name, price, and unit from the catalog, and updates inventory when the order is paid.

### Creating an Order

```bash
curl https://connect.squareup.com/v2/orders \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "idempotency_key": "order-1001",
    "order": {
      "location_id": "LOCATION_ID",
      "line_items": [
        {
          "catalog_object_id": "VARIATION_ID",
          "quantity": "2"
        },
        {
          "name": "Gift wrap",
          "quantity": "1",
          "base_price_money": { "amount": 200, "currency": "USD" }
        }
      ],
      "taxes": [
        {
          "name": "Sales Tax",
          "percentage": "8.5",
          "scope": "ORDER"
        }
      ],
      "discounts": [
        {
          "name": "Welcome 10%",
          "percentage": "10",
          "scope": "ORDER"
        }
      ]
    }
  }'
```

Square returns the order with computed `total_money`, `total_tax_money`, and `total_discount_money`. You never compute totals yourself.

### The OrderLineItem

Each entry in `line_items` is an **OrderLineItem** carrying:

| Field | Meaning |
|-------|---------|
| `name` / `catalog_object_id` | Inline name or catalog reference |
| `quantity` | A string (supports fractional quantities) |
| `base_price_money` | Per-unit price (omit when catalog-linked) |
| `modifiers` | Selected catalog modifiers |
| `applied_taxes` / `applied_discounts` | Links to order-level taxes/discounts |
| `total_money` | Computed line total |

### Paying for an Order

Link a payment to an order so totals reconcile. Pass the `order_id` in CreatePayment:

```bash
curl https://connect.squareup.com/v2/payments \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer YOUR_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "idempotency_key": "pay-1001",
    "source_id": "cnon:...",
    "order_id": "ORDER_ID",
    "amount_money": { "amount": 860, "currency": "USD" },
    "location_id": "LOCATION_ID"
  }'
```

Alternatively, pay through the order itself with **PayOrder** using one or more existing payment IDs. When the order is fully paid it transitions to the `COMPLETED` state.

### Updating Orders

Orders are versioned. To modify one you pass its current `version` plus a sparse update and, for removals, a `fields_to_clear` list:

```json
{
  "order": { "location_id": "LOCATION_ID", "version": 3,
    "line_items": [{ "uid": "EXISTING_UID", "quantity": "5" }] },
  "fields_to_clear": ["line_items[OTHER_UID]"]
}
```

The version check prevents lost updates from concurrent edits.

### Fulfillment

Orders carry a `fulfillments` array describing how goods reach the buyer — `PICKUP`, `SHIPMENT`, or `DELIVERY` — each with its own state machine (`PROPOSED`, `RESERVED`, `PREPARED`, `COMPLETED`). This is how a kitchen display or shipping workflow tracks progress.

### Key Takeaways

- The **Catalog** holds reusable products; **prices live on `ITEM_VARIATION`**, not the item.
- Use temporary `#`-prefixed IDs on catalog upserts; Square returns permanent IDs.
- **Orders** combine **line items**, taxes, and discounts, and Square computes all totals — never compute them yourself.
- Catalog-linked line items auto-populate name/price and **update inventory** when paid.
- Link payments to orders via `order_id` (or **PayOrder**); orders are **versioned** to prevent concurrent-update conflicts.
- `fulfillments` track pickup, shipment, or delivery through their own state machine.
