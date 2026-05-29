# Lemon Squeezy
## 10. Production Best Practices

This final chapter consolidates the series into a production playbook: securing secrets, designing a webhook-driven fulfillment system that survives failures, syncing state robustly, handling edge cases, observability, and a launch checklist. Everything here builds on chapters 1–9.

### Architecture: Webhooks as the Backbone

The single most important production principle: **derive entitlements from verified webhook events and the API, never from the browser.**

```
Customer ──► Checkout / Lemon.js overlay (UX only)
                     │
Lemon Squeezy ──► Signed webhook ──► Your endpoint
                     │ verify signature (HMAC-SHA256, raw body)
                     │ enqueue job (return 2xx fast)
                     ▼
              Background worker ──► update your DB entitlements
                     ▲
                     └── reconcile periodically via REST API (safety net)
```

### Secrets & Configuration

- Keep the **Bearer API key** and **webhook signing secret** in a secret manager / environment variables — never in client code, never in git.
- Use **separate test and live** keys and secrets, selected by environment.
- **Never embed the API key in distributed software**; clients use the License API with the license key (chapter 7).
- Rotate secrets if exposure is suspected; re-register webhooks with the new signing secret.

### Idempotent, Resilient Webhook Handling

From chapter 8, hardened for production:

1. **Verify first.** Reject bad/missing `X-Signature` with `401` and do no work.
2. **Acknowledge fast.** Persist the raw event and return `2xx` within seconds; do real work in a background queue. Slow handlers cause Lemon Squeezy retries and duplicate processing.
3. **Deduplicate.** Store a processed-event key (e.g., `event_name + data.id`, or order `identifier`). Skip anything already handled — retries and redeliveries are normal.
4. **Order-independence.** Events may arrive out of order or with overlap (`subscription_updated` before/after `subscription_created`). Make handlers converge to the same end state regardless of arrival order; prefer "set status to X" over "increment/toggle".
5. **Dead-letter.** If a job fails, retry with backoff and route persistent failures to a dead-letter queue with alerting — don't silently drop revenue events.

```js
async function onWebhook(req, res) {
  if (!verifySignature(req)) return res.status(401).end();   // chapter 8
  const evt = parse(req);
  if (await alreadyProcessed(evt.id)) return res.status(200).end();
  await queue.enqueue("ls-event", evt);   // do the heavy lifting async
  return res.status(200).end();
}
```

### State Sync: Webhooks + Reconciliation

Webhooks are reliable but not infallible (downtime, deploys, bugs). Add a **reconciliation job** as a safety net:

- Periodically (e.g., hourly/nightly) pull active subscriptions and recent orders via the REST API and compare to your DB.
- Correct any drift: a subscription that should be `expired` but still shows access, or a missed `order_created`.
- On startup after an outage, re-pull anything that changed during the gap.

```js
// Nightly reconciliation sketch
const subs = await listAllPaged("/subscriptions?filter[store_id]=1");
for (const s of subs) {
  const shouldHaveAccess = ["on_trial","active","paused"].includes(s.attributes.status)
    || (s.attributes.status === "cancelled" && notYetEnded(s.attributes.ends_at));
  await setEntitlement(s.attributes.customer_id, shouldHaveAccess);
}
```

### Mapping Lemon Squeezy State to Your Entitlements

A clear, centralized policy prevents bugs:

| Lemon Squeezy state | Access |
|---------------------|--------|
| Order `paid` (one-time) | Grant the purchased feature/license |
| Subscription `on_trial` / `active` | Full access |
| Subscription `paused` (`void`) | Withhold access during pause |
| Subscription `paused` (`free`) | Keep access during pause |
| Subscription `past_due` | Your grace window, then restrict |
| Subscription `cancelled` | Access until `ends_at` |
| Subscription `expired` / `unpaid` | Revoke |
| Order `refunded` | Revoke |
| License key `valid: false` | Lock the app |

Store the Lemon Squeezy `customer_id`, `subscription_id`, and `order` `identifier` on your user records so every future event maps unambiguously.

