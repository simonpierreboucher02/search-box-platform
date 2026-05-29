# Coinbase Commerce
## 4. Hosted Checkout & Payment Buttons

Once you have created a charge, the customer needs somewhere to actually pay. Coinbase Commerce provides a **hosted checkout** page plus drop-in **payment buttons**, so you never handle wallets, private keys, or onchain transactions yourself. This chapter covers the customer-facing surface.

### The hosted checkout page

Every charge returns a **`hosted_url`** of the form:

```
https://commerce.coinbase.com/charges/<CODE>
```

Redirecting the customer there opens a Coinbase-hosted page that:

- Displays the charge `name`, `description`, and amount.
- Lets the customer choose a **wallet** (Coinbase Wallet, MetaMask, WalletConnect-compatible wallets, or pay from a Coinbase account).
- Lets them select a **supported asset/network** to pay with.
- Handles the onchain transaction and confirmation.
- Redirects to your `redirect_url` on success or `cancel_url` on cancel.

Because the page is hosted by Coinbase, your integration has **zero PCI scope** and no key-management burden.

#### Redirect flow (server-driven)

```javascript
// Express route: create a charge then redirect
app.post('/checkout', async (req, res) => {
  const charge = await createCharge({
    name: 'Premium Plan',
    description: 'One month of premium access',
    amount: '20.00',
    metadata: { order_id: req.body.orderId, user_id: req.user.id },
  });

  // Persist the mapping for later reconciliation
  await db.orders.update(req.body.orderId, { chargeId: charge.id });

  res.redirect(charge.hosted_url);
});
```

> **Critical:** the `redirect_url` only tells you the customer *returned*. It is **not** proof of payment. Always confirm via the **webhook** (chapter 7) or a server-side charge retrieval before fulfilling.

### Payment buttons

For storefronts that prefer a no-redirect experience, Commerce offers **payment buttons** — prebuilt embeddable buttons that open the checkout in a modal or new tab.

There are two common patterns:

1. **Dashboard-created buttons** — create a reusable "checkout" / payment button in the dashboard and embed the provided snippet. Good for fixed catalog items.
2. **Charge-backed buttons** — dynamically create a charge server-side, then render a button that links to its `hosted_url`. Good for dynamic carts.

#### A simple charge-backed button (HTML)

```html
<a class="pay-with-crypto"
   href="https://commerce.coinbase.com/charges/66BEOV2A"
   target="_blank" rel="noopener">
  Pay with Crypto
</a>
```

#### Generating the button dynamically (client + server)

```javascript
// Front-end: ask your server for a fresh charge, then open checkout
async function payWithCrypto(orderId) {
  const res = await fetch('/api/create-charge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId }),
  });
  const { hostedUrl } = await res.json();
  window.location.href = hostedUrl; // or window.open(hostedUrl)
}
```

```javascript
// Server: expose a minimal endpoint that returns only the hosted_url
app.post('/api/create-charge', async (req, res) => {
  const charge = await createCharge({
    name: 'Cart checkout',
    description: `Order ${req.body.orderId}`,
    amount: await cartTotal(req.body.orderId),
    metadata: { order_id: req.body.orderId },
  });
  res.json({ hostedUrl: charge.hosted_url });
});
```

Never expose your API key to the browser — the server creates the charge and returns only the public `hosted_url`.

### Customizing the checkout

You influence the customer experience through charge fields:

| Field | Effect on checkout |
|-------|--------------------|
| `name` | Title shown at the top of the page |
| `description` | Sub-text describing the purchase |
| `local_price` | Amount displayed and required |
| `pricing_type` | `no_price` shows an amount-entry field (see chapter 5) |
| `redirect_url` | Destination after a successful payment |
| `cancel_url` | Destination if the customer cancels |

Branding (logo, colors) is configured at the account level in the **dashboard**, not per charge.

### Handling the return

Design your `redirect_url` page to be optimistic but not authoritative:

```javascript
// /success?code=66BEOV2A
app.get('/success', async (req, res) => {
  const charge = await getCharge(req.query.code);
  const latest = charge.timeline.at(-1)?.status;

  if (latest === 'COMPLETED' || latest === 'RESOLVED') {
    return res.render('thank-you', { charge });
  }
  // Payment may still be confirming onchain — show a pending state
  return res.render('payment-pending', { charge });
});
```

This pattern gracefully covers the case where the customer lands on your page before the onchain confirmation (and thus the webhook) has arrived.

### Mobile and wallet UX notes

- The hosted page is responsive and supports mobile wallet deep links.
- Customers paying on **Base** typically see confirmation in a couple of seconds.
- Customers paying on slower networks may experience a brief **pending** window — communicate this in your UI.

### Key Takeaways

- Redirect customers to the charge's **`hosted_url`** for a fully hosted, zero-PCI checkout.
- **Payment buttons** can be dashboard-created (static) or charge-backed (dynamic); always create the charge server-side and expose only the `hosted_url`.
- The **`redirect_url` is not proof of payment** — confirm via webhook or server-side retrieval before fulfilling.
- Customize the checkout copy via charge fields; configure branding at the **account level** in the dashboard.
- Build your success page to handle a brief **pending** window for in-flight onchain confirmations.
