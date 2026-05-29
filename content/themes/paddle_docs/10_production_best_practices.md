# Paddle
## 10. Production Best Practices

You have built your catalog, checkout, subscriptions, and webhooks in sandbox. This final file is the **production readiness checklist** — security, reliability, observability, and the going-live process — distilled from how robust Paddle integrations are run in 2026.

### The Going-Live Sequence

Switching from sandbox to live is more than swapping a base URL. Work through this order:

1. **Complete seller verification** in the live dashboard (Paddle reviews your website/business). Start early — it gates real payments.
2. **Recreate your catalog in live** — products and prices from sandbox do **not** copy over. Script this with the API for consistency.
3. **Generate live credentials** — a live **API key** (`pdl_live_apikey_`), a live **client-side token** (`live_`), and a live **webhook secret** (`pdl_ntfset_`).
4. **Point config at live** — base URL `https://api.paddle.com`, remove `Paddle.Environment.set("sandbox")` from Paddle.js.
5. **Register live webhook destinations** and verify signature handling with the production secret.
6. **Run a real test transaction** with a real card, then refund it, to validate the full loop end-to-end.

### Secure Credential Management

- **Never** ship an API key or webhook secret to the client. Only the **client-side token** belongs in browser code.
- Store secrets in a **secrets manager** or environment variables, never in source control.
- Use **separate keys per environment**; the prefixes (`sdbx_` vs `live_`) help you assert you are not crossing wires.
- **Rotate** keys periodically and immediately if one leaks; Paddle lets you revoke and reissue keys.
- Scope keys with **minimum required permissions** where the dashboard allows.

### Webhooks Are Your Source of Truth

Recap the non-negotiables from file 08, because they cause the most production incidents:

- **Fulfill from verified webhooks**, never from the client `checkout.completed` event.
- **Verify the signature** on every webhook using the raw body and the endpoint's `pdl_ntfset_` secret.
- **Acknowledge with 2xx fast**, process asynchronously via a queue.
- **Deduplicate on `event_id`** — retries mean events arrive more than once.
- **Persist raw webhook payloads** before processing, so you can replay if downstream logic fails.

### Idempotency on Writes

Network failures can make you unsure whether a `POST` succeeded. Send an `Idempotency-Key` header so a safe retry never double-charges or double-creates:

```bash
curl -X POST https://api.paddle.com/transactions \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: order-7af3c9e2-2026-05-29" \
  -d '{ "items": [ { "price_id": "pri_01h...", "quantity": 1 } ] }'
```

Use a **stable, meaningful key** (e.g. derived from your order ID) so the same logical operation always reuses the same key.

### Pin the API Version

Always send `Paddle-Version: 1` so platform changes do not silently alter response shapes. Track Paddle's **developer changelog** and test new versions in sandbox before upgrading.

```bash
-H "Paddle-Version: 1"
```

### Handle Errors and Rate Limits Gracefully

- Inspect the structured `error` object (`type`, `code`, `detail`) and branch on it rather than just the HTTP status.
- Respect rate limiting: on `429`, back off using the response's rate-limit headers (e.g. `Retry-After`) with exponential backoff and jitter.
- Treat `4xx` as a bug in your request (fix and do not blindly retry); treat `5xx`/timeouts/`429` as transient (retry with backoff).

```js
async function paddleFetch(url, opts, attempt = 0) {
  const res = await fetch(url, opts);
  if (res.status === 429 || res.status >= 500) {
    if (attempt >= 5) throw new Error("Paddle retries exhausted");
    const wait = Math.min(2 ** attempt * 250, 8000) + Math.random() * 250;
    await new Promise((r) => setTimeout(r, wait));
    return paddleFetch(url, opts, attempt + 1);
  }
  return res;
}
```

### Reconciliation and Reporting

- Treat **Paddle as the source of truth for money**: read `details.totals` (`tax`, `fee`, `earnings`) rather than recomputing.
- Periodically **reconcile** your local subscription/access state against Paddle by listing subscriptions and transactions, catching any webhook you may have missed.
- Use **custom_data** consistently so every Paddle record maps back to a user/account in your system.

### Subscription Lifecycle Robustness

- React to `subscription.past_due` and `transaction.payment_failed` — Paddle runs **dunning**, but you may want to soft-limit features and email the user.
- On `subscription.canceled`, revoke access **at period end**, honoring time the customer already paid for.
- Always **preview** plan changes so customers see exact proration before confirming.
- Surface Paddle's `management_urls` / customer portal so users can self-serve payment updates and cancellations.

### Observability

- **Log** every webhook (with `event_id`) and every API call (with `request_id` from `meta`). Paddle's `request_id` is what support will ask for.
- **Monitor** webhook delivery success in the dashboard and alert on spikes in failures or `past_due`.
- **Alert** on payment failure rates, refund/chargeback rates, and checkout abandonment.

### Compliance and Trust

- Display Paddle as the merchant/billing descriptor where appropriate so customers recognize the charge and chargebacks drop.
- Link to Paddle-generated **invoices** for customers who need them.
- Keep your **product tax categories** accurate as your catalog evolves (file 09).

### Pre-Launch Checklist

- [ ] Seller verification approved in live.
- [ ] Live catalog created and IDs wired into config.
- [ ] Live API key, client-side token, and webhook secret in the secrets manager.
- [ ] `Paddle-Version` pinned on all requests.
- [ ] Webhook signature verification tested with the **live** secret.
- [ ] Idempotency keys on all write operations.
- [ ] Retry/backoff and `429` handling implemented.
- [ ] Event deduplication on `event_id` in place.
- [ ] Fulfillment driven by webhooks, not client events.
- [ ] Dunning / past-due / cancellation flows handled.
- [ ] Reconciliation job scheduled.
- [ ] Logging of `request_id` / `event_id` and monitoring/alerts configured.
- [ ] One real live transaction processed and refunded successfully.

### Key Takeaways

- Going live means **verification + recreating the live catalog + live credentials**, not just a URL swap.
- Keep the **API key and webhook secret server-side**; only the client-side token is public; rotate on leak.
- **Webhooks are the source of truth** — verify, ack fast, process async, and **deduplicate on `event_id`**.
- Use **idempotency keys** on writes, **pin `Paddle-Version`**, and implement **backoff for `429`/`5xx`**.
- **Reconcile against Paddle** regularly and read money from `details.totals` rather than recomputing.
- **Log `request_id`/`event_id`, monitor webhook delivery and failure rates**, and run the pre-launch checklist before taking real payments.
