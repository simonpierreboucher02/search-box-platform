# PayPal
## 10. Production Best Practices

You have a working sandbox integration. This final chapter is a production
checklist: going live correctly, idempotency and retries, reconciliation,
observability, performance, and operational resilience for a real
money-moving system.

### Going Live Checklist

| Step | Detail |
|------|--------|
| Create a **live REST app** | Generates live client ID + secret |
| Swap **base URL** | `api-m.paypal.com` (no `sandbox`) |
| Swap **SDK client-id** | Use the live client ID in the browser SDK URL |
| Re-create **webhook subscriptions** | Live webhook IDs differ from sandbox |
| Confirm **business account** is verified | Required to receive/withdraw funds |
| Enable only needed **app features** | Least privilege |
| Verify **return/cancel URLs** | Point to production domain over HTTPS |

A single environment-config object makes the switch clean:

```js
const isLive = process.env.PAYPAL_ENV === "live";
export const paypalConfig = {
  base: isLive ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com",
  clientId: process.env.PAYPAL_CLIENT_ID,
  clientSecret: process.env.PAYPAL_CLIENT_SECRET,
  webhookId: process.env.PAYPAL_WEBHOOK_ID,
};
```

### Idempotency Everywhere

The single most important production practice for payments:

- **Order create / capture**: stable `PayPal-Request-Id` (UUID), reused on retry.
- **Refunds**: stable `PayPal-Request-Id`.
- **Payouts**: unique `sender_batch_id` per logical batch.
- **Webhooks**: deduplicate on event `id`.

PayPal honors `PayPal-Request-Id` for up to **45 days** and recommends the UUID
format (fits the 38-char limit).

```js
// Persist the request id with your local order so retries reuse it.
const requestId = order.paypalRequestId ?? crypto.randomUUID();
await db.orders.update(order.id, { paypalRequestId: requestId });
```

### Safe Retry Strategy

Money-moving calls can fail with `5xx` or timeouts **after** PayPal created the
transaction. Retry rules:

| Condition | Action |
|-----------|--------|
| `5xx` / timeout on capture | Retry same call with **same** `PayPal-Request-Id` |
| `429 Too Many Requests` | Back off exponentially, then retry |
| `4xx` (validation) | Do **not** retry blindly; fix the request |
| Network error before send | Safe to retry |

Use **exponential backoff with jitter** and cap total attempts.

### Reconciliation

Never treat the synchronous response as the sole source of truth.

- Reconcile your records against **webhooks** (`PAYMENT.CAPTURE.COMPLETED`,
  `PAYMENT.CAPTURE.REFUNDED`, payout item events).
- Periodically pull **Transaction Search / reporting** to catch any missed
  events.
- Store the **capture id**, **refund id**, **debug_id**, fees, and net amounts
  from `seller_receivable_breakdown` for accounting.
- Match `invoice_id` / `custom_id` you set on orders back to your internal
  records.

### Verify Amounts Server-Side

Before fulfilling, confirm the captured amount equals the expected price.
Never trust client-reported totals.

```js
const capture = details.purchase_units[0].payments.captures[0];
const paid = capture.amount;
if (paid.currency_code !== expected.currency || paid.value !== expected.value) {
  await flagForReview(order.id, paid, expected);
  return; // do not fulfill on mismatch
}
```

### Observability and Logging

- Log the **`debug_id`** from every PayPal response/error — it is the key support
  uses to trace a request.
- Emit structured logs/metrics for create, capture, refund, payout, and webhook
  events.
- Alert on spikes in `INSTRUMENT_DECLINED`, `5xx`, capture failures, or webhook
  verification failures.
- **Never** log full card data, tokens, or secrets.

### Performance

| Practice | Benefit |
|----------|---------|
| **Cache access tokens** (~9h) | Avoid a token call per request |
| Reuse HTTP connections (keep-alive) | Lower latency |
| Use `Prefer: return=minimal` when you don't need the full body | Smaller, faster responses |
| Load only needed SDK `components` | Faster page loads |
| Set sensible **timeouts** + retries | Resilience under load |

### Resilience and Failure Modes

- **Webhook listener down**: PayPal retries failed deliveries over time, but
  build a backfill job using reporting APIs for long outages.
- **Token endpoint slow**: serve from cache; refresh ahead of expiry (60s
  buffer).
- **Partial outages**: queue money-moving operations and process with idempotent
  retries rather than dropping them.

### Disputes and Chargebacks

- Subscribe to `CUSTOMER.DISPUTE.CREATED` and respond within PayPal's deadlines.
- Keep evidence (order details, shipping/tracking, communications).
- Strong 3DS authentication (`liability_shift`) reduces chargeback exposure.

### Operational Checklist Summary

- [ ] Live credentials, base URL, and SDK client-id swapped
- [ ] Live webhooks subscribed and **verification** enforced
- [ ] Idempotency keys on all POSTs and payout batches
- [ ] Server-side amount verification before fulfillment
- [ ] Retry with backoff; reuse request IDs on capture/refund retries
- [ ] Reconciliation job against webhooks + reporting
- [ ] `debug_id` logged; secrets/card data never logged
- [ ] Alerts on declines, 5xx, and webhook verification failures
- [ ] Dispute handling and 3DS in place

### Key Takeaways

- Going live = swap **base URL + credentials + SDK client-id**, re-create **live
  webhooks**, and verify the **business account**.
- Treat **idempotency** as non-negotiable: request IDs on create/capture/refund,
  `sender_batch_id` on payouts, dedupe webhooks by event `id`.
- Retry `5xx`/timeouts with the **same request id**; back off on `429`; never
  blind-retry `4xx`.
- **Reconcile** via webhooks + reporting and **verify captured amounts**
  server-side before fulfilling.
- Invest in **observability** (log `debug_id`), **performance** (cache tokens),
  and **resilience** (queues, backfill, dispute handling).
