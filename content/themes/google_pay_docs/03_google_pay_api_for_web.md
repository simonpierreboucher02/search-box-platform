# Google Pay
## 3. The Google Pay API for Web

This document covers the **client-side JavaScript** integration: constructing the `PaymentsClient`, gating with **`isReadyToPay()`**, assembling the **`PaymentDataRequest`**, and calling **`loadPaymentData()`** to obtain a token. We use the official library loaded from `https://pay.google.com/gp/p/js/pay.js`.

### The Base Configuration

Several objects are reused across requests. Define them once as constants.

```js
// API version is fixed by Google's schema.
const baseRequest = {
  apiVersion: 2,
  apiVersionMinor: 0
};

// Auth methods and supported card networks.
const allowedCardNetworks = ['AMEX', 'DISCOVER', 'MASTERCARD', 'VISA'];
const allowedCardAuthMethods = ['PAN_ONLY', 'CRYPTOGRAM_3DS'];

// Tokenization spec (gateway example — see file 04 for details).
const tokenizationSpecification = {
  type: 'PAYMENT_GATEWAY',
  parameters: {
    gateway: 'example',
    gatewayMerchantId: 'exampleGatewayMerchantId'
  }
};

// The card payment method definition.
const baseCardPaymentMethod = {
  type: 'CARD',
  parameters: {
    allowedAuthMethods: allowedCardAuthMethods,
    allowedCardNetworks: allowedCardNetworks
  }
};

// Card method WITH tokenization, used in the full request.
const cardPaymentMethod = Object.assign(
  { tokenizationSpecification: tokenizationSpecification },
  baseCardPaymentMethod
);
```

### Creating the PaymentsClient

Create **one** client and reuse it. The constructor takes the environment and, optionally, **callbacks** (file 08).

```js
let paymentsClient = null;

function getGooglePaymentsClient() {
  if (paymentsClient === null) {
    paymentsClient = new google.payments.api.PaymentsClient({
      environment: 'TEST' // 'PRODUCTION' in production
    });
  }
  return paymentsClient;
}
```

### isReadyToPay()

**`isReadyToPay()`** asks whether the current browser/device can pay with your configured methods. You **must** gate the button on its result — never show a Google Pay button to a user who cannot use it. The `IsReadyToPayRequest` uses the *base* card method (no tokenization needed for this check).

```js
function getIsReadyToPayRequest() {
  return Object.assign({}, baseRequest, {
    allowedPaymentMethods: [baseCardPaymentMethod]
  });
}

function onGooglePayLoaded() {
  const client = getGooglePaymentsClient();
  client.isReadyToPay(getIsReadyToPayRequest())
    .then(function (response) {
      if (response.result) {
        addGooglePayButton();   // see file 05
        // Optionally prefetch to speed up the first click:
        prefetchPaymentData();
      }
      // If false, do not render the button; fall back to your card form.
    })
    .catch(function (err) {
      console.error('isReadyToPay error', err);
    });
}
```

Setting `existingPaymentMethodRequired: true` inside the request additionally requires the user to already have a card saved, which is useful if you want to avoid showing the button to users who would face an "add a card" flow.

### Building the PaymentDataRequest

The **`PaymentDataRequest`** is the full instruction set for the payment sheet. It combines the base request, your payment method(s) **with** tokenization, **`transactionInfo`**, and **`merchantInfo`**.

```js
function getPaymentDataRequest() {
  const request = Object.assign({}, baseRequest);
  request.allowedPaymentMethods = [cardPaymentMethod];
  request.transactionInfo = getTransactionInfo();
  request.merchantInfo = {
    merchantId: '12345678901234567890', // required in PRODUCTION
    merchantName: 'Example Merchant'
  };
  return request;
}

function getTransactionInfo() {
  return {
    totalPriceStatus: 'FINAL',   // FINAL | ESTIMATED | NOT_CURRENTLY_KNOWN
    totalPrice: '12.34',         // string, in major units
    currencyCode: 'USD',
    countryCode: 'US'
  };
}
```

**`transactionInfo` fields:**

