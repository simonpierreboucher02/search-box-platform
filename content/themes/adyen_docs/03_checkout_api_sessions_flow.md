# Adyen
## 3. The Checkout API and the /sessions Flow

The **Checkout API** is the core of Adyen's online payments. The recommended way to use it is the **Sessions flow**: a single server-side call to `/sessions` bootstraps an entire payment, and the front-end SDK handles the rest. This chapter explains the Sessions flow end to end and contrasts it with the Advanced flow.

### Why Sessions

In the **Sessions flow**, your server makes one Checkout API request to `/sessions`. Adyen returns an encrypted **session** that the client SDK uses to drive everything: fetching payment methods, submitting the payment, performing redirects, and running 3D Secure. This minimizes the number of server endpoints you must build and keeps logic consistent across payment methods.

The alternative **Advanced flow** requires you to orchestrate `/paymentMethods`, `/payments`, and `/payments/details` yourself. Use it only when you need fine-grained control that Sessions does not expose.

### Creating a Session

Make a `POST /v72/sessions` request from your server.

```bash
curl https://checkout-test.adyen.com/v72/sessions \
  -H "X-API-Key: YOUR_TEST_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "merchantAccount": "YourCompanyECOM",
    "amount": { "currency": "EUR", "value": 10000 },
    "reference": "ORDER-12345",
    "returnUrl": "https://www.example.com/checkout/return",
    "countryCode": "NL",
    "shopperReference": "shopper-7f3a",
    "channel": "Web"
  }'
```

Key request fields:

| Field | Required | Notes |
|-------|----------|-------|
| `merchantAccount` | Yes | Your merchant account name. |
| `amount.value` | Yes | **Minor units** (1000 = EUR 10.00). |
| `amount.currency` | Yes | ISO 4217 code. |
| `reference` | Yes | Your unique order reference; appears in reports and webhooks. |
| `returnUrl` | Yes | Where the shopper returns after a redirect or 3DS. |
| `countryCode` | Recommended | Determines which local payment methods appear. |
| `shopperReference` | Optional | Stable shopper ID, required for tokenization. |
| `expiresAt` | Optional | ISO 8601. Defaults to 1 hour; max 24 hours after creation. |

### The Session Response

```json
{
  "id": "CSD9CAC34EBAE225DD",
  "sessionData": "Ab02b4c0!BQABAg...long_encrypted_blob...",
  "amount": { "currency": "EUR", "value": 10000 },
  "reference": "ORDER-12345",
  "returnUrl": "https://www.example.com/checkout/return",
  "expiresAt": "2026-05-29T15:00:00Z",
  "merchantAccount": "YourCompanyECOM"
}
```

Return only the `id` and `sessionData` to your front end. The SDK consumes both. **Do not** expose your API key or merchant account to the browser.

### Front-End Bootstrapping

The client SDK initializes from the session and renders Drop-in or a Component (covered in detail in chapter 4):

```js
import { AdyenCheckout, Dropin } from "@adyen/adyen-web";
import "@adyen/adyen-web/styles/adyen.css";

const checkout = await AdyenCheckout({
  environment: "test",
  clientKey: "test_YOUR_CLIENT_KEY",
  session: { id: sessionId, sessionData: sessionData },
  countryCode: "NL",
  onPaymentCompleted: (result) => console.log("Done:", result.resultCode),
  onError: (error) => console.error(error.name, error.message),
});

const dropin = new Dropin(checkout).mount("#dropin-container");
```

### Retrieving the Session Result

After the shopper finishes, the SDK returns to your `returnUrl` with a `sessionId` and `sessionResult` query parameter. Your server can confirm the outcome with a `GET`:

```bash
curl "https://checkout-test.adyen.com/v72/sessions/CSD9CAC34EBAE225DD/result?sessionResult=X3XtfGC...token..." \
  -H "X-API-Key: YOUR_TEST_API_KEY"
```

Response:

```json
{ "status": "completed" }
```

Possible `status` values include `completed`, `paymentPending`, `refused`, `canceled`, `active`, and `expired`.

### Result Codes

The authoritative payment outcome for individual payments is the **resultCode**. Common values:

| resultCode | Meaning |
|------------|---------|
| `Authorised` | Payment succeeded; funds authorized. |
| `Refused` | Issuer declined the payment. |
| `Pending` | Awaiting completion (for example, an async local method). |
| `Received` | Accepted and being processed (some methods). |
| `RedirectShopper` | Shopper must be redirected (3DS or APM). |
| `Cancelled` | Shopper cancelled. |
| `Error` | A technical error occurred. |

**Critical rule:** `resultCode` and the session `status` are useful for UI, but the **definitive confirmation of a payment is the webhook** (`AUTHORISATION` with `success: true`). Never ship goods based solely on the front-end result. Webhooks are covered in chapter 7.

### Idempotency

For non-session POST calls (and any retry-prone request), send an **idempotency key** so retries do not create duplicate payments:

```
Idempotency-Key: 8f9c2a1e-4d3b-47aa-9f2c-1b0e9d6a7c44
```

### Advanced Flow Overview

When Sessions is not enough, the Advanced flow uses:

1. `POST /paymentMethods` – list available methods for the amount/country.
2. `POST /payments` – submit the selected method's `paymentMethod` data.
3. `POST /payments/details` – complete redirects or 3DS challenges.

The trade-off is more server endpoints and manual state handling.

### Key Takeaways

- The **Sessions flow** bootstraps an entire payment with one `POST /sessions` call; prefer it over the Advanced flow.
- Amounts are always in **minor units**; sessions default to a 1-hour, max 24-hour expiry.
- Return only `id` and `sessionData` to the browser; keep API key and merchant account server-side.
- Confirm outcomes with `GET /sessions/{id}/result`, but treat the **AUTHORISATION webhook** as the source of truth.
- Use the **Advanced flow** only when you need control Sessions does not provide.
- Send an **Idempotency-Key** on retry-prone POST requests.
