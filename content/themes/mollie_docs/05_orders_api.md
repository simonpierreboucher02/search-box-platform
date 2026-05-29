# Mollie
## 5. The Orders API

The **Orders API** wraps a payment together with its **line items**, shipping
and billing addresses, and a lifecycle for shipping, canceling and refunding
individual lines. This chapter explains what it does, when (and when not) to
use it in 2026, and how its statuses work.

### Status of the Orders API in 2026

> **The Orders API is no longer recommended for new integrations.** Mollie
> advises using the **Payments API** instead, which now accepts the same
> `lines` array and supports pay-later methods directly.

Use the Payments API (file 03/04) for new builds. Reach for the Orders API
**only** for specific legacy flows that still depend on it:

- Some **voucher** types (meal/eco/gift vouchers)
- A few **pay-after-delivery** flows historically tied to orders

For everything else, including Klarna in the modern flow, prefer Payments with
`lines`.

### What an order contains

An **order** bundles:

- **Line items** (`lines`): products with quantity, unit price, VAT, totals.
- **Amount**: must equal the sum of the lines.
- **Addresses**: `billingAddress` and optionally `shippingAddress`.
- A **payment** created under the hood, redirected via the hosted checkout.

### Creating an order

```bash
curl -X POST https://api.mollie.com/v2/orders \
  -H "Authorization: Bearer test_YourTestApiKey" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": {"currency": "EUR", "value": "120.00"},
    "orderNumber": "1337",
    "redirectUrl": "https://shop.example.com/order/1337",
    "webhookUrl": "https://shop.example.com/webhooks/mollie-orders",
    "locale": "nl_NL",
    "method": "klarna",
    "billingAddress": {
      "givenName": "Jan",
      "familyName": "Jansen",
      "email": "jan@example.com",
      "streetAndNumber": "Keizersgracht 126",
      "postalCode": "1015 CW",
      "city": "Amsterdam",
      "country": "NL"
    },
    "lines": [
      {
        "type": "physical",
        "description": "Wireless headphones",
        "quantity": 1,
        "unitPrice": {"currency": "EUR", "value": "100.00"},
        "totalAmount": {"currency": "EUR", "value": "100.00"},
        "vatRate": "21.00",
        "vatAmount": {"currency": "EUR", "value": "17.36"}
      },
      {
        "type": "shipping_fee",
        "description": "Shipping",
        "quantity": 1,
        "unitPrice": {"currency": "EUR", "value": "20.00"},
        "totalAmount": {"currency": "EUR", "value": "20.00"},
        "vatRate": "21.00",
        "vatAmount": {"currency": "EUR", "value": "3.47"}
      }
    ]
  }'
```

Key rules:

- The order `amount` must equal the sum of all `lines[].totalAmount`.
- Each line must satisfy `totalAmount = unitPrice * quantity` (minus any
  discount), and `vatAmount` must match the stated `vatRate`.
- `type` may be `physical`, `digital`, `shipping_fee`, `discount`,
  `store_credit`, `gift_card`, or `surcharge`.

The response includes `_links.checkout` — redirect just like a payment.

### Order statuses

| Status | Meaning |
|--------|---------|
| `created` | Order created, no payment completed yet. |
| `paid` | Payment completed (methods without authorization). |
| `authorized` | Payment authorized; funds captured when you ship. |
| `pending` | Provider is manually reviewing (e.g. some Klarna flows). |
| `shipped` | One or more lines shipped. |
| `completed` | Order fully completed. |
| `canceled` | Order canceled. |
| `expired` | Order expired (orders expire after ~28 days). |

Order **lines** carry their own status (`created`, `authorized`, `paid`,
`shipping`, `completed`, `canceled`, `refunded`), so you can manage parts of an
order independently.

### Shipping (capturing authorized funds)

For authorize-then-capture methods, money is only transferred when you create a
**shipment**. Shipping all or specific lines triggers the capture:

```bash
# Ship the entire order
curl -X POST https://api.mollie.com/v2/orders/ord_kEn1PlbGa/shipments \
  -H "Authorization: Bearer test_YourTestApiKey" \
  -H "Content-Type: application/json" \
  -d '{"tracking": {"carrier": "PostNL", "code": "3SKABA000000000"}}'
```

To ship only some lines, include a `lines` array with the relevant line ids and
quantities.

### Canceling and refunding lines

```bash
# Cancel specific lines (only while cancelable)
curl -X DELETE https://api.mollie.com/v2/orders/ord_kEn1PlbGa/lines \
  -H "Authorization: Bearer test_YourTestApiKey" \
  -H "Content-Type: application/json" \
  -d '{"lines": [{"id": "odl_dgtxyl", "quantity": 1}]}'
```

Refunds for orders use the **order refund** endpoint (not the standard payment
refund endpoint), so the refund maps back to specific lines:

```bash
curl -X POST https://api.mollie.com/v2/orders/ord_kEn1PlbGa/refunds \
  -H "Authorization: Bearer test_YourTestApiKey" \
  -H "Content-Type: application/json" \
  -d '{"lines": [{"id": "odl_dgtxyl", "quantity": 1}]}'
```

### Updating an order

You can update addresses or order metadata, and update individual lines (for
example to correct quantities) before shipment:

```bash
curl -X PATCH https://api.mollie.com/v2/orders/ord_kEn1PlbGa \
  -H "Authorization: Bearer test_YourTestApiKey" \
  -H "Content-Type: application/json" \
  -d '{"orderNumber": "1337-A"}'
```

### Migrating to the Payments API

If you are starting fresh, build on Payments with `lines` instead. The mapping
is direct: order `lines` become payment `lines`, `billingAddress` carries over,
and capture/refund use the **Captures API** and **Refunds API** (file 08)
rather than shipments and order refunds.

### Key Takeaways

- The **Orders API is deprecated** for new builds; use the **Payments API with
  `lines`** instead.
- An order bundles **line items + addresses**; the `amount` must equal the sum
  of the lines, and VAT must reconcile per line.
- Orders have a richer **lifecycle**: `created -> paid/authorized -> shipped ->
  completed`, plus per-line statuses.
- For authorize-capture methods, **creating a shipment** captures the funds.
- Order **refunds** use the dedicated order/line refund endpoint, not the plain
  payment refund.
- Keep the Orders API only for **legacy voucher / pay-after-delivery** edge
  cases.
