# PayPal
## 4. PayPal Checkout and JS SDK Integration

The **PayPal JavaScript SDK** renders the buyer-facing checkout UI in the browser
and orchestrates the approval flow. It pairs with your **server-side Orders v2**
endpoints to create and capture orders securely. This chapter builds a complete
Standard Checkout integration end to end.

### Loading the SDK

Include the SDK with your **client ID** and the components you need. The
`components` query parameter controls what gets loaded.

```html
<script
  src="https://www.paypal.com/sdk/js?client-id=YOUR_CLIENT_ID&currency=USD&components=buttons&intent=capture">
</script>
<div id="paypal-button-container"></div>
```

Common SDK query parameters:

| Parameter | Example | Purpose |
|-----------|---------|---------|
| `client-id` | `AeA1QIZX...` | Your app's public client ID |
| `currency` | `USD` | Transaction currency |
| `intent` | `capture` / `authorize` | Match your order intent |
| `components` | `buttons,card-fields` | Which UI modules to load |
| `enable-funding` | `venmo,paylater` | Show extra funding sources |
| `disable-funding` | `credit,card` | Hide funding sources |
| `locale` | `en_US` | Force a UI locale |

> The client ID in the SDK URL is **public** by design. Your **secret** stays on
> the server.

### The Recommended Architecture

```
Browser (JS SDK)                 Your server                 PayPal
   createOrder()  ──────▶  POST /api/orders  ─────▶  POST /v2/checkout/orders
        ◀────────────────────  { id }                        { id }
   buyer approves in popup ─────────────────────────────────▶
   onApprove(data) ─────▶  POST /api/orders/:id/capture ─▶ POST .../capture
        ◀──────────────────  { status: COMPLETED }
```

### Server Endpoints

Create thin endpoints that wrap Orders v2. (Token handling from chapter 2.)

```js
import express from "express";
import { getAccessToken } from "./paypal-auth.js";

const app = express();
app.use(express.json());
const BASE = process.env.PAYPAL_BASE_URL;

// 1) Create order
app.post("/api/orders", async (req, res) => {
  const token = await getAccessToken();
  const r = await fetch(`${BASE}/v2/checkout/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "PayPal-Request-Id": crypto.randomUUID(),
    },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        { amount: { currency_code: "USD", value: "100.00" } },
      ],
    }),
  });
  const data = await r.json();
  res.status(r.status).json(data);
});

// 2) Capture order
app.post("/api/orders/:id/capture", async (req, res) => {
  const token = await getAccessToken();
  const r = await fetch(`${BASE}/v2/checkout/orders/${req.params.id}/capture`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "PayPal-Request-Id": crypto.randomUUID(),
    },
  });
  const data = await r.json();
  res.status(r.status).json(data);
});

app.listen(3000);
```

### Rendering the Buttons

On the client, wire the SDK callbacks to your endpoints.

```html
<script>
  paypal.Buttons({
    style: { layout: "vertical", color: "gold", shape: "rect", label: "paypal" },

    // Called when the buyer clicks the button.
    createOrder: async () => {
      const res = await fetch("/api/orders", { method: "POST" });
      const order = await res.json();
      return order.id;          // hand the order id back to the SDK
    },

    // Called after the buyer approves in the PayPal popup.
    onApprove: async (data) => {
      const res = await fetch(`/api/orders/${data.orderID}/capture`, {
        method: "POST",
      });
      const details = await res.json();
      if (details.status === "COMPLETED") {
        showSuccess(details);
      } else {
        showError(details);
      }
    },

    onCancel: () => showMessage("Payment cancelled."),
    onError: (err) => {
      console.error(err);
      showMessage("Something went wrong. Please try again.");
    },
  }).render("#paypal-button-container");
</script>
```

### The Key Callbacks

| Callback | When it fires | What you return/do |
|----------|---------------|--------------------|
| `createOrder` | Buyer clicks the button | Return the **order id** |
| `onApprove` | Buyer approves the payment | Call your **capture** endpoint |
| `onCancel` | Buyer closes the popup | Reset UI |
| `onError` | Unexpected SDK/network error | Show a friendly error |
| `onShippingChange` | Shipping option changes | Recalculate/patch order |

### Button Styling

The `style` object controls appearance. PayPal validates allowed values.

| Property | Allowed values |
|----------|----------------|
| `layout` | `vertical`, `horizontal` |
| `color` | `gold`, `blue`, `silver`, `white`, `black` |
| `shape` | `rect`, `pill`, `sharp` |
| `label` | `paypal`, `checkout`, `buynow`, `pay` |
| `height` | `25`–`55` (pixels) |

### Handling Multiple Funding Sources

A single `paypal.Buttons()` render shows PayPal, and optionally Venmo, Pay Later,
and card buttons (when enabled). Control them via `enable-funding` /
`disable-funding` in the SDK URL, or render dedicated buttons by funding source:

```js
paypal.Buttons({ fundingSource: paypal.FUNDING.VENMO }).render("#venmo");
```

### Why Capture on the Server

Although the SDK can capture in the browser, **always capture on your server**.
This lets you:

- Verify the captured amount matches the expected price.
- Record the transaction in your database before responding.
- Fulfill the order or grant access atomically.
- Avoid trusting client-reported success.

### Key Takeaways

- Load the SDK with your **public client ID** and the `components` you need
  (`buttons`, `card-fields`).
- Implement two thin server endpoints: **create order** and **capture order**.
- Wire `createOrder` to return the **order id** and `onApprove` to call your
  **capture** endpoint.
- Always **capture and verify on the server**, then fulfill.
- Use `style`, `enable-funding`/`disable-funding`, and dedicated funding-source
  buttons to control the UI.
