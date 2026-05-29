# Plaid
## 10. Production Best Practices

You have built the integration; now you need it to run reliably at scale. This final chapter pulls together the operational disciplines that separate a demo from a production-grade Plaid integration: error handling, retries, monitoring, cost control, the launch checklist, and ongoing maintenance.

### Error Handling

Every Plaid error response has a consistent shape. Always branch on `error_type` first, then `error_code`.

```json
{
  "error_type": "ITEM_ERROR",
  "error_code": "ITEM_LOGIN_REQUIRED",
  "error_message": "the login details of this item have changed...",
  "display_message": "Please reconnect your account.",
  "request_id": "Aim3b..."
}
```

| error_type | Typical handling |
|------------|------------------|
| `ITEM_ERROR` | User action needed — usually re-link via update mode (`ITEM_LOGIN_REQUIRED`). |
| `INSTITUTION_ERROR` | Bank-side outage (`INSTITUTION_DOWN`). Retry later; inform the user. |
| `RATE_LIMIT_EXCEEDED` | Back off and retry with jitter. |
| `API_ERROR` | Transient Plaid-side issue. Retry idempotently. |
| `INVALID_INPUT` / `INVALID_REQUEST` | Bug in your code — fix, do not retry. |

Surface `display_message` to end users (it is user-safe); log `error_code` and `request_id` for support — `request_id` is what Plaid support needs to investigate.

### Retries & Idempotency

- **Retry transient errors only** (`API_ERROR`, `RATE_LIMIT_EXCEEDED`, `INSTITUTION_DOWN`) with exponential backoff and jitter.
- **Never retry** `INVALID_INPUT` / `INVALID_REQUEST` — they will always fail.
- **Make sync idempotent.** Upsert transactions by `transaction_id` and persist the cursor only after committing, so a retried `/transactions/sync` safely replays (chapter 6).

```js
async function withRetry(fn, max = 4) {
  for (let attempt = 0; ; attempt++) {
    try { return await fn(); }
    catch (e) {
      const code = e.response?.data?.error_code;
      const transient = ['RATE_LIMIT_EXCEEDED', 'INTERNAL_SERVER_ERROR', 'INSTITUTION_DOWN'];
      if (attempt >= max || !transient.includes(code)) throw e;
      const delay = Math.min(2 ** attempt * 250, 8000) + Math.random() * 250;
      await new Promise(r => setTimeout(r, delay));
    }
  }
}
```

### Use Webhooks, Not Polling

The single biggest reliability and cost win is to drive all freshness from webhooks (chapter 8) instead of cron-based polling. Run `/transactions/sync` only on `SYNC_UPDATES_AVAILABLE`, refresh balances only at the moment of a money-movement decision, and react to `ITEM` errors immediately rather than discovering them on the next user visit.

### Monitoring & Alerting

Instrument these signals and alert on anomalies:

| Metric | Why it matters |
|--------|----------------|
| Link conversion rate (open → success) | Drops indicate UX or institution problems. |
| Item error rate (`ITEM_LOGIN_REQUIRED` count) | Spikes mean users are losing connections. |
| Webhook delivery & processing lag | Stale data and stuck queues. |
| API latency & error rate by endpoint | Detect Plaid or institution degradation. |
| Per-product call volume | Cost driver — see below. |

The Plaid Dashboard provides Link analytics and Item health views; mirror the critical ones into your own observability stack so on-call can act without logging into Plaid.

### Cost Control

You are billed per product call (and per Item for some products). To keep costs predictable:

- **Request only the products you use.** Each product on an Item is billable.
- **Avoid redundant Balance calls** — it is a premium real-time endpoint; cache where freshness allows and call live only at decision time.
- **Remove unused Items** with `/item/remove` so you stop being billed for abandoned connections.
- **Lean on `/transactions/sync`** deltas rather than re-pulling full history.
- **Track per-product volume** against your contract tiers and set budget alerts.

### Connection Maintenance

Connections break over time — passwords change, consent lapses, institutions migrate to OAuth. Build a re-authentication funnel:

1. Detect via `ITEM` `ERROR` / `PENDING_EXPIRATION` webhook.
2. Mark the Item `needs_reauth` in your DB.
3. Next time the user is active (or via email), prompt them to reconnect.
4. Launch Link in **update mode** with the existing `access_token`.
5. Clear the error state on success.

A well-run integration treats re-auth as a normal, expected lifecycle event, not an exception.

### The Production Launch Checklist

Before flipping to Production traffic:

- [ ] Dashboard **company profile**, **application profile**, and **security questionnaire** completed and approved
- [ ] **Production secret** in a secrets manager; Sandbox secret removed from prod config
- [ ] **OAuth** redirect URIs / app identifiers registered for institutions you support
- [ ] Webhook endpoint deployed over HTTPS with **JWT verification** enabled
- [ ] `access_token` storage **encrypted**; logs scrubbed of tokens and PII
- [ ] Error handling covers `ITEM_LOGIN_REQUIRED`, `INSTITUTION_DOWN`, rate limits
- [ ] Re-auth / update-mode funnel implemented
- [ ] Monitoring + alerts on Link conversion, Item errors, webhook lag, cost
- [ ] `/item/remove` wired to user disconnection and account deletion
- [ ] Load-tested sync and webhook processing against expected Item volume

### Common Pitfalls

| Pitfall | Fix |
|---------|-----|
| Polling on a timer | Drive syncs from `SYNC_UPDATES_AVAILABLE`. |
| Not persisting the `link_token` before OAuth redirect | Store it; pass `receivedRedirectUri` on return. |
| Trusting unverified webhooks | Validate the `Plaid-Verification` JWT. |
| Persisting cursor before committing data | Save cursor only after a successful write. |
| Leaking tokens into logs | Scrub structured logs and error trackers. |
| Ignoring Item errors until user complains | React to `ITEM` `ERROR` webhooks immediately. |

### Key Takeaways

- Branch on `error_type`/`error_code`; show `display_message` to users, log `request_id` for support.
- Retry only **transient** errors with backoff + jitter; keep sync **idempotent** by upserting on `transaction_id`.
- Drive freshness from **webhooks**, not polling — it improves reliability and cuts cost.
- Monitor Link conversion, Item error rate, webhook lag, and per-product volume; control cost by requesting only needed products and removing dead Items.
- Build a **re-auth funnel** with update mode, and complete the full launch checklist (profiles, security review, encryption, verification) before going live.
