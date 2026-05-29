# Mollie
## 4. Payment Methods (iDEAL, Cards & More)

A core benefit of Mollie is broad coverage of European and global payment
methods behind one API. This chapter covers which methods exist, how to
discover the ones available for an order, how to let the customer choose, and
the specifics of the most important methods.

### Method categories

| Category | Examples |
|----------|----------|
| **Bank-based (local)** | iDEAL (NL), Bancontact (BE), EPS (AT) |
| **Cards** | Visa, Mastercard, American Express, Maestro |
| **Wallets** | PayPal, Apple Pay, Google Pay |
| **Direct debit** | SEPA Direct Debit (recurring) |
| **Pay later / installments** | Klarna, Billie, in3, Riverty |
| **Bank transfer** | Classic SEPA bank transfer |
| **Vouchers / gift cards** | Meal, eco and gift vouchers |

Availability depends on your account country, the currency, the amount, and
which methods you have activated in the Dashboard. **Activation is a dashboard
setting, not a code change** — that is the point of the single integration.

### Discovering available methods

List the methods enabled for your profile:

```bash
curl "https://api.mollie.com/v2/methods" \
  -H "Authorization: Bearer test_YourTestApiKey"
```

To get methods valid for a **specific order** (amount/currency filtered):

```bash
curl "https://api.mollie.com/v2/methods?amount[value]=50.00&amount[currency]=EUR" \
  -H "Authorization: Bearer test_YourTestApiKey"
```

```json
{
  "count": 3,
  "_embedded": {
    "methods": [
      { "id": "ideal",      "description": "iDEAL",      "minimumAmount": {"value": "0.01", "currency": "EUR"} },
      { "id": "creditcard", "description": "Card",        "minimumAmount": {"value": "0.01", "currency": "EUR"} },
      { "id": "bancontact", "description": "Bancontact",  "minimumAmount": {"value": "0.02", "currency": "EUR"} }
    ]
  }
}
```

### Letting the customer choose

You have two patterns:

**A. Let Mollie show the method picker (default).** Omit `method` when creating
the payment. The hosted checkout shows all eligible methods.

**B. Pre-select on your own page.** Pass `method` (a single id or an array of
ids to display) so the checkout opens directly on that method:

```bash
curl -X POST https://api.mollie.com/v2/payments \
  -H "Authorization: Bearer test_YourTestApiKey" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": {"currency": "EUR", "value": "50.00"},
    "description": "Order #777",
    "redirectUrl": "https://shop.example.com/order/777",
    "webhookUrl": "https://shop.example.com/webhooks/mollie",
    "method": "ideal"
  }'
```

### iDEAL

**iDEAL** is the dominant Dutch online payment method. With Mollie you simply
pass `"method": "ideal"`; the customer selects their bank on the hosted
checkout and confirms in their banking environment.

> Historically you could pre-select the bank via an `issuer` parameter. The
> modern iDEAL flow handles issuer selection on the checkout, so you generally
> do **not** pass an issuer. iDEAL is EUR-only and a popular base for
> recurring mandates (SEPA Direct Debit) in the Netherlands.

### Cards (creditcard)

`"method": "creditcard"` covers Visa, Mastercard, Amex and Maestro. On the
hosted checkout Mollie collects card details in a PCI-compliant way and
performs **3-D Secure / SCA** as required by PSD2.

For an embedded card form on your own page you can use **Mollie Components**, a
set of JavaScript fields that tokenize the card client-side so raw card data
never touches your server — keeping you in the lowest PCI scope. The token is
then passed as `cardToken` when creating the payment.

### Bancontact

`"method": "bancontact"` is Belgium's national scheme. It works much like
iDEAL: the customer confirms in their banking app. EUR-only.

### PayPal, Apple Pay & Google Pay

- **PayPal** — `"method": "paypal"`. Redirect-based like other methods.
- **Apple Pay** — `"method": "applepay"`. Requires domain verification; on
  the hosted checkout it appears automatically on supported devices.
- **Google Pay** — `"method": "googlepay"`. Appears on supported devices.

### SEPA Direct Debit & bank transfer

- **SEPA Direct Debit** (`directdebit`) is primarily used for **recurring**
  charges via a mandate (file 06), not as a one-off checkout method.
- **Bank transfer** (`banktransfer`) gives the customer transfer instructions;
  the payment stays `open` until the funds arrive, then the webhook fires. You
  can extend its `dueDate`.

### Pay later & installments

Methods such as **Klarna**, **Billie**, **in3** and **Riverty** let customers
pay later or in installments. These require **order line items** and often a
**billing address**, because the provider assesses the basket. Provide a
`lines` array on the payment:

```json
{
  "amount": {"currency": "EUR", "value": "100.00"},
  "method": "klarna",
  "description": "Order #888",
  "redirectUrl": "https://shop.example.com/order/888",
  "webhookUrl": "https://shop.example.com/webhooks/mollie",
  "lines": [
    {
      "description": "T-shirt",
      "quantity": 2,
      "unitPrice": {"currency": "EUR", "value": "50.00"},
      "totalAmount": {"currency": "EUR", "value": "100.00"},
      "vatRate": "21.00",
      "vatAmount": {"currency": "EUR", "value": "17.36"}
    }
  ],
  "billingAddress": {
    "givenName": "Jan",
    "familyName": "Jansen",
    "streetAndNumber": "Keizersgracht 126",
    "postalCode": "1015 CW",
    "city": "Amsterdam",
    "country": "NL"
  }
}
```

Some pay-later methods use the **authorize-then-capture** model: the payment
becomes `authorized`, and you capture it when you ship (see file 08). A subset
of pay-later/voucher flows still requires the legacy **Orders API** (file 05).

### Minimum/maximum amounts and currencies

Each method has constraints. Always honour `minimumAmount`/`maximumAmount` from
the methods endpoint, and remember many local methods (iDEAL, Bancontact) are
**EUR-only**. Filtering methods by the order's amount/currency (shown above)
prevents offering a method the customer cannot complete.

### Key Takeaways

- One API, many methods; **activate methods in the Dashboard**, not in code.
- Use `GET /v2/methods` (optionally filtered by amount/currency) to discover
  what is valid for an order.
- Omit `method` to show Mollie's picker, or pass `method` to pre-select.
- **iDEAL** and **Bancontact** are EUR-only bank methods; **cards** run 3-D
  Secure automatically; **Mollie Components** keeps card data off your server.
- **Pay-later** methods (Klarna, Billie, in3, Riverty) need **`lines`** and a
  **billing address**, and may use **authorize/capture**.
- Respect each method's **min/max amounts and currency** constraints.
