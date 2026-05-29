# PayPal
## 3. The Orders API v2 (Create and Capture)

The **Orders API v2** is the heart of PayPal Checkout. An **order** describes
what the buyer is purchasing and tracks its lifecycle. This chapter covers
creating orders, the buyer approval step, capturing funds, the authorize/capture
split, and inspecting order state.

### Order Lifecycle

```
CREATED ──(buyer approves)──▶ APPROVED ──(capture)──▶ COMPLETED
                                  │
                          (authorize intent)
                                  ▼
                            AUTHORIZED ──(capture)──▶ COMPLETED
```

An order stays in `CREATED` for only **3 hours**; if not approved/captured in
that window it expires.

### Create an Order

**Endpoint:** `POST /v2/checkout/orders`

```bash
curl -X POST https://api-m.sandbox.paypal.com/v2/checkout/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "PayPal-Request-Id: $(uuidgen)" \
  -d '{
    "intent": "CAPTURE",
    "purchase_units": [
      {
        "reference_id": "order-7843",
        "amount": {
          "currency_code": "USD",
          "value": "100.00",
          "breakdown": {
            "item_total": { "currency_code": "USD", "value": "90.00" },
            "shipping":   { "currency_code": "USD", "value": "7.00" },
            "tax_total":  { "currency_code": "USD", "value": "3.00" }
          }
        },
        "items": [
          {
            "name": "Mechanical Keyboard",
            "quantity": "1",
            "unit_amount": { "currency_code": "USD", "value": "90.00" },
            "category": "PHYSICAL_GOODS"
          }
        ]
      }
    ]
  }'
```

> The `amount.value` must equal the sum of the `breakdown` components, and
> `item_total` must equal the sum of each item's `unit_amount * quantity`. A
> mismatch returns `UNPROCESSABLE_ENTITY`.

### Create Order Response

```json
{
  "id": "5O190127TN364715T",
  "status": "CREATED",
  "links": [
    { "rel": "self",    "href": "https://api-m.sandbox.paypal.com/v2/checkout/orders/5O190127TN364715T", "method": "GET" },
    { "rel": "approve", "href": "https://www.sandbox.paypal.com/checkoutnow?token=5O190127TN364715T",     "method": "GET" },
    { "rel": "capture", "href": "https://api-m.sandbox.paypal.com/v2/checkout/orders/5O190127TN364715T/capture", "method": "POST" }
  ]
}
```

You return the `id` to the browser SDK, or redirect the buyer to the `approve`
link for a server-redirect flow.

### Important Fields in `purchase_units`

| Field | Purpose |
|-------|---------|
| `reference_id` | Your internal identifier for the unit |
| `custom_id` | Free-form value echoed back in webhooks/reports |
| `invoice_id` | Merchant invoice number; helps prevent duplicate payments |
| `amount.breakdown` | Itemized totals (item, tax, shipping, discount) |
| `shipping` | Buyer shipping address and name |
| `payee` | Merchant receiving funds (for multiparty) |

### The `application_context` / Experience Settings

Control return URLs and the approval UI with `payment_source.paypal`
`experience_context`:

```json
{
  "payment_source": {
    "paypal": {
      "experience_context": {
        "brand_name": "Acme Store",
        "landing_page": "LOGIN",
        "user_action": "PAY_NOW",
        "shipping_preference": "SET_PROVIDED_ADDRESS",
        "return_url": "https://example.com/return",
        "cancel_url": "https://example.com/cancel"
      }
    }
  }
}
```

`user_action: PAY_NOW` makes the PayPal review page show a final **Pay Now**
button instead of **Continue**.

### Capture an Order

After the buyer approves, capture the funds.

**Endpoint:** `POST /v2/checkout/orders/{id}/capture`

```bash
curl -X POST https://api-m.sandbox.paypal.com/v2/checkout/orders/5O190127TN364715T/capture \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "PayPal-Request-Id: $(uuidgen)" \
  -H "Prefer: return=representation"
```

### Capture Response

```json
{
  "id": "5O190127TN364715T",
  "status": "COMPLETED",
  "purchase_units": [
    {
      "reference_id": "order-7843",
      "payments": {
        "captures": [
          {
            "id": "3C679366HH908993F",
            "status": "COMPLETED",
            "amount": { "currency_code": "USD", "value": "100.00" },
            "final_capture": true,
            "seller_receivable_breakdown": {
              "gross_amount": { "currency_code": "USD", "value": "100.00" },
              "paypal_fee":   { "currency_code": "USD", "value": "3.78" },
              "net_amount":   { "currency_code": "USD", "value": "96.22" }
            }
          }
        ]
      }
    }
  ],
  "payer": { "email_address": "buyer@example.com", "payer_id": "QYR5Z8XDVJNXQ" }
}
```

The **capture `id`** (here `3C679366HH908993F`) is what you store and later use
to issue **refunds**.

### Authorize Then Capture Later

Set `"intent": "AUTHORIZE"` at create time to place a **hold** on funds without
charging. You then authorize and capture separately.

```bash
# Authorize the approved order
curl -X POST https://api-m.sandbox.paypal.com/v2/checkout/orders/{id}/authorize \
  -H "Authorization: Bearer $ACCESS_TOKEN" -H "Content-Type: application/json"

# Later, capture against the authorization id
curl -X POST https://api-m.sandbox.paypal.com/v2/payments/authorizations/{auth_id}/capture \
  -H "Authorization: Bearer $ACCESS_TOKEN" -H "Content-Type: application/json" \
  -d '{ "amount": { "currency_code": "USD", "value": "100.00" }, "final_capture": true }'
```

An authorization is honored for **up to 29 days**; the funds are guaranteed by
PayPal for roughly the first 3 days (the **honor period**).

### Show Order Details

```bash
curl -X GET https://api-m.sandbox.paypal.com/v2/checkout/orders/{id} \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

### Update an Order (PATCH)

You can modify an order before capture, for example to change the amount:

```bash
curl -X PATCH https://api-m.sandbox.paypal.com/v2/checkout/orders/{id} \
  -H "Authorization: Bearer $ACCESS_TOKEN" -H "Content-Type: application/json" \
  -d '[
    { "op": "replace", "path": "/purchase_units/@reference_id=='order-7843'/amount",
      "value": { "currency_code": "USD", "value": "120.00",
                 "breakdown": { "item_total": { "currency_code": "USD", "value": "120.00" } } } }
  ]'
```

### Idempotency on Create and Capture

Both **create** and **capture** are POSTs and should send a **stable**
`PayPal-Request-Id`. If a `5xx`/timeout occurs, retry with the **same** header to
avoid creating a duplicate order or double charge. PayPal stores the request ID
for up to **45 days**.

### Key Takeaways

- Orders move `CREATED → APPROVED → COMPLETED`; create lives at
  `POST /v2/checkout/orders`, capture at `POST /v2/checkout/orders/{id}/capture`.
- Use `intent: CAPTURE` for immediate charge, `intent: AUTHORIZE` to hold funds
  and capture later (up to **29 days**).
- The **capture id** in `payments.captures[]` is required to issue refunds.
- `amount.breakdown` totals must reconcile or you get `UNPROCESSABLE_ENTITY`.
- Send a **stable `PayPal-Request-Id`** on create/capture and use
  `Prefer: return=representation` to get full responses.
