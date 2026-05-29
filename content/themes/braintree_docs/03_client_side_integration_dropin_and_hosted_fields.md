# Braintree
## 3. Client-Side Integration (Drop-in UI & Hosted Fields)

The client side is where customers actually enter their payment details. Braintree offers two browser integrations built on top of **braintree-web**: the **Drop-in UI**, a complete pre-built payment form, and **Hosted Fields**, a set of secure, fully styleable input fields. Both keep raw card data off your server and both ultimately produce a **payment method nonce**. This chapter shows how to integrate each.

### Choosing Between Drop-in and Hosted Fields

| Feature | Drop-in UI | Hosted Fields |
|---------|-----------|---------------|
| Build effort | Lowest | Moderate |
| UI control | Pre-built layout (themable) | Full control over layout & CSS |
| Multiple payment methods | Cards, PayPal, Venmo, Apple/Google Pay out of the box | You wire up each method |
| Saved payment methods UI | Built in (with `customerId`) | You build it |
| PCI scope | SAQ A | SAQ A |

**Rule of thumb:** start with **Drop-in** for speed; switch to **Hosted Fields** when you need a bespoke, brand-matched checkout.

### Drop-in UI Integration

Drop-in renders a ready-made payment form into a container element. When the customer submits, you call `requestPaymentMethod()` to obtain the nonce.

**1. Add the script and a container:**

```html
<script src="https://js.braintreegateway.com/web/dropin/1.43.0/js/dropin.min.js"></script>
<div id="dropin-container"></div>
<button id="submit-button">Pay</button>
```

**2. Create the Drop-in instance with your client token:**

```javascript
// Fetch the client token from your server (chapter 02)
const { clientToken } = await fetch("/client_token").then((r) => r.json());

braintree.dropin.create({
  authorization: clientToken,
  container: "#dropin-container",
  card: { cardholderName: { required: true } },
  // paypal: { flow: "checkout", amount: "10.00", currency: "USD" },
}, (createErr, dropinInstance) => {
  if (createErr) {
    console.error(createErr);
    return;
  }

  document.querySelector("#submit-button").addEventListener("click", () => {
    dropinInstance.requestPaymentMethod((err, payload) => {
      if (err) {
        console.error(err);
        return;
      }
      // payload.nonce is the payment method nonce
      sendNonceToServer(payload.nonce, payload.type);
    });
  });
});
```

**3. Post the nonce to your server:**

```javascript
function sendNonceToServer(nonce, type) {
  return fetch("/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paymentMethodNonce: nonce, type }),
  }).then((r) => r.json());
}
```

The `payload` object also exposes useful metadata such as `payload.details` (e.g. last four card digits, card type) and, for 3-D Secure flows, `payload.liabilityShifted`.

### Hosted Fields Integration

Hosted Fields renders each input (card number, expiration, CVV, postal code) inside a Braintree-controlled **iframe**, so card data never touches your DOM while you keep full styling control.

**1. Markup — empty containers you will style:**

```html
<form id="card-form">
  <label>Card Number</label>
  <div id="card-number" class="field"></div>

  <label>Expiration</label>
  <div id="expiration-date" class="field"></div>

  <label>CVV</label>
  <div id="cvv" class="field"></div>

  <button type="submit">Pay</button>
</form>

<script src="https://js.braintreegateway.com/web/3.97.0/js/client.min.js"></script>
<script src="https://js.braintreegateway.com/web/3.97.0/js/hosted-fields.min.js"></script>
```

**2. Create a client, then attach Hosted Fields:**

```javascript
const { clientToken } = await fetch("/client_token").then((r) => r.json());

braintree.client.create({ authorization: clientToken }, (clientErr, clientInstance) => {
  if (clientErr) {
    console.error(clientErr);
    return;
  }

  braintree.hostedFields.create({
    client: clientInstance,
    styles: {
      "input": { "font-size": "16px", "color": "#333" },
      ":focus": { "color": "black" },
      ".invalid": { "color": "red" },
    },
    fields: {
      number:         { selector: "#card-number", placeholder: "4111 1111 1111 1111" },
      cvv:            { selector: "#cvv", placeholder: "123" },
      expirationDate: { selector: "#expiration-date", placeholder: "MM/YY" },
    },
  }, (hfErr, hostedFieldsInstance) => {
    if (hfErr) {
      console.error(hfErr);
      return;
    }

    document.querySelector("#card-form").addEventListener("submit", (event) => {
      event.preventDefault();

      hostedFieldsInstance.tokenize((tokenizeErr, payload) => {
        if (tokenizeErr) {
          console.error(tokenizeErr);
          return;
        }
        // payload.nonce -> send to server
        sendNonceToServer(payload.nonce, "CreditCard");
      });
    });
  });
});
```

### Styling Hosted Fields

You cannot style the *contents* of the iframe with your page CSS directly; instead you pass a `styles` object to `hostedFields.create`. Only a safe subset of CSS properties is allowed (fonts, colors, spacing). Style the **container** `<div>`s with your normal CSS for borders, padding, and backgrounds.

### Validation and Events

Hosted Fields emits events you can use for real-time validation feedback:

```javascript
hostedFieldsInstance.on("validityChange", (event) => {
  const field = event.fields[event.emittedBy];
  const container = document.querySelector(field.container.id ? "#" + field.container.id : field.selector);
  if (field.isValid) {
    container.classList.remove("invalid");
  } else if (!field.isPotentiallyValid) {
    container.classList.add("invalid");
  }
});

hostedFieldsInstance.on("cardTypeChange", (event) => {
  if (event.cards.length === 1) {
    console.log("Detected card type:", event.cards[0].type);
  }
});
```

### Mobile SDKs

For native apps, Braintree publishes **iOS (Swift/Obj-C)** and **Android (Kotlin/Java)** Drop-in and component SDKs. They follow the same model: initialize with a client token, collect payment details, and return a nonce to send to your server.

### Key Takeaways

- The client side uses **braintree-web**; choose **Drop-in** for speed or **Hosted Fields** for full UI control.
- Both initialize with a server-issued **client token** and produce a **payment method nonce**.
- Drop-in: call `requestPaymentMethod()` to get `payload.nonce`; Hosted Fields: call `tokenize()`.
- Hosted Fields render inputs inside **Braintree iframes**, so card data never enters your DOM; style them via the `styles` config plus your own CSS on the containers.
- Use Hosted Fields events (`validityChange`, `cardTypeChange`) for real-time feedback.
- Always **send the nonce to your server**; the actual charge happens server-side.
