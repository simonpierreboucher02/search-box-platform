# Adyen
## 4. Drop-in and Components (Web)

**Adyen Web** is the front-end JavaScript SDK that renders payment UIs. It ships two integration styles: **Drop-in**, a single component that displays all your active payment methods, and **Components**, individual elements you place anywhere in a custom checkout. This chapter targets **Adyen Web v6**, the current major version, which requires **Checkout API v69 or later**.

### Installation

Install from npm:

```bash
npm install @adyen/adyen-web
```

Import the modules you need (v6 supports **tree shaking**, so you only bundle what you use):

```js
import { AdyenCheckout, Dropin, Card } from "@adyen/adyen-web";
import "@adyen/adyen-web/styles/adyen.css";
```

### What Changed in v6

Web v6 is a significant redesign over v5:

- A redesigned **Bento** UI for higher conversion.
- **Tree shaking** to reduce bundle size (import only the methods you need).
- `countryCode` is now a **mandatory** property at `AdyenCheckout` initialization.
- Styling moved to **CSS custom properties (CSS variables)** for fine-grained theming.
- New localizations and Apple Pay order tracking support.

### Initializing the Core

`AdyenCheckout` returns a core instance. With the Sessions flow you pass the `session` object from chapter 3:

```js
const checkout = await AdyenCheckout({
  environment: "test", // "test" | "live" | "live-us" | "live-au" | "live-apse" | "live-in"
  clientKey: "test_YOUR_CLIENT_KEY",
  countryCode: "NL", // mandatory in v6
  locale: "en-US",
  session: { id: sessionId, sessionData },
  onPaymentCompleted: (result, component) => {
    // result.resultCode: Authorised, Pending, Refused, ...
    showResultPage(result.resultCode);
  },
  onPaymentFailed: (result, component) => {
    showResultPage(result?.resultCode ?? "Failed");
  },
  onError: (error, component) => {
    console.error(error.name, error.message, error.stack);
  },
});
```

For the **live** environment, set `environment` to the regional live value matching your account and use a live `clientKey`.

### Drop-in

Drop-in renders every payment method enabled on your merchant account and handles redirects and 3DS automatically.

```html
<div id="dropin-container"></div>
```

```js
const dropin = new Dropin(checkout, {
  paymentMethodsConfiguration: {
    card: {
      hasHolderName: true,
      holderNameRequired: true,
      billingAddressRequired: false,
    },
  },
}).mount("#dropin-container");
```

Drop-in is the recommended choice for most merchants because Adyen maintains the rendering logic for each method.

### Components

When you need a bespoke layout, mount individual Components. A standalone **Card** component:

```html
<div id="card-container"></div>
```

```js
const card = new Card(checkout, {
  hasHolderName: true,
  holderNameRequired: true,
  onSubmit: (state, component, actions) => {
    // Sessions flow handles submission automatically; with Advanced flow
    // forward state.data to your server's /payments endpoint.
  },
}).mount("#card-container");
```

Card data is **encrypted client-side** into Secured Fields hosted in iframes, so raw PAN never touches your DOM or server, keeping PCI scope minimal (see chapter 9).

### Handling Actions

Some payments require an extra step (a redirect, a 3DS challenge, a QR code). In the Sessions flow the SDK performs these automatically. In the Advanced flow your server returns an `action` object that you hand to the component:

```js
// Advanced flow: server returned { action: {...} }
dropin.handleAction(action);
```

After the action completes, the SDK calls your `onPaymentCompleted` (Sessions) or returns details to forward to `/payments/details` (Advanced).

### Styling with CSS Variables

v6 uses CSS custom properties. Override them on your container or `:root`:

```css
:root {
  --adyen-sdk-color-background-primary: #ffffff;
  --adyen-sdk-color-label-primary: #1a1a1a;
  --adyen-sdk-color-outline-primary: #d1d5db;
  --adyen-sdk-radius-medium: 8px;
}
```

This replaces the v5 JavaScript `styles` object for most theming needs.

### Localization

Set `locale` and optionally override copy with `translations`:

```js
const checkout = await AdyenCheckout({
  /* ... */
  locale: "fr-FR",
  translations: {
    "fr-FR": { payButton: "Payer maintenant" },
  },
});
```

### Important Callbacks

| Callback | Fires when |
|----------|-----------|
| `onPaymentCompleted` | Payment finished (check `resultCode`). |
| `onPaymentFailed` | Payment failed or was refused. |
| `onError` | A technical/SDK error occurred. |
| `onSubmit` | Shopper submits (mainly Advanced flow). |
| `onAdditionalDetails` | Additional data needed (Advanced flow `/payments/details`). |
| `onChange` | Component state changed (validity, data). |

### Key Takeaways

- **Adyen Web v6** is the current SDK; it requires **Checkout API v69+** and makes `countryCode` mandatory.
- **Drop-in** renders all enabled methods automatically and is best for most merchants; **Components** give full layout control.
- Card fields are encrypted in **iframes** client-side, keeping PCI scope minimal.
- v6 uses **tree shaking** and **CSS custom properties** for smaller bundles and flexible theming.
- In the **Sessions flow** the SDK handles redirects and 3DS actions automatically; in the Advanced flow you call `handleAction`.
- Always handle `onPaymentCompleted`, `onPaymentFailed`, and `onError`.
