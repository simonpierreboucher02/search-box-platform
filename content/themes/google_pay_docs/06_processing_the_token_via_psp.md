# Google Pay
## 6. Processing the Payment Token via a PSP

Obtaining the token is only half the job. This document covers the **server side**: receiving the token from your client, forwarding it to a **Payment Service Provider (PSP)** in `PAYMENT_GATEWAY` mode, creating a charge, and handling the result. Examples use Stripe, Adyen, and Braintree, which are representative of the major PSPs.

### The Handoff from Client to Server

The client extracts `paymentMethodData.tokenizationData.token` and POSTs it to your backend. **Never charge from the client** — the client cannot be trusted with amounts or PSP secret keys.

```js
function processPayment(paymentData) {
  const token = paymentData.paymentMethodData.tokenizationData.token;
  return fetch('/api/checkout/googlepay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      googlePayToken: token,      // opaque ECv2 JSON string, sent verbatim
      cartId: currentCartId       // server re-derives the real amount
    })
  })
  .then(r => r.json())
  .then(result => {
    if (result.status === 'success') showSuccess();
    else showFailure(result.error);
  });
}
```

> **Security:** The amount to charge must be **computed on the server** from the cart, never taken from the client. Treat the token as a one-time payment credential.

### Pattern 1 — Stripe

In `PAYMENT_GATEWAY` mode with `gateway: 'stripe'`, the Google Pay token *is* a **Stripe token**. The decrypted result Stripe expects arrives inside the token; you reference it as a payment method.

```js
// Node.js (server) — Stripe
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

app.post('/api/checkout/googlepay', async (req, res) => {
  const { googlePayToken, cartId } = req.body;
  const amount = await getCartAmountInCents(cartId); // server-side source of truth

  // The Stripe-format token is nested in the Google Pay token's signedMessage.
  const parsed = JSON.parse(googlePayToken);
  const stripeToken = JSON.parse(parsed.signedMessage).id || googlePayToken;

  try {
    const intent = await stripe.paymentIntents.create({
      amount,
      currency: 'usd',
      confirm: true,
      payment_method_data: {
        type: 'card',
        card: { token: stripeToken }
      }
    });
    res.json({ status: 'success', id: intent.id });
  } catch (e) {
    res.json({ status: 'error', error: e.message });
  }
});
```

> Note: exact Stripe wiring depends on whether you use Stripe's own Google Pay support vs. the gateway token. Follow Stripe's current Google Pay guide; the principle — *server creates a PaymentIntent referencing the token* — is stable.

### Pattern 2 — Adyen

Adyen accepts the **entire Google Pay token** (base64-encoded) as `paymentMethod.googlePayToken` in a `/payments` call.

```java
// Java — Adyen
PaymentsRequest request = new PaymentsRequest();
Amount amount = new Amount().currency("EUR").value(getCartValueMinorUnits(cartId));
request.setAmount(amount);
request.setMerchantAccount("YourMerchantAccount");
request.setReference(orderId);

DefaultPaymentMethodDetails gpay = new DefaultPaymentMethodDetails();
gpay.setType("googlepay");
gpay.setGooglePayToken(googlePayTokenBase64); // the token from the client
request.setPaymentMethod(gpay);

PaymentsResponse response = checkout.payments(request);
// response.getResultCode() == Authorised | Refused | Error ...
```

### Pattern 3 — Braintree

Braintree's SDK accepts the Google Pay payload and produces a **nonce**, which you then use in a `transaction.sale`.

```ruby
# Ruby — Braintree
result = gateway.transaction.sale(
  amount: cart_amount(cart_id),
  payment_method_nonce: android_pay_nonce, # from Braintree client integration
  options: { submit_for_settlement: true }
)
result.success? ? { status: 'success', id: result.transaction.id }
              : { status: 'error', error: result.message }
```

### Decryption Path (DIRECT mode)

If you chose `DIRECT` (file 04), there is no gateway step. Your server **decrypts the token with Tink**, obtains the PAN/cryptogram, and submits it to your acquirer's card-processing API. This requires PCI L1. The flow:

```
client token --> your server (Tink decrypt) --> PAN + cryptogram
            --> acquirer authorization request --> auth response
```

### Result Handling & Idempotency

Every PSP returns one of three broad outcomes. Map them consistently:

| Outcome | Meaning | UX |
|---------|---------|-----|
| Authorized / success | Payment captured or held | Show confirmation, fulfill order |
| Refused / declined | Issuer declined | Ask user to try another method |
| Error / pending | Transient or async | Retry or poll; do not double-charge |

Use an **idempotency key** (e.g., the cart/order ID) on the PSP call so retries from network flakiness do not create duplicate charges:

```js
const intent = await stripe.paymentIntents.create(
  { amount, currency: 'usd', confirm: true, payment_method_data: {/*...*/} },
  { idempotencyKey: `order_${orderId}` }
);
```

### Tokens Are Single-Use and Short-Lived

A Google Pay token is intended for **one transaction** and carries a **`messageExpiration`**. Process it promptly (within minutes). Do not store the raw token for later reuse; if you need recurring payments, save a **PSP-side payment method / customer** after the first successful charge instead.

### End-to-End Sequence

```
Browser/App        Your Backend            PSP / Gateway
   |  token POST -->  |                        |
   |                  |  amount from cart      |
   |                  |  charge(token, amount) -->
   |                  |                        |  decrypt + authorize
   |                  |  <-- auth result       |
   |  <-- success/err |                        |
```

### Key Takeaways

- Forward the token from client to server and **charge on the server only**; derive the amount from the cart, never from the client.
- In `PAYMENT_GATEWAY` mode the token is consumed by your **PSP** — Stripe (PaymentIntent), Adyen (`googlePayToken` in `/payments`), Braintree (nonce → `transaction.sale`).
- In `DIRECT` mode you **decrypt with Tink** and submit to your acquirer (PCI L1 required).
- Map results to **authorized / declined / error** and use an **idempotency key** to prevent double charges.
- Google Pay tokens are **single-use** and have a **`messageExpiration`**; process promptly and save a **PSP payment method** for recurring billing.
- Always follow your **PSP's current Google Pay guide** for exact field names — the architecture is stable even as SDK details evolve.
