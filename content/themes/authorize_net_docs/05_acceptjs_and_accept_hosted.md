# Authorize.net
## 5. Accept.js and Accept Hosted: Tokenization and PCI Scope

Sending raw card numbers through your server forces you into the heaviest **PCI DSS** obligations. Authorize.Net's **Accept** suite — **Accept.js** and **Accept Hosted** — moves card entry off your server and replaces card data with a short-lived **payment nonce** (a one-time token). This is the single most important architectural decision for any real integration.

### Why Tokenization Matters

If raw cardholder data flows through your server, you must satisfy **SAQ D** (the longest PCI self-assessment). The Accept suite lets you qualify for a much lighter questionnaire:

| Integration | Card data path | Typical PCI SAQ |
|-------------|----------------|-----------------|
| Raw card to your server (Chapter 4 style) | Through your server | **SAQ D** |
| **Accept.js** (custom form, JS tokenizes) | Browser → Authorize.Net (token to your server) | **SAQ A-EP** |
| **Accept Hosted** (Authorize.Net-hosted form) | Entirely on Authorize.Net | **SAQ A** |

The token (a **payment nonce**, dataDescriptor `COMMON.ACCEPT.INAPP.PAYMENT`) is valid for **15 minutes** and can be used once in a follow-up `createTransactionRequest`.

### Accept.js: Tokenize from Your Own Form

Accept.js is a JavaScript library. Two modes exist:

1. **Accept.js (custom form)** — you build the card fields; JS sends them straight to Authorize.Net and returns a nonce.
2. **AcceptUI (Accept Hosted button / lightbox)** — a hosted, drop-in payment form rendered by Authorize.Net.

#### Loading the Library

```html
<!-- Sandbox -->
<script type="text/javascript"
  src="https://jstest.authorize.net/v1/Accept.js" charset="utf-8"></script>

<!-- Production -->
<script type="text/javascript"
  src="https://js.authorize.net/v1/Accept.js" charset="utf-8"></script>
```

Always load Accept.js directly from Authorize.Net's domain — **do not** self-host or bundle it, or you lose the reduced PCI scope.

#### Dispatching Card Data for a Nonce

```html
<form id="paymentForm">
  <input type="text" id="cardNumber" />
  <input type="text" id="expMonth" />
  <input type="text" id="expYear" />
  <input type="text" id="cardCode" />
  <button type="button" onclick="sendPaymentDataToAnet()">Pay</button>
</form>

<script>
function sendPaymentDataToAnet() {
  var authData = {
    clientKey: "YOUR_PUBLIC_CLIENT_KEY",
    apiLoginID: "YOUR_API_LOGIN_ID"
  };
  var cardData = {
    cardNumber: document.getElementById("cardNumber").value,
    month:      document.getElementById("expMonth").value,
    year:       document.getElementById("expYear").value,
    cardCode:   document.getElementById("cardCode").value
  };
  var secureData = { authData: authData, cardData: cardData };

  Accept.dispatchData(secureData, responseHandler);
}

function responseHandler(response) {
  if (response.messages.resultCode === "Error") {
    response.messages.message.forEach(function (m) {
      console.error(m.code + ": " + m.text);
    });
    return;
  }
  // Token to forward to YOUR server:
  var dataDescriptor = response.opaqueData.dataDescriptor; // COMMON.ACCEPT.INAPP.PAYMENT
  var dataValue      = response.opaqueData.dataValue;       // the nonce
  postTokenToServer(dataDescriptor, dataValue);
}
</script>
```

Note the use of the **Public Client Key** here — never the Transaction Key. Card values are read by the library and posted to Authorize.Net; they never reach your backend.

#### Charging the Nonce on Your Server

On the server, swap the `creditCard` block for `opaqueData`:

```json
{
  "createTransactionRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "transactionRequest": {
      "transactionType": "authCaptureTransaction",
      "amount": "49.99",
      "payment": {
        "opaqueData": {
          "dataDescriptor": "COMMON.ACCEPT.INAPP.PAYMENT",
          "dataValue": "9471056021205027705001"
        }
      }
    }
  }
}
```

The rest of the request (order, billTo, customer) is identical to Chapter 4. The response is the same shape too.

### AcceptUI: The Hosted Lightbox Button

For minimal effort and SAQ A eligibility on a custom page, use the **AcceptUI** button. Authorize.Net renders and secures the entire card form in a popup:

```html
<form id="paymentForm" method="POST" action="/charge">
  <input type="hidden" name="dataValue" id="dataValue" />
  <input type="hidden" name="dataDescriptor" id="dataDescriptor" />

  <button type="button"
    class="AcceptUI"
    data-billingAddressOptions='{"show":true,"required":false}'
    data-apiLoginID="YOUR_API_LOGIN_ID"
    data-clientKey="YOUR_PUBLIC_CLIENT_KEY"
    data-acceptUIFormBtnTxt="Submit"
    data-acceptUIFormHeaderTxt="Card Information"
    data-responseHandler="acceptUIResponse">Pay
  </button>
</form>

<script>
function acceptUIResponse(response) {
  document.getElementById("dataDescriptor").value = response.opaqueData.dataDescriptor;
  document.getElementById("dataValue").value      = response.opaqueData.dataValue;
  document.getElementById("paymentForm").submit();
}
</script>
```

### Accept Hosted: Full Page/Iframe Handoff

**Accept Hosted** is a fully Authorize.Net-hosted payment page (the modern replacement for the retired SIM/DPM). Your server first requests a **form token** with `getHostedPaymentPageRequest`, then redirects/embeds the page:

```json
{
  "getHostedPaymentPageRequest": {
    "merchantAuthentication": { "name": "ID", "transactionKey": "KEY" },
    "transactionRequest": {
      "transactionType": "authCaptureTransaction",
      "amount": "49.99"
    },
    "hostedPaymentSettings": {
      "setting": [
        { "settingName": "hostedPaymentReturnOptions",
          "settingValue": "{\"showReceipt\":false,\"url\":\"https://you.example/return\",\"urlText\":\"Continue\"}" },
        { "settingName": "hostedPaymentButtonOptions",
          "settingValue": "{\"text\":\"Pay\"}" }
      ]
    }
  }
}
```

The response returns a `token`. You POST that token to the hosted page URL:

```
Sandbox    : https://test.authorize.net/payment/payment
Production : https://accept.authorize.net/payment/payment
```

```html
<form method="post" action="https://test.authorize.net/payment/payment">
  <input type="hidden" name="token" value="THE_RETURNED_FORM_TOKEN" />
</form>
```

Because the customer enters card data entirely on Authorize.Net's domain, this yields the smallest PCI footprint (**SAQ A**).

### Choosing Between Them

| Need | Choose |
|------|--------|
| Maximum control over look & feel, willing to do SAQ A-EP | **Accept.js (custom form)** |
| Drop-in popup on your page, minimal code, SAQ A | **AcceptUI** |
| Full handoff, least PCI burden, no card UI to maintain | **Accept Hosted** |

### Key Takeaways

- The **Accept** suite replaces raw card data with a one-time **payment nonce** (`COMMON.ACCEPT.INAPP.PAYMENT`, valid **15 minutes**).
- **Accept.js** uses your **Public Client Key** in the browser; the nonce goes to your server, never the card number.
- On the server, charge the nonce via **`opaqueData`** inside `createTransactionRequest`.
- Tokenization drops you from **SAQ D** to **SAQ A-EP** (Accept.js) or **SAQ A** (AcceptUI / Accept Hosted).
- Always load `Accept.js` from Authorize.Net's domain — self-hosting voids the reduced scope.
