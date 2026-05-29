# Apple Pay
## 4. Apple Pay JS API (Web)

The **Apple Pay JS API** is the original, Safari-specific way to integrate Apple Pay on websites. It gives you fine-grained control through the `ApplePaySession` object. This chapter builds a complete web checkout using it. (Chapter 5 covers the cross-API alternative, the Payment Request API.)

### Availability and Feature Detection

The API is only present in Safari (macOS, iOS, iPadOS). Always feature-detect before showing UI.

```javascript
function canUseApplePay() {
  if (!window.ApplePaySession) return false;
  if (!ApplePaySession.supportsVersion(3)) return false;
  return ApplePaySession.canMakePayments();
}
```

| Method | Returns | Use |
|--------|---------|-----|
| `ApplePaySession.canMakePayments()` | Boolean (sync) | Device supports Apple Pay |
| `ApplePaySession.canMakePaymentsWithActiveCard(merchantId)` | Promise<Boolean> | User has a provisioned card |
| `ApplePaySession.supportsVersion(n)` | Boolean | API version available |
| `ApplePaySession.applePayCapabilities(merchantId)` | Promise | Richer capability info (v15+) |

### API Versions

Apple Pay JS is versioned. Higher versions add capabilities (line item types, coupon codes, recurring/automatic billing, deferred payments). Request the highest version your code supports and that `supportsVersion` confirms. Version **3** is a safe broad baseline; recent Safari supports **14+**. Pass the version as the first argument to the `ApplePaySession` constructor.

### The Apple Pay Button

Use Apple's official button so it stays compliant with the Human Interface Guidelines. The simplest approach is the CSS `-apple-pay-button` styling or the `<apple-pay-button>` web component:

```html
<script
  crossorigin
  src="https://applepay.cdn-apple.com/jsapi/1.latest/apple-pay-sdk.js">
</script>

<apple-pay-button
  buttonstyle="black"
  type="buy"
  locale="en-US"
  onclick="startApplePay()">
</apple-pay-button>
```

The button click must directly trigger the session — Apple requires the session to begin within a **user gesture handler**.

### Building the Payment Request

```javascript
function buildRequest() {
  return {
    countryCode: 'US',
    currencyCode: 'USD',
    merchantCapabilities: ['supports3DS'],
    supportedNetworks: ['visa', 'masterCard', 'amex', 'discover'],
    total: {
      label: 'Example Store',
      type: 'final',
      amount: '42.00',
    },
    lineItems: [
      { label: 'Subtotal', amount: '38.00', type: 'final' },
      { label: 'Shipping', amount: '4.00', type: 'final' },
    ],
    requiredShippingContactFields: ['postalAddress', 'name', 'email'],
    requiredBillingContactFields: ['postalAddress'],
  };
}
```

Key fields:

- **`merchantCapabilities`** — must include `supports3DS`. May add `supportsCredit`, `supportsDebit`, `supportsEMV`.
- **`supportedNetworks`** — restrict to networks your processor accepts.
- **`total.type`** — `final` or `pending` (e.g. when a tip will be added).
- **`requiredShippingContactFields` / `requiredBillingContactFields`** — drive the data the user must provide (Chapter 8).

### Starting the Session

```javascript
function startApplePay() {
  const request = buildRequest();
  const session = new ApplePaySession(3, request);

  session.onvalidatemerchant = async (event) => {
    const res = await fetch('/apple-pay/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ validationURL: event.validationURL }),
    });
    session.completeMerchantValidation(await res.json());
  };

  session.onpaymentauthorized = async (event) => {
    const token = event.payment.token; // contains paymentData
    const result = await fetch('/apple-pay/process', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, payment: event.payment }),
    }).then((r) => r.json());

    session.completePayment({
      status: result.ok
        ? ApplePaySession.STATUS_SUCCESS
        : ApplePaySession.STATUS_FAILURE,
    });
  };

  session.oncancel = (event) => {
    // user dismissed the sheet; clean up UI
  };

  session.begin(); // must run inside the click handler
}
```

### Event Handler Reference

| Handler | Fires when | You must call |
|---------|-----------|---------------|
| `onvalidatemerchant` | Sheet opens | `completeMerchantValidation(session)` |
| `onpaymentmethodselected` | User picks a card | `completePaymentMethodSelection(update)` |
| `onshippingcontactselected` | Shipping address chosen/changed | `completeShippingContactSelection(update)` |
| `onshippingmethodselected` | Shipping method chosen | `completeShippingMethodSelection(update)` |
| `oncouponcodechanged` | Coupon entered (v15+) | `completeCouponCodeChange(update)` |
| `onpaymentauthorized` | User authenticates | `completePayment(result)` |
| `oncancel` | Sheet dismissed | nothing |

Each "selected"/"changed" handler must call its matching `complete...` method, even if nothing changes, or the sheet hangs. The five-minute clock and the responsiveness of the sheet depend on you completing each event promptly.

### Completion Status Constants

```javascript
ApplePaySession.STATUS_SUCCESS
ApplePaySession.STATUS_FAILURE
```

For richer feedback in `onpaymentauthorized`, pass an `errors` array of `ApplePayError` objects so the sheet can highlight the problem (e.g. an unsupported shipping address) without fully failing the payment:

```javascript
session.completePayment({
  status: ApplePaySession.STATUS_FAILURE,
  errors: [
    new ApplePayError('shippingContactInvalid', 'postalCode',
      'We do not ship to this ZIP code.'),
  ],
});
```

### Aborting

If your server call fails or you need to cancel programmatically, call `session.abort()` to dismiss the sheet cleanly.

### Key Takeaways

- The Apple Pay JS API is **Safari-only** and centers on the **`ApplePaySession`** object.
- Always **feature-detect** with `canMakePayments()` and `supportsVersion()`.
- The session must **begin inside a user gesture** (button click).
- Wire up `onvalidatemerchant` and `onpaymentauthorized`; resolve every selection event with its matching `complete...` call.
- Report fine-grained problems with **`ApplePayError`** in the completion result.
- Use the official **`<apple-pay-button>`** component for HIG compliance.
