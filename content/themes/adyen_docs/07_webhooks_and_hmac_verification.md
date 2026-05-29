# Adyen
## 7. Webhooks and HMAC Notification Verification

**Webhooks** (Adyen calls them **notifications**) are the authoritative, asynchronous record of what happened to a payment or modification. Because front-end results and synchronous API responses can be incomplete or spoofed, your fulfillment logic must rely on verified webhooks. This chapter covers receiving **standard notifications**, verifying their **HMAC signatures**, and responding correctly.

### Why Webhooks Are the Source of Truth

A front-end `resultCode` can be lost (closed tab, network drop) and is client-controlled. The synchronous API response for modifications only says `received`. Adyen sends a **standard notification** for every meaningful event - authorizations, captures, refunds, cancellations, chargebacks - and these are the events you should act on.

### Configuring a Webhook

In the Customer Area: **Developers > Webhooks > Add webhook > Standard notification**. Configure:

- **URL** – your public HTTPS endpoint.
- **HMAC key** – generate it here; this signs every notification.
- **Authentication** – optional **basic auth** username/password Adyen sends with each request.
- **Encryption** – TLS is required.

The page also shows the **Key Check Value (KCV)**, a short hex fingerprint of the HMAC key you can use to confirm you copied the right key.

### Standard Notification Structure

A notification arrives as a `POST` with a JSON body containing one or more items:

```json
{
  "live": "false",
  "notificationItems": [
    {
      "NotificationRequestItem": {
        "eventCode": "AUTHORISATION",
        "success": "true",
        "pspReference": "8836183819713023",
        "merchantReference": "ORDER-12345",
        "merchantAccountCode": "YourCompanyECOM",
        "amount": { "currency": "EUR", "value": 10000 },
        "eventDate": "2026-05-29T14:00:00+02:00",
        "paymentMethod": "visa",
        "additionalData": {
          "hmacSignature": "coqCmt/IZ4E3CzPvMY8zTjQVL5hYJUiBRg8UU+iCWo0="
        }
      }
    }
  ]
}
```

Key fields:

| Field | Meaning |
|-------|---------|
| `eventCode` | The event type (`AUTHORISATION`, `CAPTURE`, `REFUND`, ...). |
| `success` | `"true"` / `"false"` - whether the event succeeded. **Always check this.** |
| `pspReference` | PSP reference of this event. |
| `merchantReference` | Your original `reference`. |
| `additionalData.hmacSignature` | The HMAC signature to verify. |

### Critical: success vs. eventCode

`eventCode` tells you *what kind* of event; `success` tells you whether it *worked*. An `AUTHORISATION` with `success: "false"` is a **declined** payment - do not fulfill. Always check both.

### Verifying the HMAC Signature

Adyen signs each item by building a string from specific fields in a fixed order, computing **HMAC-SHA256** with your binary HMAC key, and Base64-encoding the result. You recompute it and compare.

**Step 1 - Build the signing payload.** Concatenate these values with `:` separators, in this exact order (use an empty string for any missing field):

```
pspReference:originalReference:merchantAccountCode:merchantReference:value:currency:eventCode:success
```

`value` and `currency` come from the `amount` object. Within any single field, literal `:` and `\` are backslash-escaped before joining.

**Step 2 - Compute and compare.** Most teams use an official SDK helper. Node.js with `@adyen/api-library`:

```js
import { hmacValidator } from "@adyen/api-library";

const validator = new hmacValidator();
const hmacKey = process.env.ADYEN_HMAC_KEY; // hex string from Customer Area

for (const { NotificationRequestItem: item } of body.notificationItems) {
  const valid = validator.validateHMAC(item, hmacKey);
  if (!valid) {
    // reject: do NOT process this item
    continue;
  }
  // safe to process item
}
```

Manual verification (illustrative) in Node.js:

```js
import crypto from "crypto";

function buildPayload(i) {
  const a = i.amount || {};
  const fields = [
    i.pspReference, i.originalReference, i.merchantAccountCode,
    i.merchantReference, a.value, a.currency, i.eventCode, i.success,
  ];
  return fields
    .map((f) => String(f ?? "").replace(/\\/g, "\\\\").replace(/:/g, "\\:"))
    .join(":");
}

function isValid(item, hmacKeyHex) {
  const key = Buffer.from(hmacKeyHex, "hex");
  const expected = crypto
    .createHmac("sha256", key)
    .update(buildPayload(item), "utf8")
    .digest("base64");
  const received = item.additionalData.hmacSignature;
  return crypto.timingSafeEqual(
    Buffer.from(expected), Buffer.from(received)
  );
}
```

Use a **constant-time comparison** (`crypto.timingSafeEqual`) to avoid timing attacks. The HMAC key is a **hex string** and must be decoded to bytes before use.

### Responding to Adyen

Your endpoint must return **HTTP 200** with the body `[accepted]` to acknowledge receipt:

```http
HTTP/1.1 200 OK
Content-Type: text/plain

[accepted]
```

Return `[accepted]` **only after** you have safely accepted the notification (validated and persisted/queued). If you return anything else or time out, Adyen **retries** with backoff. Acknowledge fast, process asynchronously.

### Reliability Rules

- **Verify HMAC on every item** before trusting it; reject mismatches.
- **Idempotency:** Adyen may deliver the same notification more than once. De-duplicate by `pspReference` + `eventCode`.
- **Acknowledge then process:** queue the work, return `[accepted]` quickly.
- **Check `live`:** the top-level `live` flag tells you if it came from test or live.
- **Validate basic auth** if configured, in addition to HMAC.
- Keep your endpoint public and reachable; do not block Adyen's IP ranges.

### Common Event Codes

| eventCode | Meaning |
|-----------|---------|
| `AUTHORISATION` | Payment authorized (check `success`). |
| `CAPTURE` / `CAPTURE_FAILED` | Capture result. |
| `REFUND` / `REFUND_FAILED` | Refund result. |
| `CANCELLATION` | Authorization cancelled. |
| `CANCEL_OR_REFUND` | Reversal result. |
| `CHARGEBACK` / `NOTIFICATION_OF_CHARGEBACK` | Dispute events. |
| `REPORT_AVAILABLE` | A report is ready to download. |

### Key Takeaways

- Webhooks (**standard notifications**) are the **source of truth**; never fulfill on front-end results alone.
- Always check **both** `eventCode` and `success`.
- **Verify HMAC-SHA256** on every notification item using your **hex** HMAC key and a constant-time comparison; reject mismatches.
- Respond **HTTP 200 with `[accepted]`** quickly, then process asynchronously; non-200 triggers retries.
- Handle **duplicate deliveries** idempotently using `pspReference` + `eventCode`.
- Use the official SDK `hmacValidator` rather than hand-rolling signature logic when possible.