### Handling Money & Currency Correctly

- All API amounts are **integer cents** — never use floats for money.
- Use the order's `currency`; rely on `*_usd` fields only for normalized reporting.
- The `tax` portion is Lemon Squeezy's responsibility (MoR) — don't recompute or display your own tax.

### Edge Cases to Plan For

- **Email changes / multiple emails** — Reconcile by `customer_id`, not email; a buyer may use different emails.
- **Duplicate purchases** — A user might buy twice; decide whether to merge, refund, or stack.
- **Trial-to-paid transition** — Don't revoke at trial end; wait for `subscription_payment_failed` before restricting.
- **Failed renewal recovery** — Restore access on `subscription_payment_recovered` if you restricted on failure.
- **Cancelled-then-resumed** — `subscription_resumed` should re-grant; don't assume cancellation is final.
- **Plan changes mid-cycle** — Re-derive features from the new `variant_id` on `subscription_updated`/`subscription_plan_changed`.
- **Refunds** — `order_refunded` must revoke; partial refunds may not.

### Performance & Rate Limits

- Respect the API **rate limit**; on `429`, back off exponentially and retry.
- Prefer **`include=`** to embed related resources in one call instead of N+1 requests (chapter 2).
- **Cache** rarely-changing data (variant IDs, product catalog); refresh on a schedule, not per request.
- Page through collections via `links.next` rather than assuming a single page.

### Observability

- **Log** every webhook with `X-Event-Name`, `data.id`, signature-verification result, and handler outcome.
- **Alert** on signature failures (possible misconfiguration or attack), webhook handler errors, dead-letter growth, and reconciliation drift.
- Use the dashboard's **webhook delivery log** to inspect and **redeliver** failed events during incidents.
- Track business metrics (MRR, churn) from the dashboard or by aggregating subscription/customer data.

### Security Checklist

- [ ] API key and webhook secret in a secret manager, never client-side or in git.
- [ ] Webhook signature verified against the **raw body** with **constant-time** comparison.
- [ ] No Bearer API key shipped in any distributed/client app.
- [ ] `custom_data` carries only non-sensitive internal IDs, validated server-side.
- [ ] HTTPS everywhere; webhook endpoint not guessable / additionally locked down where possible.
- [ ] Separate test and live secrets per environment.

### Go-Live Checklist

- [ ] Full test-mode E2E checklist passed (chapter 9).
- [ ] Live products/variants created and **published**; live variant IDs in config.
- [ ] Live API key in production secrets.
- [ ] Live webhook registered with a production signing secret and all required events.
- [ ] Idempotency + dead-letter + reconciliation in place.
- [ ] Entitlement mapping reviewed against the table above.
- [ ] Monitoring/alerting wired up.
- [ ] One real low-value live purchase smoke-tested, then refunded.
- [ ] Customer portal link surfaced for self-service billing.
- [ ] Refund/cancellation policy published.

### Common Pitfalls (Avoid These)

- Provisioning on the **browser redirect / `Checkout.Success`** instead of the verified webhook.
- Verifying the signature against **re-serialized JSON** rather than the raw body.
- **Non-idempotent** handlers that double-grant on retries.
- Doing **heavy work synchronously** in the webhook handler and timing out.
- Reconciling users by **email** instead of `customer_id`.
- Treating money as **floats**.
- Shipping the **Bearer API key** in a client app.

### Key Takeaways

- Build fulfillment on **verified webhooks + background jobs**, and add **periodic reconciliation** via the REST API as a safety net.
- Make handlers **idempotent and order-independent**; acknowledge fast, process async, dead-letter failures.
- Centralize a clear **state → entitlement mapping** and key everything on **`customer_id`** and stable IDs, not email.
- Keep **secrets server-side**, verify signatures against the **raw body** in constant time, and never ship the API key in client software.
- Respect **rate limits**, use **`include`** and **caching**, handle money as **integer cents**, and instrument **logging/alerting**.
- Run the **go-live checklist** — including a real smoke purchase — before opening the gates.
