# PayPal
## 5. Smart Payment Buttons and Advanced Card Fields

Beyond the default PayPal button, the JS SDK supports **Smart Payment Buttons**
(multiple funding sources rendered intelligently) and **Advanced Card Fields**
(also called **Card Fields** / Advanced Credit and Debit Card payments, ACDC).
Card Fields let buyers pay with a **raw card on your own branded form** without
leaving your site. This requires the **Advanced Checkout** feature on your app.

### Smart Payment Buttons

The default `paypal.Buttons()` render is already "smart": PayPal evaluates the
buyer's eligibility and shows the funding sources that apply (PayPal, Venmo,
Pay Later, and local methods). You influence the set with SDK URL parameters.

```html
<script
  src="https://www.paypal.com/sdk/js?client-id=YOUR_CLIENT_ID&currency=USD&components=buttons&enable-funding=venmo,paylater">
</script>
```

You can also render a **specific funding source** to its own container:

```js
const funding = [paypal.FUNDING.PAYPAL, paypal.FUNDING.VENMO, paypal.FUNDING.PAYLATER];

funding.forEach((source) => {
  const button = paypal.Buttons({
    fundingSource: source,
    createOrder: createOrderFn,
    onApprove: onApproveFn,
  });
  if (button.isEligible()) {
    button.render(`#${source}-button`);
  }
});
```

Always check `isEligible()` before rendering a funding-source-specific button.

### Pay Later Messaging

You can advertise installment options with the `messages` component:

```html
<script src="https://www.paypal.com/sdk/js?client-id=YOUR_CLIENT_ID&components=messages"></script>
<div data-pp-message data-pp-amount="100.00" data-pp-layout="text"></div>
```

### Advanced Card Fields (ACDC)

Card Fields render PCI-compliant, hosted **iframes** for each card input so the
raw PAN never touches your server, while still appearing as part of your own
form. Load the `card-fields` component:

```html
<script
  src="https://www.paypal.com/sdk/js?client-id=YOUR_CLIENT_ID&currency=USD&components=buttons,card-fields">
</script>

<form id="card-form">
  <div id="card-name-field-container"></div>
  <div id="card-number-field-container"></div>
  <div id="card-expiry-field-container"></div>
  <div id="card-cvv-field-container"></div>
  <button id="card-submit" type="submit">Pay with card</button>
</form>
```

### Rendering the Card Fields

```js
const cardField = paypal.CardFields({
  createOrder: async () => {
    const res = await fetch("/api/orders", { method: "POST" });
    const order = await res.json();
    return order.id;
  },
  onApprove: async (data) => {
    const res = await fetch(`/api/orders/${data.orderID}/capture`, {
      method: "POST",
    });
    const details = await res.json();
    handleResult(details);
  },
  onError: (err) => console.error(err),
  style: {
    input: { "font-size": "16px", color: "#222" },
    ".invalid": { color: "#d11" },
  },
});

if (cardField.isEligible()) {
  cardField.NameField().render("#card-name-field-container");
  cardField.NumberField().render("#card-number-field-container");
  cardField.ExpiryField().render("#card-expiry-field-container");
  cardField.CVVField().render("#card-cvv-field-container");
}

document.querySelector("#card-form").addEventListener("submit", (e) => {
  e.preventDefault();
  cardField.submit().catch((err) => console.error(err));
});
```

When `cardField.submit()` resolves successfully, the SDK triggers your
`onApprove`, where you capture the order on the server exactly like the button
flow.

### Card Field Components

| Field constructor | Renders |
|-------------------|---------|
| `NameField()` | Cardholder name |
| `NumberField()` | Card number (iframe) |
| `ExpiryField()` | Expiration date (iframe) |
| `CVVField()` | Security code (iframe) |

Only a **supported subset of CSS properties** can be applied via `style`;
unsupported properties log a console warning and are ignored.

### 3D Secure (SCA)

For markets requiring **Strong Customer Authentication** (e.g. PSD2 in Europe),
request 3D Secure when creating the order via the card payment source:

```json
{
  "payment_source": {
    "card": {
      "attributes": {
        "verification": { "method": "SCA_WHEN_REQUIRED" }
      }
    }
  }
}
```

After capture, inspect the **3D Secure result** in the response to decide whether
to proceed, retry, or decline:

```json
{
  "payment_source": {
    "card": {
      "authentication_result": {
        "liability_shift": "POSSIBLE",
        "three_d_secure": { "enrollment_status": "Y", "authentication_status": "Y" }
      }
    }
  }
}
```

`liability_shift: POSSIBLE` (with successful authentication) generally moves
chargeback liability to the issuer.

### Eligibility and Fallback

`CardFields.isEligible()` returns `false` when the merchant account or buyer
context cannot use advanced cards. Always provide a fallback (for example, render
standard buttons) so checkout never breaks.

### Key Takeaways

- The default buttons render is **smart**; tune funding with `enable-funding` /
  `disable-funding` and render per-source with `fundingSource` + `isEligible()`.
- **Advanced Card Fields** (`card-fields` component) collect raw cards in hosted
  **iframes** on your own branded form; requires the **Advanced Checkout**
  feature.
- Card Fields use `NameField`, `NumberField`, `ExpiryField`, `CVVField`; submit
  with `cardField.submit()`, then **capture on the server** in `onApprove`.
- Request **3D Secure** via `verification.method` and check
  `authentication_result` / `liability_shift` before fulfilling.
- Always check `isEligible()` and provide a **fallback** path.
