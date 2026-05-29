# Google Pay
## 10. Production Best Practices

You have a working integration: button, token, PSP charge, callbacks, and security. This final document is the **production playbook** — the practices that maximize conversion, keep the integration reliable, and make it observable and maintainable over time.

### Conversion Optimization

The whole point of Google Pay is **higher checkout conversion**. Protect it:

- **Show the button early and prominently.** Place it above the fold at checkout; for eligible users it is faster than a card form.
- **Gate strictly on `isReadyToPay()`** but render the button **as soon as** it returns true — do not block on unrelated page work.
- **Use `prefetchPaymentData()`** after readiness so the first tap opens the sheet instantly.
- **Pick the right `buttonType`** (`buy`, `subscribe`, `checkout`…) so the call to action matches the flow.
- **Consider `checkoutOption: 'COMPLETE_IMMEDIATE_PURCHASE'`** for one-step buys; it changes the sheet's button to "Pay" and signals a final charge.
- **Offer a graceful fallback** (card form / other wallets) when `isReadyToPay()` is false.

### Maximize Card Acceptance

- Accept **both `PAN_ONLY` and `CRYPTOGRAM_3DS`** in `allowedAuthMethods` for the widest coverage.
- Include **all card networks your PSP supports** in `allowedCardNetworks` (e.g., `VISA`, `MASTERCARD`, `AMEX`, `DISCOVER`).
- Prefer **`CRYPTOGRAM_3DS`** flows where possible — device-tokenized cards carry authentication that can improve **fraud liability** and sometimes **interchange/authorization rates**.

### Reliability & Error Handling

Handle every outcome explicitly:

```js
client.loadPaymentData(request)
  .then(processPayment)
  .catch(err => {
    switch (err.statusCode) {
      case 'CANCELED':
        // user dismissed — silent, keep them on checkout
        break;
      case 'DEVELOPER_ERROR':
        // your request is malformed — log + alert, do not show user raw error
        logToMonitoring('gpay_developer_error', err);
        showGenericFallback();
        break;
      default:
        logToMonitoring('gpay_error', err);
        showGenericFallback();
    }
  });
```

- Treat **`CANCELED`** as a normal user action, not a failure metric.
- Treat **`DEVELOPER_ERROR`** as a code/config bug — alert engineering; never surface the raw message to users.
- Always provide a **fallback payment path** so a Google Pay hiccup never dead-ends the purchase.

### Idempotency & Double-Charge Prevention

Network retries are inevitable. Make the charge **idempotent** using a stable key (order ID), as shown in file 06. On the client, **disable the button after the first tap** until the result returns, to prevent rapid double submissions.

### Observability

Instrument the funnel so you can detect regressions quickly:

| Metric | Why it matters |
|--------|----------------|
| `isReadyToPay` true-rate | Eligibility / config health |
| Button impressions | Denominator for conversion |
| `loadPaymentData` open-rate | Tap-through |
| `CANCELED` rate | UX friction signal |
| Authorization success rate | PSP / token health |
| `DEVELOPER_ERROR` count | Should be ~0 in production |

> Google's Business Console also surfaces real-time monitoring for key APIs (`CreateButton`, `IsReadyToPay`, `LoadPaymentData`). Use it alongside your own metrics to spot integration issues.

### Configuration Management

- Drive `environment`, `merchantId`, `gateway`/`gatewayMerchantId`, and PSP keys from **environment variables / config**, not hard-coded literals.
- Keep the **Google Pay environment and PSP key set in lockstep** (`TEST`/sandbox vs `PRODUCTION`/live) — mismatches are a top cause of go-live failures.
- Centralize the **base request, card method, and tokenization spec** as shared constants so web and Android stay consistent.

### Subscriptions & Recurring Payments

A Google Pay token is **single-use**. For recurring billing:

1. Charge the first payment with the Google Pay token.
2. On success, have your **PSP save a customer / payment method**.
3. Bill subsequent cycles against the **stored PSP payment method**, not a new Google Pay token.
4. Use `buttonType: 'subscribe'` and clearly disclose recurring terms before the sheet.

