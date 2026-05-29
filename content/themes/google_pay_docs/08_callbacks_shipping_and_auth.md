# Google Pay
## 8. Handling Callbacks, Shipping & Authorization

Basic integrations get a token and charge it. Richer checkouts need to **react inside the payment sheet** — recalculating shipping and tax when the user picks an address, or **authorizing the payment server-side before the sheet closes**. Google Pay supports this through **dynamic callbacks**: `onPaymentDataChanged` and `onPaymentAuthorized`. This document covers both, plus collecting shipping and contact data.

### Collecting Shipping & Contact Info (no callbacks)

If you only need the data (not live recalculation), request it declaratively in the `PaymentDataRequest`:

```js
request.emailRequired = true;

request.shippingAddressRequired = true;
request.shippingAddressParameters = {
  allowedCountryCodes: ['US', 'CA', 'GB'],
  phoneNumberRequired: true
};

request.shippingOptionRequired = true;
request.shippingOptionParameters = {
  defaultSelectedOptionId: 'standard',
  shippingOptions: [
    { id: 'standard', label: '$3.99: Standard', description: '5-7 business days' },
    { id: 'express',  label: '$9.99: Express',  description: '1-3 business days' }
  ]
};
```

The returned `PaymentData` then includes `shippingAddress`, `shippingOptionData`, and `email`.

### Enabling Dynamic Callbacks

To recalculate totals live, you register **`paymentDataCallbacks`** on the `PaymentsClient` and declare which intents trigger them via **`callbackIntents`**.

```js
const paymentsClient = new google.payments.api.PaymentsClient({
  environment: 'TEST',
  paymentDataCallbacks: {
    onPaymentDataChanged: onPaymentDataChanged,
    onPaymentAuthorized: onPaymentAuthorized
  }
});
```

Then on the request:

```js
request.callbackIntents = ['SHIPPING_ADDRESS', 'SHIPPING_OPTION', 'PAYMENT_AUTHORIZATION'];
request.shippingAddressRequired = true;
request.shippingAddressParameters = { phoneNumberRequired: false };
request.shippingOptionRequired = true;
request.shippingOptionParameters = {
  defaultSelectedOptionId: 'standard',
  shippingOptions: [ /* ... as above ... */ ]
};
```

| Intent | Triggers callback | Requires |
|--------|-------------------|----------|
| `OFFER` | `onPaymentDataChanged` | offer/promo support |
| `SHIPPING_ADDRESS` | `onPaymentDataChanged` | `shippingAddressRequired` |
| `SHIPPING_OPTION` | `onPaymentDataChanged` | `shippingOptionRequired` |
| `PAYMENT_AUTHORIZATION` | `onPaymentAuthorized` | — |

> **Rule:** `onPaymentAuthorized` is **required whenever you use callbacks at all** — even if you only want `onPaymentDataChanged`, you must also provide `onPaymentAuthorized`.

### onPaymentDataChanged

Invoked when the user changes the **shipping address** or **shipping option** (or selects an offer). It receives **`IntermediatePaymentData`** and must **return a Promise** resolving to a **`PaymentDataRequestUpdate`** with new `transactionInfo`, updated `shippingOptions`, and/or an `error`.

```js
function onPaymentDataChanged(intermediatePaymentData) {
  return new Promise(function (resolve) {
    const { shippingAddress, shippingOptionData } = intermediatePaymentData;

    if (shippingAddress.countryCode !== 'US') {
      resolve({
        error: {
          reason: 'SHIPPING_ADDRESS_UNSERVICEABLE',
          message: 'We do not ship to this country.',
          intent: 'SHIPPING_ADDRESS'
        }
      });
      return;
    }

    const shippingCost = shippingOptionData.id === 'express' ? 9.99 : 3.99;
    const newTotal = (getSubtotal() + shippingCost).toFixed(2);

    resolve({
      newShippingOptionParameters: getShippingOptions(),
      newTransactionInfo: {
        totalPriceStatus: 'FINAL',
        totalPrice: newTotal,
        totalPriceLabel: 'Total',
        currencyCode: 'USD',
        countryCode: 'US',
        displayItems: [
          { label: 'Subtotal', type: 'SUBTOTAL', price: getSubtotal().toFixed(2) },
          { label: 'Shipping', type: 'LINE_ITEM', price: shippingCost.toFixed(2) }
        ]
      }
    });
  });
}
```

