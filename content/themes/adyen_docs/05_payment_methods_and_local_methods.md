# Adyen
## 5. Payment Methods and Local Methods

A core advantage of Adyen is that a single integration unlocks cards plus hundreds of **local (alternative) payment methods**. This chapter explains how Adyen decides which methods to show, how to add and configure them, and the specifics of major local methods such as **iDEAL**, **Klarna**, and wallets.

### How Methods Are Selected

The list of methods presented to a shopper is driven by three inputs:

1. **Which methods are enabled** on your merchant account (configured in the Customer Area).
2. The **countryCode** in your request.
3. The **amount.currency** and **amount.value**.

For example, with `countryCode: "NL"`, iDEAL appears; with `countryCode: "DE"`, methods such as giropay-style options surface instead. Adyen automatically filters out methods that do not support the requested currency or amount.

### Listing Available Methods

In the **Advanced flow** you call `/paymentMethods`; in the **Sessions flow** the SDK does this internally from the session. The Advanced-flow call:

```bash
curl https://checkout-test.adyen.com/v72/paymentMethods \
  -H "X-API-Key: YOUR_TEST_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "merchantAccount": "YourCompanyECOM",
    "amount": { "currency": "EUR", "value": 10000 },
    "countryCode": "NL",
    "channel": "Web"
  }'
```

Response (abbreviated):

```json
{
  "paymentMethods": [
    { "type": "scheme", "name": "Cards",
      "brands": ["visa", "mc", "amex"] },
    { "type": "ideal", "name": "iDEAL" },
    { "type": "klarna", "name": "Pay later with Klarna." }
  ]
}
```

The `type` value is the canonical identifier you use when submitting a payment in the Advanced flow.

### Adding a Payment Method

To enable a new method: in the Customer Area go to **Settings > Payment methods** (or **Add payment methods**), request the method, and complete any onboarding the method requires (some, like Klarna, need scheme/provider approval). Once enabled and through review, it appears automatically in Drop-in for matching country/currency.

### Cards (scheme)

Cards use `type: "scheme"`. They support 3D Secure 2 (chapter 9), tokenization, and installments in supported markets. With Drop-in/Components, card data is encrypted client-side; you never handle the raw PAN.

### iDEAL

**iDEAL** is the dominant Dutch bank-transfer method. It is shown when `countryCode: "NL"` and `currency: "EUR"`. iDEAL is a redirect-based method: the shopper is sent to their bank, approves, and returns to your `returnUrl`. In Drop-in/Sessions, this redirect is handled automatically. The final result arrives via webhook.

### Klarna (Buy Now, Pay Later)

**Klarna** is a Buy Now Pay Later method available across roughly 22 countries/regions, with three product variants:

| Klarna variant | `type` value | Behavior |
|----------------|--------------|----------|
| Pay later | `klarna` | Pay after delivery. |
| Pay over time | `klarna_account` | Installments. |
| Pay now | `klarna_paynow` | Pay immediately. |

Klarna requires specific combinations of `countryCode` and `amount.currency` (for example, SEK in Sweden, EUR in Germany). Klarna also requires **line items** so it can show what is being financed:

```json
{
  "lineItems": [
    {
      "id": "sku-1001",
      "description": "Wireless headphones",
      "quantity": 1,
      "amountIncludingTax": 10000,
      "taxAmount": 1735,
      "taxPercentage": 2100
    }
  ]
}
```

### Wallets

Adyen supports major wallets, each with its own onboarding:

- **Apple Pay** (`type: "applepay"`) – requires domain validation and a merchant identity certificate; Web v6 supports order tracking.
- **Google Pay** (`type: "googlepay"`) – requires a Google Pay merchant configuration.
- **PayPal** (`type: "paypal"`) – supports Express Checkout flows.

Wallets typically authenticate the shopper on-device and reduce checkout friction substantially.

### Other Common Local Methods

| Region | Examples |
|--------|----------|
| Europe | iDEAL, Bancontact, SEPA Direct Debit, Sofort/Pay by Bank |
| Latin America | Boleto Bancário, Pix, OXXO |
| Asia-Pacific | Alipay, WeChat Pay, GrabPay |
| North America | ACH Direct Debit, Cash App Pay |

### Async and Voucher Methods

Some methods (Boleto, Pix, OXXO) are **asynchronous**: the shopper receives a voucher or QR code and pays later. For these, `resultCode` is typically `Pending` or `Received`, and you must wait for the webhook to confirm payment before fulfilling. Drop-in renders the voucher/QR automatically.

### Tokenization (Stored Payment Methods)

To charge returning shoppers without re-entering details, store payment methods with `shopperReference` and `storePaymentMethod: true`. Adyen returns a token usable for one-click or recurring/subscription charges. Network tokenization improves authorization rates and resilience to card reissuance.

### Key Takeaways

- The methods shown depend on **enabled methods + countryCode + currency/amount**.
- The **Sessions flow** fetches methods automatically; the **Advanced flow** uses `/paymentMethods`.
- **iDEAL** (NL) is redirect-based; **Klarna** requires **line items** and specific country/currency pairs.
- **Wallets** (Apple Pay, Google Pay, PayPal) each need their own onboarding.
- **Async/voucher methods** (Boleto, Pix, OXXO) confirm via webhook; do not fulfill on `Pending`/`Received` alone.
- Use **tokenization** with `shopperReference` for one-click and recurring payments.
