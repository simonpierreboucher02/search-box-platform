# Stripe
## 5. Stripe Checkout (Hosted)

**Stripe Checkout** is a prebuilt, conversion-optimized payment page that Stripe hosts and maintains. With minimal code you get a fully responsive page that supports cards, wallets (Apple Pay / Google Pay / Link), local payment methods, promotion codes, tax collection, and SCA — all kept up to date by Stripe. For most integrations it is the fastest and safest path to production.

### When to Use Checkout

| Choose Checkout when... | Choose Payment Element when... |
|-------------------------|-------------------------------|
| You want minimal code and fast launch | You need a fully custom in-page UI |
| A hosted/redirect page is acceptable | Payment must stay embedded in your flow |
| You want Stripe to own PCI surface and UI updates | You require pixel-level control |
| You want built-in tax, promo codes, shipping | You build those features yourself |

Checkout reduces your PCI burden to the simplest **SAQ A** because card entry happens entirely on Stripe's domain.

### How Checkout Works

1. Your server creates a **Checkout Session** (`cs_`) describing line items and a success/cancel URL.
2. You redirect the customer to the session's hosted page (or embed it).
3. The customer pays; Stripe handles authentication and method selection.
4. Stripe redirects back to your **success URL**.
5. Your backend fulfills the order from the **`checkout.session.completed`** webhook.

### Creating a One-Time-Payment Session

```js
// Node.js
const session = await stripe.checkout.sessions.create({
  mode: 'payment',
  line_items: [{
    price_data: {
      currency: 'usd',
      product_data: { name: 'T-shirt' },
      unit_amount: 2000, // $20.00
    },
    quantity: 1,
  }],
  success_url: 'https://example.com/success?session_id={CHECKOUT_SESSION_ID}',
  cancel_url: 'https://example.com/cart',
});

res.redirect(303, session.url);
```

```python
# Python
session = stripe.checkout.Session.create(
    mode="payment",
    line_items=[{
        "price_data": {
            "currency": "usd",
            "product_data": {"name": "T-shirt"},
            "unit_amount": 2000,
        },
        "quantity": 1,
    }],
    success_url="https://example.com/success?session_id={CHECKOUT_SESSION_ID}",
    cancel_url="https://example.com/cart",
)
print(session.url)
```

```bash
# curl
curl https://api.stripe.com/v1/checkout/sessions \
  -u "sk_test_...:" \
  -d mode=payment \
  -d "line_items[0][price_data][currency]"=usd \
  -d "line_items[0][price_data][product_data][name]"="T-shirt" \
  -d "line_items[0][price_data][unit_amount]"=2000 \
  -d "line_items[0][quantity]"=1 \
  -d success_url="https://example.com/success?session_id={CHECKOUT_SESSION_ID}" \
  -d cancel_url="https://example.com/cart"
```

### Using Predefined Prices

Instead of `price_data`, reference reusable **Price** objects (`price_`) created in the Dashboard or API. This is the norm for catalogs and subscriptions.

```js
line_items: [{ price: 'price_1Abc...', quantity: 1 }],
```

### Subscription Mode

Set `mode: 'subscription'` with a recurring Price to start a subscription through Checkout (see Chapter 6 for Billing details).

```js
const session = await stripe.checkout.sessions.create({
  mode: 'subscription',
  line_items: [{ price: 'price_monthly_pro', quantity: 1 }],
  success_url: 'https://example.com/welcome',
  cancel_url: 'https://example.com/pricing',
});
```

### Embedded Checkout

Beyond redirect mode, Checkout offers an **embedded** UI mounted on your own page. Create the session with `ui_mode: 'embedded'` and a `return_url`, then mount it with Stripe.js.

```js
// Server
const session = await stripe.checkout.sessions.create({
  ui_mode: 'embedded',
  mode: 'payment',
  line_items: [{ price: 'price_1Abc...', quantity: 1 }],
  return_url: 'https://example.com/return?session_id={CHECKOUT_SESSION_ID}',
});
res.json({ clientSecret: session.client_secret });
```

```js
// Client
const stripe = Stripe('pk_test_...');
const checkout = await stripe.initEmbeddedCheckout({
  fetchClientSecret: async () => {
    const r = await fetch('/create-checkout-session', { method: 'POST' });
    return (await r.json()).clientSecret;
  },
});
checkout.mount('#checkout');
```

### Built-In Conversion and Compliance Features

Enable these directly on the session — no extra code beyond a flag:

| Feature | Parameter |
|---------|-----------|
| Promotion codes | `allow_promotion_codes: true` |
| Automatic tax | `automatic_tax: { enabled: true }` |
| Collect shipping address | `shipping_address_collection` |
| Adjustable quantities | `line_items[].adjustable_quantity` |
| Customer email prefill | `customer_email` |
| Save card to a Customer | `customer` + `payment_intent_data.setup_future_usage` |

### Fulfillment: Always Use the Webhook

The success URL is for user experience, not for fulfilling orders — a dropped connection means the redirect may never fire. **Fulfill on the `checkout.session.completed` webhook**, and verify `payment_status === 'paid'` before granting goods.

```js
if (event.type === 'checkout.session.completed') {
  const session = event.data.object;
  if (session.payment_status === 'paid') {
    fulfillOrder(session.metadata.order_id);
  }
}
```

For asynchronous payment methods that settle later, also listen for `checkout.session.async_payment_succeeded`.

### Best Practices

- Keep the page focused — Checkout already omits navigation and distractions, which **converts better**.
- Enable **wallets and local payment methods** for flexibility and higher conversion.
- Use **clear, explicit pay buttons** and trust signals (Checkout provides these by default).
- Pass an `idempotency` key when creating sessions in retry-prone flows.
- Store your `order_id` in session `metadata` to reconcile in the webhook.

### Key Takeaways

- **Checkout** is a Stripe-hosted (or embeddable) prebuilt page; the lowest-effort, most secure integration for most businesses.
- Create a **Checkout Session** server-side with `line_items` and success/cancel URLs, then redirect or embed.
- Supports `payment` and `subscription` modes, predefined **Prices**, **embedded** UI, tax, promo codes, and shipping with simple flags.
- It minimizes PCI scope to **SAQ A** and stays current automatically.
- **Fulfill from `checkout.session.completed`** (checking `payment_status`), never from the success redirect alone.