### Keeping the Integration Current

- **Never self-host `pay.js`** — load from Google's CDN to receive updates automatically.
- **Watch the Android release notes** and keep `play-services-wallet` reasonably current (e.g., adopt the **Activity Result contracts** from 19.3.0+).
- **Pin `apiVersion: 2, apiVersionMinor: 0`**; only change deliberately if Google introduces a new minor.
- Periodically re-check **brand guidelines** and **acceptable-use policy** for changes.

### Pre-Launch Checklist

- [ ] `environment` and all IDs/keys promoted to production together
- [ ] Production access approved by Google
- [ ] Button compliant with brand guidelines, gated on `isReadyToPay()`
- [ ] `prefetchPaymentData()` wired for fast first open
- [ ] `PAN_ONLY` + `CRYPTOGRAM_3DS` and full network list enabled
- [ ] Server computes amount; idempotency keys in place; button disables on tap
- [ ] All error states handled with a fallback path
- [ ] Monitoring/metrics live; Console monitoring reviewed
- [ ] Recurring flows save a PSP payment method, not the raw token
- [ ] Real-card end-to-end charge tested and refunded

### Performance Tips

- **Lazy-load nothing critical late.** Load `pay.js` early (with `async`) so the client is ready when checkout renders, but call `isReadyToPay()` as soon as the script resolves.
- **Reuse the `PaymentsClient`.** Construct it once per page/session; constructing repeatedly wastes work and can re-trigger setup.
- **Prefetch.** `prefetchPaymentData()` measurably reduces first-open latency on the sheet.
- **Keep callbacks lean.** `onPaymentDataChanged` and `onPaymentAuthorized` block the sheet's spinner; cache shipping/tax tables and make the authorize call a single fast round-trip.

### Cross-Platform Consistency

If you ship both web and Android, treat the **JSON schema as the contract** and keep one source of truth:

| Shared piece | Keep identical across platforms |
|--------------|----------------------------------|
| `apiVersion` / `apiVersionMinor` | `2` / `0` |
| `allowedAuthMethods` | `PAN_ONLY`, `CRYPTOGRAM_3DS` |
| `allowedCardNetworks` | Same network list |
| `tokenizationSpecification` | Same gateway + merchant ID |
| `merchantInfo` | Same merchant name/ID |

Diverging configs cause "works on web, fails on Android" bugs that are hard to trace. Generate the request JSON from a shared definition where practical.

### Incident Response

When acceptance drops or errors spike:

1. Check the **Business Console real-time monitoring** for `IsReadyToPay`, `CreateButton`, `LoadPaymentData`.
2. Compare **Google Pay environment vs PSP key set** — the most frequent post-deploy break.
3. Inspect for **`DEVELOPER_ERROR`** spikes, which point to a malformed request after a config change.
4. Confirm the **gateway string / gatewayMerchantId** still match your PSP account.
5. Verify your **domain (web) / fingerprint (Android)** registration has not changed (e.g., a new signing key).

### Key Takeaways

- Drive conversion: render the button **early**, **gate on `isReadyToPay()`**, **prefetch**, and pick the right **`buttonType`** with a graceful **fallback**.
- Maximize acceptance with **`PAN_ONLY` + `CRYPTOGRAM_3DS`** and a full **card-network** list.
- Handle outcomes explicitly — **`CANCELED`** is normal, **`DEVELOPER_ERROR`** is a bug; always offer a fallback.
- Make charges **idempotent**, disable the button after the first tap, and **monitor the funnel** (plus Console real-time monitoring).
- Keep **Google Pay env and PSP keys in lockstep**, manage config via env vars, and store recurring credentials in the **PSP**, not the token.
- Stay current: **CDN-hosted `pay.js`**, updated **Wallet library**, pinned **`apiVersion 2`**, and periodic **brand/policy** re-checks.
