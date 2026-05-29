# Checkout.com
## 5. Payment Methods & APMs

Beyond cards, Checkout.com supports a wide range of **alternative payment methods
(APMs)** and **digital wallets**. APMs are any payment method that is not cash or a
traditional international-scheme card — digital wallets (Apple Pay, Google Pay), bank
transfers (iDEAL), and buy-now-pay-later (Klarna). This file shows how to add them.

### Cards vs APMs

| Category | Examples | Settlement style |
|----------|----------|------------------|
| **Scheme cards** | Visa, Mastercard, Amex | Authorize then capture |
| **Digital wallets** | Apple Pay, Google Pay | Tokenized card under the hood |
| **Bank redirect** | iDEAL, Bancontact, Sofort | Redirect, often immediate |
| **BNPL** | Klarna | Redirect, deferred settlement |
| **Wallets/balance** | PayPal | Redirect or vault token |

### APM Processing Models

APMs operate under two models that change how settlement and refunds work:

- **Collecting model** — Checkout.com collects funds and settles them to you, so the
  money flows through your Checkout.com account like a card payment.
- **Gateway model** — Checkout.com routes the transaction but the APM provider settles
  funds directly; reconciliation and some refunds happen via the provider.

Knowing which model an APM uses tells you where refunds and settlement reporting live.

### Adding a Method with Flow

The simplest way to offer APMs is **Flow** (file 04). Flow automatically displays the
methods that are eligible for the Payment Session's `amount`, `currency`, and
`country`, so enabling a new APM in the Dashboard makes it appear with no code change.

### Requesting an APM Directly via the Payments API

When you build your own UI, you select the method through `source.type` on
`POST /payments`. Most APMs are **redirect-based** and return `202 + Pending` with a
`_links.redirect` you send the customer to.

**iDEAL (bank redirect, Netherlands):**

```bash
curl https://api.sandbox.checkout.com/payments \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "source": { "type": "ideal", "bic": "INGBNL2A" },
    "amount": 1500,
    "currency": "EUR",
    "reference": "ORD-NL-77",
    "success_url": "https://example.com/success",
    "failure_url": "https://example.com/failure"
  }'
```

**Klarna (BNPL):**

```bash
curl https://api.sandbox.checkout.com/payments \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "source": { "type": "klarna", "account_holder": { "billing_address": { "country": "DE" } } },
    "amount": 10000,
    "currency": "EUR",
    "reference": "ORD-DE-204",
    "items": [
      { "name": "Wireless headphones", "quantity": 1, "unit_price": 10000, "total_amount": 10000 }
    ],
    "success_url": "https://example.com/success",
    "failure_url": "https://example.com/failure"
  }'
```

> **BNPL needs line items.** Methods like Klarna require an `items` array describing the
> cart so the provider can present the purchase and underwrite the loan.

### Common Source Types

| `source.type` | Method | Region | Typical flow |
|---------------|--------|--------|--------------|
| `ideal` | iDEAL | NL | Redirect |
| `klarna` | Klarna | EU, US | Redirect + items |
| `sofort` | Sofort | EU | Redirect |
| `bancontact` | Bancontact | BE | Redirect |
| `eps` | EPS | AT | Redirect |
| `p24` | Przelewy24 | PL | Redirect |
| `paypal` | PayPal | Global | Redirect / token |
| `applepay` | Apple Pay | Global | Wallet token |
| `googlepay` | Google Pay | Global | Wallet token |

### Apple Pay

Apple Pay yields an encrypted payment token from the device. You decrypt it (or let
Checkout.com decrypt it) and submit it as a `token` source. With Flow, this is automatic
once Apple Pay is enabled and the merchant domain is verified.

```bash
curl https://api.sandbox.checkout.com/payments \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "source": {
      "type": "applepay",
      "token_data": {
        "version": "EC_v1",
        "data": "BASE64_ENCRYPTED_PAYLOAD",
        "signature": "BASE64_SIGNATURE",
        "header": { "ephemeralPublicKey": "...", "publicKeyHash": "...", "transactionId": "..." }
      }
    },
    "amount": 4999,
    "currency": "USD",
    "reference": "ORD-APAY-9"
  }'
```

> **Domain verification:** Apple Pay on the web requires hosting Apple's
> domain-association file and registering your domain in the Dashboard before tokens
> will be accepted.

### Google Pay

Google Pay returns a signed token from the Google Pay API. Submit it as a `googlepay`
source with the `token_data` Google provides:

```json
{
  "source": {
    "type": "googlepay",
    "token_data": {
      "signature": "MEUCIQ...",
      "protocolVersion": "ECv2",
      "signedMessage": "{\"encryptedMessage\":\"...\",\"tag\":\"...\"}"
    }
  },
  "amount": 4999,
  "currency": "USD"
}
```

### Handling APM Outcomes

Because most APMs are asynchronous:

1. Submit the payment; expect `202 Pending` with `_links.redirect`.
2. Redirect the customer to the bank / wallet / BNPL provider.
3. The customer returns to your `success_url` or `failure_url`.
4. Confirm the **final** status with a webhook (`payment_captured`,
   `payment_declined`) and/or `GET /payments/{id}`.

> Some APMs are **not** capturable or voidable like cards; refunds may need to go
> through the gateway-model provider. Always check the method's behavior.

### Key Takeaways

- **APMs** include wallets, bank redirects, and BNPL; they sit alongside scheme cards
  in the same `POST /payments` call via `source.type`.
- APMs follow either a **collecting** or **gateway** model, which determines where
  settlement and refunds occur.
- **Flow** displays eligible methods automatically based on amount, currency, and
  country — the lowest-effort way to add APMs.
- BNPL methods like **Klarna** require an `items` array; **wallets** require domain
  verification (Apple Pay) or signed `token_data`.
- Most APMs are **asynchronous**: handle the redirect and confirm the final status via
  webhook or `GET /payments/{id}`.
