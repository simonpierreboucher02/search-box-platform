# Apple Pay
## 5. Payment Request API Approach

The **W3C Payment Request API** is a browser-standard way to request payment. Safari implements it with Apple Pay as a payment method, so you can use a more portable API surface than the Safari-specific Apple Pay JS API of Chapter 4. This chapter shows when and how to use it.

### Apple Pay JS API vs. Payment Request API

| Aspect | Apple Pay JS API | Payment Request API |
|--------|------------------|---------------------|
| Standard | Apple-specific | W3C cross-browser |
| Object | `ApplePaySession` | `PaymentRequest` |
| Browsers | Safari only | Safari (+ others, but only Safari surfaces Apple Pay) |
| Merchant validation | `onvalidatemerchant` event | `onmerchantvalidation` event |
| Best for | Maximum control, Apple-only sites | Shared codebase with other payment methods |
| Apple Pay version control | Explicit (`new ApplePaySession(v, ...)`) | Via `version` in method data |

Functionally both deliver the same encrypted Apple Pay token. The Payment Request API is attractive if you already use it for cards or other wallets and want one abstraction. On the web, **Apple Pay through Payment Request still only works in Safari**, because Apple Pay is provided by the browser.

### The Apple Pay Payment Method Identifier

Apple Pay's URL-based payment method identifier for the Payment Request API is:

```
https://apple.com/apple-pay
```

Its associated data is an **`ApplePayRequest`** dictionary with fields like `version`, `merchantIdentifier`, `merchantCapabilities`, `supportedNetworks`, and `countryCode`.

### Constructing a PaymentRequest

```javascript
const methodData = [{
  supportedMethods: 'https://apple.com/apple-pay',
  data: {
    version: 3,
    merchantIdentifier: 'merchant.com.example.store',
    merchantCapabilities: ['supports3DS'],
    supportedNetworks: ['visa', 'masterCard', 'amex'],
    countryCode: 'US',
  },
}];

const details = {
  total: {
    label: 'Example Store',
    amount: { currency: 'USD', value: '42.00' },
  },
  displayItems: [
    { label: 'Subtotal', amount: { currency: 'USD', value: '38.00' } },
    { label: 'Shipping', amount: { currency: 'USD', value: '4.00' } },
  ],
};

const options = {
  requestPayer: true,
  requestShipping: true,
  requestPayerEmail: true,
  requestPayerName: true,
};

const request = new PaymentRequest(methodData, details, options);
```

Note the **shape differs** from the Apple Pay JS API: amounts are `{ currency, value }` objects, not strings, and `displayItems` replaces `lineItems`.

### Checking Availability

```javascript
if (window.PaymentRequest) {
  const can = await request.canMakePayment();
  if (can) {
    document.querySelector('#apple-pay-button').hidden = false;
  }
}
```

Use `canMakePayment()` (async) to confirm the method is usable before showing your button.

### Merchant Validation Event

The Payment Request API surfaces Apple Pay merchant validation through the **`merchantvalidation`** event on the request object:

```javascript
request.onmerchantvalidation = (event) => {
  const sessionPromise = fetch('/apple-pay/validate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ validationURL: event.validationURL }),
  }).then((r) => r.json());

  event.complete(sessionPromise); // pass the merchant session
};
```

The server side is identical to Chapter 3 — you still need the **Merchant Identity Certificate** and must perform validation server-side.

### Handling Dynamic Updates

Shipping and option changes are handled via standard Payment Request events:

```javascript
request.onshippingaddresschange = (event) => {
  const detailsUpdate = recalculateForAddress(request.shippingAddress);
  event.updateWith(Promise.resolve(detailsUpdate));
};

request.onshippingoptionchange = (event) => {
  const detailsUpdate = recalculateForOption(request.shippingOption);
  event.updateWith(Promise.resolve(detailsUpdate));
};
```

`updateWith` plays the role that the `complete...Selection` methods play in the Apple Pay JS API.

### Showing the Sheet and Receiving the Token

```javascript
async function startCheckout() {
  try {
    const response = await request.show();

    // Apple Pay token lives under the method-specific details
    const applePayToken = response.details.token; // contains paymentData

    const result = await fetch('/apple-pay/process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: applePayToken,
        shippingAddress: response.shippingAddress,
        payerEmail: response.payerEmail,
      }),
    }).then((r) => r.json());

    await response.complete(result.ok ? 'success' : 'fail');
  } catch (err) {
    // user cancelled or an error occurred
  }
}
```

`response.complete('success' | 'fail')` dismisses the sheet, analogous to `completePayment`.

### Which Should You Use?

- Choose the **Apple Pay JS API** for the richest, most Apple-aligned control and access to newer Apple Pay features the moment they ship.
- Choose the **Payment Request API** to unify Apple Pay with other Payment Request based methods and keep one event model.
- In both cases the **server-side validation and token processing are the same**, and both are Safari-only on the web.

### Key Takeaways

- The Payment Request API uses the standard **`PaymentRequest`** object with method id **`https://apple.com/apple-pay`**.
- Data shapes differ from Apple Pay JS: amounts are **`{ currency, value }`** and items are **`displayItems`**.
- Merchant validation flows through **`onmerchantvalidation`** + `event.complete(sessionPromise)`; server logic is unchanged.
- Dynamic updates use **`event.updateWith(...)`**; completion uses **`response.complete('success'|'fail')`**.
- Apple Pay via Payment Request is still **Safari-only** on the web.
- Pick the API based on whether you value Apple-specific control or a unified cross-method abstraction.
