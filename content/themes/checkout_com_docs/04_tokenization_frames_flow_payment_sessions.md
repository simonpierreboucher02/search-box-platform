# Checkout.com
## 4. Tokenization (Frames), Flow & Payment Sessions

To avoid handling raw card numbers, you collect card data in the customer's browser or
app and exchange it for a **token** that you send to your server. This file covers the
three client-side technologies: **Flow** (recommended), **Payment Sessions** (the
server object that powers Flow), and **Frames** (legacy, deprecated 30 June 2026).

### Why Tokenize?

When card details are entered inside Checkout.com-hosted UI, they never touch your
server, which keeps you in the lowest **PCI DSS** scope (**SAQ A**). You receive a safe
reference instead of a PAN:

- **Single-use token** (`tok_...`) — valid for ~15 minutes, used once on a payment.
- **Payment instrument** (`src_...`) — long-lived, stored in the **Vault** for reuse.

### Flow: The Recommended Integration

**Flow** is a drop-in, pre-built UI component that renders card fields plus eligible
**APMs** and **wallets** automatically. It handles tokenization, 3DS, and many payment
methods through a single embed.

Flow is driven by a **Payment Session** created on your server. The two-part flow is:

```
SERVER                                   BROWSER
  |                                          |
  | 1. POST /payment-sessions  ------------> |
  |    (amount, currency, customer)          |
  |                                          |
  | <----- returns PaymentSession ---------- |
  |                                          |
  |                            2. Mount Flow with the session
  |                            3. Customer pays; Flow tokenizes + handles 3DS
  |                                          |
  | <----- 4. webhook / GET payment -------- |
```

### Step 1 — Create a Payment Session (Server)

```bash
curl https://api.sandbox.checkout.com/payment-sessions \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 6540,
    "currency": "USD",
    "reference": "ORD-2024-0918",
    "billing": { "address": { "country": "US" } },
    "customer": { "email": "ada@example.com", "name": "Ada Lovelace" },
    "success_url": "https://example.com/success",
    "failure_url": "https://example.com/failure"
  }'
```

**Response (truncated):**

```json
{
  "id": "ps_2Bey0utG6h4PvVo5xl6nWMqzkst",
  "payment_session_token": "YViwQ45anYDhE...truncated...",
  "payment_session_secret": "pss_5d7e...",
  "_links": { "self": { "href": ".../payment-sessions/ps_..." } }
}
```

### Step 2 — Mount Flow (Browser)

Load the Web Components SDK, initialize with your **public key** and the
**Payment Session** returned above, then mount the Flow component.

```html
<script src="https://checkout-web-components.checkout.com/index.js"></script>
<div id="flow-container"></div>

<script type="module">
  const paymentSession = await fetch('/create-payment-session', { method: 'POST' })
    .then((r) => r.json());

  const checkout = await CheckoutWebComponents({
    publicKey: 'pk_sbox_xxxxxxxxxxxxxxxxxxxx',
    environment: 'sandbox',
    paymentSession,
    onPaymentCompleted: (_component, paymentResponse) => {
      window.location.href = '/order/' + paymentResponse.id;
    },
    onError: (component, error) => {
      console.error('Flow error', component.type, error);
    },
  });

  const flow = checkout.create('flow');
  flow.mount('#flow-container');
</script>
```

Flow submits the payment directly using the session, so you typically do **not** need to
call `POST /payments` yourself for the card path — the session handles authorization and
3DS. Confirm the result with a webhook or `GET /payments/{id}`.

### Tokenize Without Paying

You can also use Flow (or Frames) purely to **tokenize and store** a card without
charging it — useful for saving a card on file. This requires the public key scopes
`payment-sessions:pay` and `vault-tokenization`. The resulting token can be used later
to create a stored **payment instrument** (see file 06 on stored credentials usage).

### Frames (Legacy — Deprecated 30 June 2026)

**Frames** renders card fields inside secure **iframes** and emits a single-use token
through the `cardTokenized` event. It is being **deprecated on 30 June 2026**; use Flow
for new builds and plan migration for existing ones.

```html
<script src="https://cdn.checkout.com/js/framesv2.min.js"></script>
<form method="POST" id="payment-form">
  <div class="card-frame"></div>
  <button id="pay-button" disabled>Pay</button>
</form>

<script>
  Frames.init('pk_sbox_xxxxxxxxxxxxxxxxxxxx');

  Frames.addEventHandler(Frames.Events.CARD_VALIDATION_CHANGED, (e) => {
    document.getElementById('pay-button').disabled = !Frames.isCardValid();
  });

  document.getElementById('payment-form').addEventListener('submit', (e) => {
    e.preventDefault();
    Frames.submitCard();
  });

  Frames.addEventHandler(Frames.Events.CARD_TOKENIZED, (event) => {
    // event.token is a tok_... — POST it to your server, then call POST /payments
    fetch('/charge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: event.token }),
    });
  });
</script>
```

On the server you then exchange the token for a payment exactly as in file 03
(`source.type = "token"`).

### Direct Tokenization via the Tokens API

For mobile or custom UIs, raw card data can be exchanged for a single-use token using
the **public key** against the Tokens endpoint (this keeps your server out of scope):

```bash
curl https://api.sandbox.checkout.com/tokens \
  -H "Authorization: pk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "type": "card",
    "number": "4242424242424242",
    "expiry_month": 12,
    "expiry_year": 2027,
    "cvv": "100"
  }'
```

> The Tokens API is intended for SDKs/native apps. Web should use **Flow** so card
> fields are rendered by Checkout.com, never your own DOM.

### Choosing the Right Approach

| Approach | UI ownership | PCI scope | Status |
|----------|--------------|-----------|--------|
| **Flow** | Checkout.com renders | SAQ A | Recommended |
| **Payment Sessions + custom UI** | You render, CKO tokenizes | SAQ A | Supported |
| **Frames** | Iframes (CKO renders fields) | SAQ A | **Deprecated 2026-06-30** |
| **Tokens API (raw card)** | You collect | SAQ A (SDK) / SAQ D (web) | Mobile/SDK only |

### Key Takeaways

- Tokenization keeps card data off your server, holding you at **PCI SAQ A**.
- **Flow** is the recommended integration; it is driven by a server-created
  **Payment Session** (`ps_...` + `payment_session_token`).
- **Single-use tokens** (`tok_...`) are short-lived and used once; **payment
  instruments** (`src_...`) are stored in the **Vault** for reuse.
- **Frames is deprecated on 30 June 2026** — migrate to Flow.
- Flow's public key needs `payment-sessions:pay` and `vault-tokenization` scopes.
