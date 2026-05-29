# Mollie
## 8. Refunds, Captures & Chargebacks

Money does not only flow one way. This chapter covers giving money back
(**refunds**), settling reserved funds (**captures**), and handling disputes
initiated by the customer (**chargebacks**).

### Refunds

A **refund** returns funds for a `paid` payment to the customer, via the same
method where possible (back to the card or bank account). Refunds are created
with the **Refunds API**.

#### Full refund

```bash
curl -X POST https://api.mollie.com/v2/payments/tr_5B8cwPMGnU6qLbRvo7qEZo/refunds \
  -H "Authorization: Bearer test_YourTestApiKey" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": {"currency": "EUR", "value": "10.00"},
    "description": "Customer returned item"
  }'
```

#### Partial refund

Just pass a smaller `amount`. You can issue multiple partial refunds until the
total refunded equals the original payment.

```bash
curl -X POST https://api.mollie.com/v2/payments/tr_5B8cwPMGnU6qLbRvo7qEZo/refunds \
  -H "Authorization: Bearer test_YourTestApiKey" \
  -H "Content-Type: application/json" \
  -d '{"amount": {"currency": "EUR", "value": "2.50"}}'
```

**Node.js**

```javascript
const refund = await mollie.paymentRefunds.create({
  paymentId: 'tr_5B8cwPMGnU6qLbRvo7qEZo',
  amount: { currency: 'EUR', value: '10.00' },
  description: 'Customer returned item',
});
```

#### Refund statuses

| Status | Meaning |
|--------|---------|
| `queued` | Accepted but not yet started (e.g. waiting for funds). |
| `pending` | Being processed. |
| `processing` | In progress, can no longer be canceled. |
| `refunded` | Completed; the customer has the money. |
| `failed` | Could not be processed. |

A refund in `queued`/`pending` can sometimes be **canceled** with `DELETE`
before it processes:

```bash
curl -X DELETE https://api.mollie.com/v2/payments/tr_xxx/refunds/re_yyy \
  -H "Authorization: Bearer test_YourTestApiKey"
```

#### Refund rules

- You can only refund a **`paid`** payment, and only up to the **paid amount**
  minus already-refunded amounts.
- You need a **sufficient balance** with Mollie; if not, the refund may be
  `queued` until funds are available.
- For payments created with the legacy **Orders API**, use the **order refund**
  endpoint so refunds map to specific lines (see file 05).
- Set a `webhookUrl`/listen for refund webhooks to track when the refund
  actually completes.

### Captures (authorize then capture)

Some methods use an **authorize-then-capture** model: the first step reserves
funds (`authorized`), and a later **capture** actually collects them. This is
used by pay-later methods such as **Klarna Pay later** and **Klarna Slice it**.

Create the payment with capture mode so it becomes `authorized` rather than
immediately `paid`, then capture when you ship.

```bash
# Capture the full authorized amount
curl -X POST https://api.mollie.com/v2/payments/tr_xxx/captures \
  -H "Authorization: Bearer test_YourTestApiKey" \
  -H "Content-Type: application/json" \
  -d '{"amount": {"currency": "EUR", "value": "100.00"}}'
```

| Concept | Meaning |
|---------|---------|
| **Authorize** | Reserve funds; payment status `authorized`. |
| **Capture** | Collect the (full or partial) reserved amount. |
| **Partial capture** | Capture less than authorized (e.g. partial shipment). |
| **Void / release** | Letting an authorization expire releases the hold. |

> With the legacy Orders API, capture is triggered by **creating a shipment**
> (file 05). With the Payments API, you call the **Captures API** directly.

Capture only what you fulfil. Capturing less than authorized releases the rest;
you generally cannot capture **more** than was authorized.

### Chargebacks

A **chargeback** is a dispute the customer raises with their bank/card issuer
(for example "item never arrived"). It reverses a previously paid amount. They
mainly occur with **credit card** and **SEPA Direct Debit**.

You cannot create chargebacks (the customer's bank does), but you can **list**
and **retrieve** them and react via webhooks.

```bash
# List chargebacks for a payment
curl https://api.mollie.com/v2/payments/tr_5B8cwPMGnU6qLbRvo7qEZo/chargebacks \
  -H "Authorization: Bearer test_YourTestApiKey"

# All chargebacks across your organization
curl https://api.mollie.com/v2/chargebacks \
  -H "Authorization: Bearer test_YourTestApiKey"
```

```json
{
  "resource": "chargeback",
  "id": "chb_n9z0tp",
  "amount": {"currency": "EUR", "value": "-10.00"},
  "paymentId": "tr_5B8cwPMGnU6qLbRvo7qEZo",
  "reason": {"code": "AC01", "description": "Incorrect account number"},
  "createdAt": "2026-05-20T09:00:00+00:00"
}
```

Note the **negative amount** (money leaving your account) and the **`reason`**
code, which explains the dispute.

#### Reacting to chargebacks

- Treat a chargeback webhook as a financial reversal: the funds are clawed back.
- Update your records, revoke access/fulfilment where appropriate, and gather
  evidence if the scheme allows representment.
- High chargeback rates can put your account at risk, so monitor them and
  reduce fraud upstream (3-D Secure, address checks).

### How they relate

| Action | Who triggers | Direction | API |
|--------|--------------|-----------|-----|
| **Refund** | You | Money to customer | Refunds API |
| **Capture** | You | Reserved -> collected | Captures API |
| **Chargeback** | Customer's bank | Money clawed back | Read-only |

### Key Takeaways

- **Refunds** are created on a **`paid`** payment via the Refunds API; partials
  are allowed up to the paid amount; track via refund statuses/webhooks.
- Queued/pending refunds may be **cancelable**; refunds need sufficient
  **balance**.
- **Captures** settle **authorized** funds for authorize-capture methods
  (Klarna Pay later / Slice it); capture only what you fulfil.
- Orders-API payments capture via **shipments** and refund via **order
  refunds**; Payments-API uses the **Captures/Refunds APIs** directly.
- **Chargebacks** are customer-initiated reversals (card, SEPA DD); you can
  only **read** them — react via webhooks and minimize them with fraud
  controls.
