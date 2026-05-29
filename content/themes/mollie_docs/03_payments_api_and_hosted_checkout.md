# Mollie
## 3. The Payments API & the Hosted Checkout Redirect Flow

The **Payments API** is the heart of Mollie. A *payment* represents a single
charge and carries an amount, a description, redirect/webhook URLs and a
status. This chapter walks through creating a payment, redirecting to the
hosted checkout, returning the customer, and fetching the result.

### Creating a payment

Send a `POST` to `/v2/payments`. The minimum is an **amount**, a
**description**, and a **redirectUrl**; almost always you also supply a
**webhookUrl**.

```bash
curl -X POST https://api.mollie.com/v2/payments \
  -H "Authorization: Bearer test_YourTestApiKey" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": {
      "currency": "EUR",
      "value": "10.00"
    },
    "description": "Order #12345",
    "redirectUrl": "https://shop.example.com/order/12345",
    "cancelUrl": "https://shop.example.com/cart",
    "webhookUrl": "https://shop.example.com/webhooks/mollie",
    "metadata": {
      "order_id": "12345"
    }
  }'
```

#### Key parameters

| Parameter | Required | Notes |
|-----------|----------|-------|
| `amount.currency` / `amount.value` | Yes | `value` is a **string** with the correct decimals, e.g. `"10.00"`. |
| `description` | Yes | Shown on the customer's bank/card statement (<= 255 chars). |
| `redirectUrl` | Yes* | Where the customer returns after checkout. |
| `cancelUrl` | No | Where the customer goes if they explicitly cancel. |
| `webhookUrl` | No | Endpoint Mollie calls on status changes. Strongly recommended. |
| `method` | No | Pre-select a method (or array of methods to show). |
| `metadata` | No | Up to ~1 kB of your own JSON, echoed back to you. |
| `sequenceType` | No | `oneoff` (default), `first`, or `recurring`. |
| `customerId` | No | Required for recurring (see file 06). |
| `profileId` | No | Required with OAuth/OAT tokens. |
| `lines` | Conditional | Order line items; required for Klarna, Billie, in3, Riverty, vouchers. |
| `billingAddress` | Conditional | Required by some pay-later methods. |

> `redirectUrl` is required for web payments. It is optional only for special
> flows such as recurring charges that never see a checkout.

> **Amounts are strings, not numbers.** `"10.00"` is correct; `10` or `10.0`
> will be rejected for EUR. The number of decimals must match the currency.

### The payment response

```json
{
  "resource": "payment",
  "id": "tr_5B8cwPMGnU6qLbRvo7qEZo",
  "mode": "test",
  "status": "open",
  "amount": { "currency": "EUR", "value": "10.00" },
  "description": "Order #12345",
  "redirectUrl": "https://shop.example.com/order/12345",
  "webhookUrl": "https://shop.example.com/webhooks/mollie",
  "metadata": { "order_id": "12345" },
  "createdAt": "2026-05-29T10:00:00+00:00",
  "_links": {
    "self": { "href": "https://api.mollie.com/v2/payments/tr_5B8cwPMGnU6qLbRvo7qEZo" },
    "checkout": { "href": "https://www.mollie.com/checkout/select-method/5B8cwP" }
  }
}
```

Two fields matter most:

- **`id`** (`tr_...`) — store this against your order so you can reconcile
  later.
- **`_links.checkout.href`** — the **hosted checkout** URL.

### Redirecting to the hosted checkout

Send the customer to `_links.checkout.href`. Use an **HTTP GET** redirect with
status **303 See Other**. Do **not** use POST: some methods and iDEAL issuers
break with a POST redirect.

```php
<?php
$payment = $mollie->payments->create([
    'amount'      => ['currency' => 'EUR', 'value' => '10.00'],
    'description' => 'Order #12345',
    'redirectUrl' => 'https://shop.example.com/order/12345',
    'webhookUrl'  => 'https://shop.example.com/webhooks/mollie',
    'metadata'    => ['order_id' => '12345'],
]);

// Persist the Mollie payment id against your order:
$db->save('12345', $payment->id);

// 303 redirect to the hosted checkout:
header('Location: ' . $payment->getCheckoutUrl(), true, 303);
exit;
```

On the hosted checkout the customer picks a method (unless you pre-set
`method`), authenticates with their bank/card (handling **SCA** for you), and
pays. Mollie then sends them to your `redirectUrl`.

### Handling the return

The `redirectUrl` is **not** a status signal. When the customer lands there,
look up the payment by the stored `id` and render based on its current status:

```javascript
app.get('/order/:id', async (req, res) => {
  const paymentId = await db.getPaymentId(req.params.id);
  const payment = await mollie.payments.get(paymentId);

  if (payment.isPaid()) {
    return res.render('thank-you');
  } else if (payment.isOpen() || payment.isPending()) {
    return res.render('payment-processing'); // not final yet
  } else {
    return res.render('payment-failed', { status: payment.status });
  }
});
```

Because the customer may never return (they could close the tab), the actual
**fulfilment** must be triggered by the webhook, not by this page.

### Payment statuses

| Status | Meaning | Final? |
|--------|---------|--------|
| `open` | Created, awaiting payment. | No |
| `pending` | Started but awaiting confirmation (e.g. some bank transfers). | No |
| `authorized` | Funds reserved, not yet captured. | No |
| `paid` | Money received. **Fulfil now.** | Yes |
| `canceled` | Customer canceled. | Yes |
| `expired` | No payment before expiry. | Yes |
| `failed` | Payment attempt failed. | Yes |

Only `paid` (and `authorized` for capture flows) should trigger fulfilment.
File 07 covers webhook-driven status handling in depth.

### Fetching and listing payments

```bash
# Single payment
curl https://api.mollie.com/v2/payments/tr_5B8cwPMGnU6qLbRvo7qEZo \
  -H "Authorization: Bearer test_YourTestApiKey"

# Paginated list (cursor-based)
curl "https://api.mollie.com/v2/payments?limit=50" \
  -H "Authorization: Bearer test_YourTestApiKey"
```

Mollie uses **cursor pagination**: responses include `_links.next` with the
URL for the next page rather than offset/page numbers.

### Canceling a payment

A payment can be canceled only while it is still cancelable (typically `open`
and supporting cancellation):

```bash
curl -X DELETE https://api.mollie.com/v2/payments/tr_5B8cwPMGnU6qLbRvo7qEZo \
  -H "Authorization: Bearer test_YourTestApiKey"
```

### Key Takeaways

- Create payments at `POST /v2/payments`; the minimum is **amount +
  description + redirectUrl**, plus a **webhookUrl** in practice.
- **`amount.value` is a string** with currency-correct decimals.
- Redirect the customer to **`_links.checkout`** using a **303 GET** redirect,
  never POST.
- On the `redirectUrl`, **re-fetch the payment** to decide what to show; the
  redirect itself is not authoritative.
- Fulfil only on **`paid`** (or `authorized` for capture flows), driven by the
  webhook.
- Listing uses **cursor pagination** via `_links.next`.
