# Mollie
## 7. Webhooks & Payment Status

Webhooks are how Mollie tells your server that a payment's status changed. They
are the **source of truth** for fulfilment. This chapter covers how Mollie's
webhooks work, how to handle them safely, and the full status model.

### Why webhooks, not the redirect

After checkout, Mollie redirects the customer to your `redirectUrl` — but the
customer might close the tab first, and bank-transfer/direct-debit results
arrive minutes or days later. The **webhook always fires** for status changes,
so it is the only reliable trigger for granting access or shipping goods.

### How a Mollie webhook works

Mollie's classic webhook is intentionally minimal. When a payment changes
status, Mollie sends an HTTP **POST** to your `webhookUrl` with a single form
field: the payment **`id`**.

```
POST /webhooks/mollie HTTP/1.1
Content-Type: application/x-www-form-urlencoded

id=tr_5B8cwPMGnU6qLbRvo7qEZo
```

The body does **not** contain the status. You must **fetch the payment** from
the API to get the authoritative current status. This is by design: it prevents
spoofing, because anyone could POST an id, but only you (with your API key) can
read the real status.

### Reference webhook handler

**Node.js (Express)**

```javascript
app.post('/webhooks/mollie', async (req, res) => {
  const paymentId = req.body.id;
  if (!paymentId) return res.status(400).end();

  try {
    // Fetch the real status from Mollie (never trust the POST body alone)
    const payment = await mollie.payments.get(paymentId);

    const order = await db.findOrderByPaymentId(payment.id);
    if (!order) return res.status(200).end(); // unknown id: ack and move on

    if (payment.isPaid() && order.status !== 'fulfilled') {
      await fulfilOrder(order);          // idempotent: guard on current state
    } else if (payment.isFailed() || payment.hasFailed?.()) {
      await markOrderFailed(order);
    } else if (payment.status === 'expired' || payment.status === 'canceled') {
      await markOrderClosed(order, payment.status);
    }

    // ALWAYS 200 once handled, so Mollie stops retrying
    return res.status(200).end();
  } catch (err) {
    // Non-2xx -> Mollie retries later
    console.error('Mollie webhook error', err);
    return res.status(500).end();
  }
});
```

**PHP**

```php
<?php
$paymentId = $_POST['id'] ?? null;
if (!$paymentId) { http_response_code(400); exit; }

$payment = $mollie->payments->get($paymentId);
$order   = $db->findOrderByPaymentId($payment->id);

if ($order && $payment->isPaid() && $order['status'] !== 'fulfilled') {
    fulfilOrder($order); // idempotent
}

http_response_code(200); // acknowledge
```

### The four rules of webhook handling

1. **Always fetch the payment.** The POST body only has the `id`; get the real
   status via the API.
2. **Respond `200 OK`.** Any non-2xx (or a timeout) makes Mollie **retry** with
   backoff. Return 200 only after you have stored the result.
3. **Be idempotent.** Mollie may call the same webhook multiple times for the
   same status. Guard every action against the order's current state so you
   never ship twice or double-grant access.
4. **Be fast.** Do the minimum synchronously (lookup + status check). Push slow
   work (emails, invoices) to a background job and still return 200 quickly.

### Payment status model

| Status | Meaning | Final? | Action |
|--------|---------|--------|--------|
| `open` | Awaiting payment. | No | Wait. |
| `pending` | Started, awaiting confirmation. | No | Wait. |
| `authorized` | Funds reserved (capture flow). | No | Capture, then fulfil. |
| `paid` | Money received. | Yes | **Fulfil.** |
| `canceled` | Customer canceled. | Yes | Close order. |
| `expired` | No payment before expiry. | Yes | Close order. |
| `failed` | Attempt failed. | Yes | Notify / retry. |

Only `paid` (or `authorized` when you then capture) should trigger fulfilment.

### Webhooks fire for other resources too

The same pattern applies beyond payments. You can set a `webhookUrl` on:

- **Subscriptions** — called for each generated recurring payment.
- **Refunds** — when a refund changes status.
- **Orders** — when an order or its lines change status (legacy).

Each delivers an `id`; fetch the resource to read its state.

### Next-generation webhooks

Mollie has been rolling out an **account-level "next-gen" webhooks** system
where you register a single endpoint and subscribe to **event types** (for
example `payment.paid`, `payment.failed`). These events are **signed**, letting
you verify authenticity via a signature header instead of (or in addition to)
re-fetching. The classic per-payment `webhookUrl` described above remains fully
supported; favour **one endpoint handling all relevant events** rather than
many narrow subscriptions.

### Reconciliation as a safety net

Webhooks can be missed (downtime, deploys). Run a periodic **reconciliation
job** that lists recent payments and re-checks any order stuck in a non-final
state, then applies the correct outcome. Combined with idempotent handlers,
this guarantees eventual consistency.

```javascript
// Hourly: catch anything the webhook missed
const stale = await db.ordersAwaitingPayment({ olderThanMinutes: 30 });
for (const o of stale) {
  const p = await mollie.payments.get(o.paymentId);
  if (p.isPaid() && o.status !== 'fulfilled') await fulfilOrder(o);
}
```

### Testing webhooks

- Use a tunnel (**ngrok**) so Mollie can reach your local server over HTTPS.
- In **test mode**, choose the resulting status on the checkout to drive each
  branch (paid, failed, expired).
- Verify your handler is **idempotent** by replaying the same `id` twice.

### Key Takeaways

- The webhook POST contains only the payment **`id`**; always **fetch the
  payment** for the authoritative status.
- Return **`200 OK`** only after processing; non-2xx triggers Mollie
  **retries**.
- Handlers must be **idempotent** and **fast** (offload slow work).
- Fulfil on **`paid`** (or capture then fulfil on `authorized`); close on
  `expired`/`canceled`; notify on `failed`.
- Webhooks also serve subscriptions, refunds and orders; **next-gen signed
  event webhooks** add verifiable signatures.
- Add a **reconciliation job** as a safety net for missed webhooks.
