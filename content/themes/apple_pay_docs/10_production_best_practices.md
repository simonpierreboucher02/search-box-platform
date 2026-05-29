# Apple Pay
## 10. Production Best Practices

You've built and tested Apple Pay. This final chapter is a production checklist: conversion, reliability, certificate operations, error handling, monitoring, and compliance, so your integration stays healthy after launch.

### Go-Live Checklist

| Area | Item |
|------|------|
| Certificates | Payment processing + (web) identity certs valid, expiries calendared |
| Domains | All production subdomains verified (not just staging) |
| Merchant ID | Entitled to the production app build |
| Secrets | Keys in vault/HSM, rotated, not in repo |
| PSP | Switched from test to live keys; webhooks live |
| Button | Official component, correct type/style, prominent placement |
| Feature detection | Graceful fallback when Apple Pay unavailable |
| Error handling | Field-level errors wired up; retries safe |
| Monitoring | Success rate, validation failures, decryption errors tracked |
| Compliance | PCI scope confirmed; physical-goods rule respected |

### Maximize Conversion

Apple reports that following best practices substantially raises checkout conversion. Concretely:

- **Show Apple Pay early and prominently** — express checkout on product and cart pages, above the fold, as the first option.
- **Pre-collect options** (size, color, quantity) before the button, since the sheet completes immediately.
- **Skip account creation** for guest checkout — Apple Pay supplies name, email, and address.
- **Request the minimum contact fields**; every extra field adds friction.
- **Don't gate the button** behind unnecessary steps; the value is speed.

### Reliability and Resilience

- **Always feature-detect** and fall back to a standard card form when Apple Pay is unavailable. Never show a broken button.
- **Time-box server calls** inside the sheet (validation, recalculation, authorization). The merchant session expires in **5 minutes** and the user expects sub-second responses.
- **Resolve every sheet event** — an unhandled selection event freezes the sheet.
- **Make authorization idempotent** — use an **idempotency key** (e.g. `transactionId` or your order id) so a retried `process` call doesn't double-charge.
- **Handle `oncancel`/`...DidFinish`** to reset UI cleanly when users back out.

### Certificate Operations

This is the most common cause of sudden outages.

- **Calendar expiries** (~25 months) and rotate **weeks ahead**, not on the day.
- **Support multiple active payment-processing certificates** keyed by `header.publicKeyHash` so you can roll keys with **zero downtime**: deploy the new private key, then let the new cert take over as old tokens drain.
- **Renew the merchant identity certificate** before it expires or all web validation fails simultaneously.
- **Monitor decryption failures** — a spike often signals a missing/expired key.

### Error Handling Strategy

| Failure | User-facing behavior | Engineering action |
|---------|----------------------|--------------------|
| Merchant validation fails | Sheet aborts; offer fallback | Alert on rate spike; check identity cert / SSRF whitelist |
| Selection event error | Field highlighted via error object | Validate serviceability server-side |
| Authorization declined | `STATUS_FAILURE` + `errors` | Log decline code; let user retry/another method |
| Decryption fails | Treat as failed payment | Check cert/key match by `publicKeyHash` |
| Network timeout | Abort gracefully | Idempotent retry; do not double-charge |

Use the granular error types so the user can self-correct in the sheet:

```javascript
session.completePayment({
  status: ApplePaySession.STATUS_FAILURE,
  errors: [
    new ApplePayError('addressUnserviceable', 'postalCode',
      'We can\'t deliver to this ZIP. Try another address.'),
  ],
});
```

```swift
completion(PKPaymentAuthorizationResult(
  status: .failure,
  errors: [PKPaymentRequest.paymentShippingAddressUnserviceableError(
    withLocalizedDescription: "We can't deliver to this address.")]))
```

### Monitoring and Analytics

Track, at minimum:

- **Apple Pay availability rate** — share of sessions where the button is eligible.
- **Button-to-authorization rate** — sheet opens vs. completed payments.
- **Merchant validation failure rate** — early warning for cert/domain issues.
- **Decryption / processing error rate** — keyed by `publicKeyHash` to spot a bad cert.
- **Authorization decline reasons** — from your PSP.
- **Conversion lift** — Apple Pay vs. manual card checkout.

Wire alerts on validation and decryption error spikes; these usually mean an expired certificate.

### Compliance and Privacy

- Keep **PCI scope minimal** by letting your PSP decrypt; if self-decrypting, maintain your attestation.
- **Never store** the raw token, decrypted PAN, or cryptogram beyond what's needed to authorize.
- Respect the **coarse-address-before-authorization** privacy model in your tax/shipping logic.
- Honor the **physical-goods rule**: Apple Pay for physical goods/services, **In-App Purchase** for digital content consumed in-app.

### Multi-Region and Recurring

- Set **`countryCode`/`currencyCode`** per storefront; confirm your PSP and supported networks per region.
- For subscriptions, use **`PKRecurringPaymentRequest`** (in-app) and present recurring terms in the sheet; store the resulting network token mandate via your PSP for future merchant-initiated charges.

### Keeping Current

Apple ships new Apple Pay **API versions** (line item types, coupons, deferred/recurring, richer capability APIs). Periodically:

- Bump the requested **version** after confirming `supportsVersion`.
- Review the **Apple Pay Merchant Integration Guide** and HIG for new button types and requirements.
- Re-test in **sandbox** after OS/Safari updates.

### Key Takeaways

- Run a full **go-live checklist**: live certs, all production domains verified, live PSP keys, monitoring on.
- **Conversion** comes from prominence, minimal fields, guest checkout, and pre-collected options.
- **Certificate expiry** is the top outage cause: calendar it, rotate early, and support **multiple certs by `publicKeyHash`**.
- Make authorization **idempotent**, **resolve every sheet event**, and provide **graceful fallbacks**.
- Use **granular error objects** so users self-correct; **monitor** validation/decryption failures for early warnings.
- Stay compliant (**PCI**, **physical-goods rule**, privacy) and **track new API versions** to keep the integration current.
