# Stripe
## 4. Accepting Payments with Payment Intents and the Payment Element

The modern, recommended way to accept custom payments on your own site is the **Payment Intents API** on the server paired with the **Payment Element** on the client. This combination handles dozens of payment methods, **SCA / 3D Secure** authentication, and asynchronous flows automatically. This chapter builds an end-to-end card payment.

### The Payment Intents Mental Model

A **PaymentIntent** (`pi_`) tracks the full lifecycle of collecting one payment. You create one per order/checkout session. It moves through statuses and ultimately produces at most one successful **Charge**.

| Status | Meaning |
|--------|---------|
| `requires_payment_method` | Created; no payment method attached yet |
| `requires_confirmation` | PaymentMethod attached; not yet confirmed |
| `requires_action` | Customer must authenticate (e.g. 3DS) |
| `processing` | Payment is being processed |
| `succeeded` | Money captured — fulfill the order |
| `requires_capture` | Authorized; awaiting manual capture |
| `canceled` | Abandoned or canceled |

Each PaymentIntent has a **`client_secret`** — a value unique to it that the browser uses to confirm the payment without ever seeing your secret key.

### Step 1: Create a PaymentIntent (Server)

Enable **automatic payment methods** so Stripe shows whatever methods you've turned on in the Dashboard (cards, wallets, local methods) without per-method code.

```js
// Node.js / Express
app.post('/create-payment-intent', async (req, res) => {
  const paymentIntent = await stripe.paymentIntents.create({
    amount: 2000,            // $20.00
    currency: 'usd',
    automatic_payment_methods: { enabled: true },
    metadata: { order_id: '6735' },
  });
  res.json({ clientSecret: paymentIntent.client_secret });
});
```

```python
# Python / Flask
@app.route("/create-payment-intent", methods=["POST"])
def create_payment_intent():
    intent = stripe.PaymentIntent.create(
        amount=2000,
        currency="usd",
        automatic_payment_methods={"enabled": True},
        metadata={"order_id": "6735"},
    )
    return {"clientSecret": intent.client_secret}
```

```bash
# Raw curl
curl https://api.stripe.com/v1/payment_intents \
  -u "sk_test_...:" \
  -d amount=2000 \
  -d currency=usd \
  -d "automatic_payment_methods[enabled]"=true
```

### Step 2: Render the Payment Element (Client)

Load **Stripe.js**, create an Elements instance with the client secret, and mount the **Payment Element** — a single drop-in UI that adapts to the buyer's region and your enabled methods.

```html
<script src="https://js.stripe.com/v3/"></script>
<form id="payment-form">
  <div id="payment-element"></div>
  <button id="submit">Pay</button>
  <div id="error-message"></div>
</form>
```

```js
const stripe = Stripe('pk_test_...'); // publishable key

const res = await fetch('/create-payment-intent', { method: 'POST' });
const { clientSecret } = await res.json();

const elements = stripe.elements({ clientSecret });
const paymentElement = elements.create('payment');
paymentElement.mount('#payment-element');
```

### Step 3: Confirm the Payment (Client)

On submit, call **`confirmPayment`**. Stripe handles any required authentication (3DS popup/redirect) and then returns the customer to your `return_url`.

```js
document.querySelector('#payment-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const { error } = await stripe.confirmPayment({
    elements,
    confirmParams: {
      return_url: 'https://example.com/order/complete',
    },
  });
  if (error) {
    document.querySelector('#error-message').textContent = error.message;
  }
  // On success the browser is redirected to return_url.
});
```

### Step 4: Fulfill via Webhook (Server)

**Do not** fulfill the order based on the redirect alone — the connection can drop and redirects can be skipped. Listen for the **`payment_intent.succeeded`** webhook as the authoritative signal (full details in Chapter 7).

```js
// Inside your verified webhook handler
if (event.type === 'payment_intent.succeeded') {
  const pi = event.data.object;
  fulfillOrder(pi.metadata.order_id);
}
```

### Saving Cards for Later

To reuse a card for future off-session charges (subscriptions, one-click reorder), attach a Customer and set `setup_future_usage`.

```python
intent = stripe.PaymentIntent.create(
    amount=2000,
    currency="usd",
    customer="cus_123",
    setup_future_usage="off_session",
    automatic_payment_methods={"enabled": True},
)
```

For collecting a card **without** an immediate charge, use a **SetupIntent** (`seti_`) — same client flow, but it saves the PaymentMethod for later.

### Authorize Now, Capture Later

For order flows that authorize first and capture on shipment, set `capture_method: 'manual'`, then capture within the authorization window.

```js
const pi = await stripe.paymentIntents.create({
  amount: 2000, currency: 'usd', capture_method: 'manual',
  automatic_payment_methods: { enabled: true },
});
// later...
await stripe.paymentIntents.capture('pi_123');
```

### Off-Session Charges

To charge a saved card when the customer isn't present:

```python
stripe.PaymentIntent.create(
    amount=2000, currency="usd",
    customer="cus_123",
    payment_method="pm_card_visa",
    off_session=True,
    confirm=True,
)
```

If the bank requires authentication, Stripe raises a `card_error` with `requires_action`, and you email the customer to complete it on-session.

### Key Takeaways

- **Payment Intents + Payment Element** is the recommended custom-checkout integration.
- Create the PaymentIntent **server-side** with `automatic_payment_methods` enabled; confirm it **client-side** with the `client_secret`.
- The PaymentIntent **status machine** drives the flow; `requires_action` means SCA/3DS is needed and Stripe handles the UI.
- **Fulfill orders from the `payment_intent.succeeded` webhook**, never from the redirect alone.
- Use **`setup_future_usage`** / **SetupIntents** to save cards, **manual capture** for auth-then-capture, and **`off_session`** for charging saved cards later.
