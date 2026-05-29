# Stripe
## 10. Production Best Practices

You've built the integration; this final chapter is the checklist for running it reliably in production. It covers going live, API versioning and upgrades, idempotency and retries, error handling, observability, reconciliation, scaling, and operational readiness.

### Going Live Checklist

Before flipping to live mode:

- [ ] **Activate** your Stripe account (business details, bank account, identity verification).
- [ ] Swap **test keys** (`sk_test_` / `pk_test_`) for **live keys**, loaded from your secrets vault — not code.
- [ ] Register **live webhook endpoints** and store the **live signing secret**.
- [ ] Enable the **payment methods** you want in the live Dashboard.
- [ ] Configure **Radar rules**, dispute handling, and **payout schedule**.
- [ ] Confirm **emails/receipts**, branding, and the **Customer Portal** settings.
- [ ] Run a real low-value live transaction end-to-end, then refund it.

### Pin and Upgrade API Versions Deliberately

Stripe pins your account to a dated **API version** (e.g. `2026-05-27`). Breaking changes ship under new dated versions so existing code keeps working.

- **Pin the version explicitly in the SDK** so deploys are deterministic:

```js
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2026-05-27',
});
```

- Test upgrades by overriding per request with the **`Stripe-Version`** header before changing the account default.
- Read the **changelog**, upgrade in staging, run your full test suite, then bump production.
- Keep your **webhook handlers** tolerant of new event fields and new event types (ignore unknowns).

### Idempotency Everywhere

Network failures can leave you unsure whether a `POST` succeeded. Always send an **`Idempotency-Key`** on payment-creating requests so retries can't double-charge.

```python
stripe.PaymentIntent.create(
    amount=2000, currency="usd",
    automatic_payment_methods={"enabled": True},
    idempotency_key="order_6735_charge",
)
```

The SDKs also auto-retry safe failures when you set `maxNetworkRetries` — they attach idempotency keys internally.

### Robust Error Handling

Catch and branch on Stripe's typed errors; surface friendly messages for declines, alert on the rest.

```js
try {
  await stripe.paymentIntents.create(params, { idempotencyKey: key });
} catch (err) {
  switch (err.type) {
    case 'StripeCardError':        // decline — show err.message to user
      return showDecline(err.message);
    case 'StripeRateLimitError':   // back off and retry
      return retryWithBackoff();
    case 'StripeInvalidRequestError': // your bug — log and alert
    case 'StripeAPIError':
    case 'StripeConnectionError':
    default:
      logAndAlert(err);
      return showGenericError();
  }
}
```

### Respect Rate Limits

Stripe enforces per-account rate limits (higher in live than test). On `429`/`StripeRateLimitError`, **back off exponentially with jitter** and retry. Batch and cache where possible; avoid polling when a webhook will tell you the answer.

### Webhooks in Production

- **Verify signatures** on the raw body; reject anything that fails.
- **Ack within seconds** (return 2xx) and process heavy work on a **background queue** (SQS, Sidekiq, Celery, durable DB queue).
- Make handlers **idempotent** — dedupe by `event.id`; expect retries and out-of-order delivery.
- **Monitor delivery**: alert on rising failures so Stripe doesn't auto-disable the endpoint; use the Dashboard to resend.
- Use **multiple endpoints** to separate concerns (e.g. payments vs billing) and to fan out by team.

### Observability and Logging

- Log Stripe object IDs (`pi_`, `cus_`, `sub_`, `evt_`) and your `request-id` to correlate with Stripe's Dashboard logs.
- Never log card data, full secrets, or signing secrets.
- Track business metrics: success rate, decline reasons, 3DS challenge rate, dispute rate, MRR/churn.
- Set alerts on **payment failure spikes**, webhook failures, and dispute creation.

### Reconciliation and Reporting

- Reconcile Stripe **payouts** to your bank using the **balance transactions** report and the Dashboard's reporting / Sigma.
- Use the `transfer_group` and `metadata` (your `order_id`) to tie Stripe records back to your ledger.
- For accounting, pull **Reporting** exports or use **Stripe Sigma** (SQL over your data) and the **Revenue Recognition** product for accrual reporting.

### Money Movement and Payouts

- Configure a **payout schedule** (daily/weekly/monthly) appropriate to your cash-flow needs.
- Handle **negative balances**, **refunds**, and **disputes** (chargebacks): respond to disputes promptly with evidence; they have deadlines.
- For Connect, decide who bears **dispute/loss liability** via controller properties (Chapter 8).

### Scaling Considerations

- Stripe scales to very high throughput (e.g. usage-based metering ingests very large event volumes in real time) — design your side to match: queue webhooks, batch meter events, and avoid synchronous fan-out.
- Cache rarely-changing data (Prices, Products) instead of refetching per request.
- Use **expand** judiciously to cut round-trips, and **auto-pagination** for large lists.

### Security Recap

- Use **restricted API keys** with least privilege; rotate on suspicion.
- Keep **Stripe.js loaded from Stripe's CDN** so security patches apply automatically.
- Enforce **HTTPS** and verify **webhook signatures** everywhere.
- Keep PCI scope at **SAQ A** by never touching raw card data.

### Production Readiness Table

| Area | Must-have |
|------|-----------|
| Keys | Live RAKs from a vault; rotation plan |
| Versioning | SDK-pinned `apiVersion`; staged upgrades |
| Payments | Idempotency keys; typed error handling |
| Webhooks | Signature verification; queue + dedupe; monitoring |
| Fraud | Radar rules; 3DS for risky payments; dispute workflow |
| Money | Payout schedule; reconciliation; dispute deadlines |
| Observability | ID + request-id logging; failure/dispute alerts |

### Key Takeaways

- Complete the **go-live checklist**: activate, swap to live keys/webhooks, enable methods, run a real transaction.
- **Pin the API version** in your SDK and upgrade deliberately through staging using the changelog.
- Make every payment request **idempotent**, handle **typed errors**, and **back off** on rate limits.
- Run webhooks with **signature verification, fast 2xx, background queues, dedupe, and monitoring**.
- Invest in **observability, reconciliation, dispute handling, and payout configuration** — and keep security tight with RAKs, HTTPS, and CDN-loaded Stripe.js.
