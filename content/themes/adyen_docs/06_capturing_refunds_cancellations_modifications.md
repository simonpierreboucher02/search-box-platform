# Adyen
## 6. Capturing, Refunds, and Cancellations (Modifications)

After a payment is authorized, you act on it with **modifications**: **capture** to collect funds, **cancel** to release an uncaptured authorization, **refund** to return captured funds, and **reversal** when you are unsure of state. In the modern Checkout API each modification has its own endpoint keyed by the original **PSP reference**.

### The Modification Endpoints

All modern modification endpoints follow the pattern `POST /payments/{paymentPspReference}/<action>`, where `paymentPspReference` is the PSP reference of the original authorization.

| Action | Endpoint | Purpose |
|--------|----------|---------|
| **Capture** | `/payments/{pspRef}/captures` | Collect authorized funds. |
| **Cancel** | `/payments/{pspRef}/cancels` | Void an authorization not yet captured. |
| **Refund** | `/payments/{pspRef}/refunds` | Return funds after capture. |
| **Reversal** | `/payments/{pspRef}/reversals` | Cancel if uncaptured, refund if captured (use when state is unknown). |

Each call returns its **own** PSP reference for the modification and is confirmed asynchronously by a webhook.

### Automatic vs. Manual Capture

Capture behavior is a merchant-account setting:

- **Automatic (immediate) capture** – Adyen captures right after authorization. The default for many accounts; suitable for instant fulfillment (digital goods).
- **Manual capture** – you decide when to capture. Required when you charge after shipping, or want to verify stock/fraud first. Authorizations expire if not captured within the scheme's window (commonly ~7 days for cards), so capture promptly.
- **Delayed automatic capture** – Adyen auto-captures after a configurable delay.

### Capturing a Payment

Capture the full or a partial amount. Partial captures are supported when enabled on your account.

```bash
curl https://checkout-test.adyen.com/v72/payments/8836183819713023/captures \
  -H "X-API-Key: YOUR_TEST_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 2b1c-capture-001" \
  -d '{
    "merchantAccount": "YourCompanyECOM",
    "amount": { "currency": "EUR", "value": 10000 },
    "reference": "CAPTURE-ORDER-12345"
  }'
```

Response:

```json
{
  "paymentPspReference": "8836183819713023",
  "pspReference": "8716183819714181",
  "status": "received",
  "amount": { "currency": "EUR", "value": 10000 },
  "reference": "CAPTURE-ORDER-12345"
}
```

`status: "received"` means accepted for processing, **not** final. The outcome arrives as a `CAPTURE` webhook with `success: true`.

### Cancelling an Authorization

Cancel releases a hold that has **not** been captured. After cancellation no funds move.

```bash
curl https://checkout-test.adyen.com/v72/payments/8836183819713023/cancels \
  -H "X-API-Key: YOUR_TEST_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "merchantAccount": "YourCompanyECOM",
    "reference": "CANCEL-ORDER-12345"
  }'
```

Confirmed by a `CANCELLATION` webhook.

### Refunding a Captured Payment

Refund returns funds to the shopper after capture. You can refund the full captured amount or issue multiple **partial refunds**, as long as their sum does not exceed the captured amount.

```bash
curl https://checkout-test.adyen.com/v72/payments/8836183819713023/refunds \
  -H "X-API-Key: YOUR_TEST_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: 2b1c-refund-001" \
  -d '{
    "merchantAccount": "YourCompanyECOM",
    "amount": { "currency": "EUR", "value": 4000 },
    "reference": "REFUND-ORDER-12345"
  }'
```

Confirmed by a `REFUND` webhook. A failed refund produces `REFUND_FAILED`.

### Reversal (Cancel-or-Refund)

If you do not know whether an authorization has been captured, use **reversal**. Adyen cancels it if still uncaptured, or refunds it if already captured.

```bash
curl https://checkout-test.adyen.com/v72/payments/8836183819713023/reversals \
  -H "X-API-Key: YOUR_TEST_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "merchantAccount": "YourCompanyECOM",
    "reference": "REVERSAL-ORDER-12345"
  }'
```

Reversal is the safest option for "make this charge go away" logic in race-condition-prone systems.

### Important Rules

- For payments with **multiple partial captures**, do **not** use the legacy `/cancelOrRefund` endpoint; use the dedicated `captures`/`refunds`/`cancels` endpoints.
- Every modification is **asynchronous**: the API response confirms acceptance, the **webhook** confirms the result.
- Store both the original `paymentPspReference` and each modification's `pspReference` for reconciliation.
- Refunds can only happen **after** capture; to undo an uncaptured authorization, cancel instead.

### Modification Webhook Event Types

| Event code | Triggered by |
|------------|--------------|
| `CAPTURE` | Capture processed. |
| `CAPTURE_FAILED` | Capture failed. |
| `CANCELLATION` | Cancel processed. |
| `REFUND` | Refund processed. |
| `REFUND_FAILED` | Refund failed. |
| `REFUNDED_REVERSED` | A completed refund was returned (for example, refund could not reach the shopper). |
| `CANCEL_OR_REFUND` | Reversal processed. |

### Key Takeaways

- Modifications use `POST /payments/{paymentPspReference}/{captures|cancels|refunds|reversals}`.
- **Capture** collects funds; default capture mode is account-configured (automatic vs. manual).
- **Cancel** voids uncaptured authorizations; **refund** returns captured funds (full or partial).
- Use **reversal** when capture state is unknown.
- Every modification is **asynchronous** and confirmed by a webhook, not the immediate API response.
- Avoid `/cancelOrRefund` for multi-partial-capture payments; store all PSP references.