The **`shippingAddress`** in `IntermediatePaymentData` exposes a redacted address for tax/shipping calc: `countryCode`, `administrativeArea` (state/province), `locality` (city), `postalCode`. Full street lines are only delivered in the final `PaymentData`.

### onPaymentAuthorized

Invoked when the user confirms payment, **before the sheet closes**. It receives the final **`PaymentData`** (including the token) and must return a Promise resolving to a transaction state. This lets you **authorize with your PSP first** and surface an error inside the sheet if it fails, rather than after the sheet has dismissed.

```js
function onPaymentAuthorized(paymentData) {
  return new Promise(function (resolve) {
    const token = paymentData.paymentMethodData.tokenizationData.token;

    authorizeWithBackend(token, paymentData)   // your /authorize endpoint
      .then(function (ok) {
        if (ok) {
          resolve({ transactionState: 'SUCCESS' });
        } else {
          resolve({
            transactionState: 'ERROR',
            error: {
              reason: 'PAYMENT_DATA_INVALID',
              message: 'Your card was declined. Try another.',
              intent: 'PAYMENT_AUTHORIZATION'
            }
          });
        }
      });
  });
}
```

`transactionState` values:

| Value | Effect on the sheet |
|-------|---------------------|
| `SUCCESS` | Sheet closes; `loadPaymentData()` resolves |
| `ERROR` | Sheet stays open showing your error message |

### Error Reason Codes

`error.reason` must be one of the supported codes, and `intent` must match the callback context:

| Reason | Use with intent |
|--------|------------------|
| `SHIPPING_ADDRESS_INVALID` | `SHIPPING_ADDRESS` |
| `SHIPPING_ADDRESS_UNSERVICEABLE` | `SHIPPING_ADDRESS` |
| `SHIPPING_OPTION_INVALID` | `SHIPPING_OPTION` |
| `OFFER_INVALID` | `OFFER` |
| `PAYMENT_DATA_INVALID` | `PAYMENT_AUTHORIZATION` |
| `OTHER_ERROR` | any |

### Android Dynamic Callbacks

Android supports the same model. Dynamic callbacks are delivered to a **`PaymentDataCallbacksService`** that your app registers (it extends the Wallet callbacks service), with intents declared in the JSON request just like web. The service's methods return the same update/authorization JSON structures. This keeps logic consistent across platforms.

### Timeouts

Callback promises must resolve quickly — the sheet shows a spinner while waiting. Keep `onPaymentDataChanged` to fast tax/shipping math and `onPaymentAuthorized` to a single PSP authorize call; avoid slow chains, or the user perceives the sheet as hung.

### Key Takeaways

- For data only, set **`shippingAddressRequired`**, **`shippingOptionRequired`**, **`emailRequired`** and read them from the final `PaymentData`.
- For live recalculation, register **`paymentDataCallbacks`** and list **`callbackIntents`**.
- **`onPaymentDataChanged`** reacts to address/option changes and returns a **`PaymentDataRequestUpdate`** with new `transactionInfo`/`shippingOptions`/`error`; the intermediate address is **redacted** (no street lines).
- **`onPaymentAuthorized`** lets you **authorize server-side before the sheet closes**, returning `SUCCESS` or `ERROR`.
- `onPaymentAuthorized` is **mandatory whenever any callback is used**.
- Use correct **`error.reason` + `intent`** pairs and keep callbacks **fast** to avoid a hung-feeling sheet.
