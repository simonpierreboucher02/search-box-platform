# Paddle
## 4. Paddle.js & the Checkout (Overlay & Inline)

The **checkout** is where your customer actually pays. Paddle provides a hosted, PCI-compliant checkout that you embed with **Paddle.js**, a lightweight JavaScript library. Because Paddle is the Merchant of Record, the checkout collects payment, calculates tax, and shows Paddle's legal entity on the receipt — you never touch card data.

Paddle.js offers two presentation modes:

- **Overlay checkout** — a modal that pops over your page. Fastest to ship.
- **Inline checkout** — the checkout embedded directly inside your page in an iframe, fully styled to match your brand.

### Loading and Initializing Paddle.js

Always load the v2 library from Paddle's CDN and initialize it with your **client-side token**.

```html
<script src="https://cdn.paddle.com/paddle/v2/paddle.js"></script>
<script>
  // Sandbox only — remove in production
  Paddle.Environment.set("sandbox");

  Paddle.Initialize({
    token: "test_xxxxxxxxxxxxxxxxxxxxxxxxxx"
  });
</script>
```

`Paddle.Initialize()` must be called once before opening any checkout. The `token` is the publishable client-side token — never put an API key here.

### Overlay Checkout

The overlay is the simplest integration: call `Paddle.Checkout.open()` with one or more items (each a `priceId` and `quantity`).

```html
<button id="buy">Buy Premium</button>

<script>
  document.getElementById("buy").addEventListener("click", () => {
    Paddle.Checkout.open({
      items: [
        { priceId: "pri_01h...", quantity: 1 }
      ]
    });
  });
</script>
```

Paddle handles currency detection, tax, payment method selection, and the receipt automatically.

### A Richer Overlay Call

`Paddle.Checkout.open()` accepts customer info, custom data, discounts, and per-checkout settings:

```js
Paddle.Checkout.open({
  items: [
    { priceId: "pri_monthly", quantity: 1 },
    { priceId: "pri_addon", quantity: 2 }
  ],
  customer: {
    email: "customer@example.com",
    address: { countryCode: "US", postalCode: "10001" }
  },
  discountCode: "LAUNCH20",
  customData: { user_id: "usr_123", plan: "premium" },
  settings: {
    displayMode: "overlay",
    theme: "light",
    locale: "en",
    successUrl: "https://example.com/welcome"
  }
});
```

`customData` is invaluable: it travels through to the resulting transaction and the webhook, letting your backend link the payment back to your own user record.

### Inline Checkout

For a branded, on-page experience, set `displayMode: "inline"` in the **default settings** at initialization and provide a target element. Paddle renders the checkout into the element you name in `frameTarget`.

```html
<div class="checkout-container"></div>

<script>
  Paddle.Initialize({
    token: "test_xxxxxxxxxxxxxxxxxxxxxxxxxx",
    checkout: {
      settings: {
        displayMode: "inline",
        frameTarget: "checkout-container",
        frameInitialHeight: 450,
        frameStyle: "width:100%; min-width:312px; background:transparent; border:none;"
      }
    }
  });

  // Opening with displayMode inline renders into the target element
  Paddle.Checkout.open({
    items: [{ priceId: "pri_01h...", quantity: 1 }]
  });
</script>
```

Key inline settings:

| Setting              | Purpose                                              |
|----------------------|-----------------------------------------------------|
| `displayMode`        | Set to `"inline"`.                                   |
| `frameTarget`        | CSS class of the container element to render into.   |
| `frameInitialHeight` | Starting iframe height in pixels.                    |
| `frameStyle`         | Inline CSS applied to the iframe.                    |

### Reacting to Checkout Events

Paddle.js emits **events** throughout the checkout. Register a handler with the `eventCallback` option at initialization to update your UI (e.g. show an order summary or react to completion).

```js
Paddle.Initialize({
  token: "test_xxxx",
  eventCallback: (event) => {
    switch (event.name) {
      case "checkout.loaded":
        console.log("Checkout opened");
        break;
      case "checkout.completed":
        console.log("Payment complete", event.data);
        // Optional: redirect to a thank-you page
        break;
      case "checkout.closed":
        console.log("Checkout dismissed");
        break;
    }
  }
});
```

Useful event names include `checkout.loaded`, `checkout.customer.created`, `checkout.payment.selected`, `checkout.completed`, and `checkout.error`.

### Critical: Do Not Fulfill on the Client

The `checkout.completed` event tells your **frontend** the payment succeeded, which is fine for showing a success screen or redirecting. But it must **never** be the trigger for granting access, because a malicious user can fire it from the console.

> Always provision accounts, grant licenses, and unlock features from your **backend** in response to the `transaction.completed` and `subscription.created` **webhooks** (covered in file 08). The client event is for UX only.

### Pre-filling and Authenticated Checkouts

You can pre-fill the customer's email and address so they skip data entry. For **returning customers**, generate a `customerAuthToken` server-side and pass it to `Paddle.Checkout.open()` so the customer sees their **saved payment methods**:

```js
Paddle.Checkout.open({
  customerAuthToken: "ctmtok_01h...", // generated via the API
  items: [{ priceId: "pri_01h...", quantity: 1 }]
});
```

### Localization

Pass `locale` in settings to render the checkout in the customer's language (e.g. `"de"`, `"fr"`, `"es"`). Paddle auto-detects currency from the customer's location unless you constrain it via price overrides.

### Key Takeaways

- Load **Paddle.js v2** and call `Paddle.Initialize()` once with your **client-side token**.
- **Overlay checkout** = `Paddle.Checkout.open({ items: [...] })`; the fastest path to live.
- **Inline checkout** = set `displayMode: "inline"` + `frameTarget` for an on-page, branded flow.
- Pass `customData` so the resulting transaction/webhook links back to your user.
- Use `eventCallback` to react to `checkout.completed`, `checkout.closed`, etc.
- **Never grant access from the client event** — fulfill from backend webhooks instead.
- Pass a `customerAuthToken` to show returning customers their saved payment methods.