| Field | Required | Notes |
|-------|----------|-------|
| `totalPriceStatus` | Yes | `FINAL` for fixed totals; `ESTIMATED` when shipping/tax may change |
| `totalPrice` | Yes | String, major units (e.g. `"12.34"`), max 2 decimals for most currencies |
| `currencyCode` | Yes | ISO-4217, e.g. `USD`, `EUR` |
| `countryCode` | Recommended | ISO-3166 alpha-2 of the transaction |
| `displayItems` | Optional | Line items shown in the sheet (subtotal, tax, shipping) |
| `totalPriceLabel` | Optional | Label like "Total" |
| `checkoutOption` | Optional | `DEFAULT` or `COMPLETE_IMMEDIATE_PURCHASE` (changes button text to "Pay") |

### loadPaymentData()

Call **`loadPaymentData()`** *only* in response to a user click/tap on the Google Pay button. Browsers block the payment sheet otherwise (it must be a user gesture).

```js
function onGooglePaymentButtonClicked() {
  const request = getPaymentDataRequest();
  const client = getGooglePaymentsClient();
  client.loadPaymentData(request)
    .then(function (paymentData) {
      processPayment(paymentData);  // forward token to backend (file 06)
    })
    .catch(function (err) {
      if (err.statusCode === 'CANCELED') {
        // user dismissed the sheet — not an error to report loudly
      } else {
        console.error('loadPaymentData error', err);
      }
    });
}
```

### The PaymentData Response

On success you receive a **`PaymentData`** object. The token you forward to your backend lives at `paymentMethodData.tokenizationData.token`:

```json
{
  "apiVersion": 2,
  "apiVersionMinor": 0,
  "paymentMethodData": {
    "type": "CARD",
    "description": "Visa •••• 1234",
    "info": {
      "cardNetwork": "VISA",
      "cardDetails": "1234"
    },
    "tokenizationData": {
      "type": "PAYMENT_GATEWAY",
      "token": "{\"signature\":\"...\",\"protocolVersion\":\"ECv2\",\"signedMessage\":\"...\"}"
    }
  }
}
```

Note the `token` value is itself a **JSON string** (an ECv2 envelope). Forward it verbatim — do not parse, re-encode, or modify it.

### prefetchPaymentData()

**`prefetchPaymentData()`** pre-loads the payment sheet configuration so the first `loadPaymentData()` opens faster. Call it right after a successful `isReadyToPay()`. It requires a `transactionInfo` with `totalPriceStatus: 'NOT_CURRENTLY_KNOWN'` if the price is not yet final.

```js
function prefetchPaymentData() {
  const request = getPaymentDataRequest();
  request.transactionInfo = {
    totalPriceStatus: 'NOT_CURRENTLY_KNOWN',
    currencyCode: 'USD',
    countryCode: 'US'
  };
  getGooglePaymentsClient().prefetchPaymentData(request);
}
```

### Client Method Reference

| Method | Returns | Purpose |
|--------|---------|---------|
| `new PaymentsClient(opts)` | client | Construct with `environment` + optional callbacks |
| `isReadyToPay(req)` | `Promise<{result}>` | Gate the button |
| `createButton(opts)` | `HTMLElement` | Branded button (file 05) |
| `loadPaymentData(req)` | `Promise<PaymentData>` | Open sheet, return token |
| `prefetchPaymentData(req)` | `void` | Warm up the sheet |

### Key Takeaways

- Pin the schema with **`apiVersion: 2, apiVersionMinor: 0`** and reuse base config objects.
- Always gate the button on **`isReadyToPay()`**; the readiness check uses the **base** card method without tokenization.
- The **`PaymentDataRequest`** adds `tokenizationSpecification`, `transactionInfo`, and `merchantInfo`.
- Call **`loadPaymentData()`** only inside a user-gesture handler, or the browser blocks the sheet.
- The forwarded token is at **`paymentMethodData.tokenizationData.token`** and is an opaque ECv2 JSON string — pass it through unchanged.
- Handle the **`CANCELED`** status quietly and use **`prefetchPaymentData()`** to speed up the first open.
