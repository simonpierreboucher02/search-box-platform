# Coinbase Commerce
## 10. Production Best Practices

You have the fundamentals, the API, webhooks, reconciliation, and security. This final chapter pulls everything together into a production playbook: a go-live checklist, resilience patterns, observability, cost awareness, and operational hygiene for running Coinbase Commerce at scale.

### Architecture recap

A robust production integration looks like this:

```
Browser ──► Your server (POST /charges, price computed server-side)
                 │
                 └─► Coinbase Commerce REST API ──► { id, code, hosted_url }
Browser ──► hosted_url (Coinbase-hosted checkout) ──► onchain payment (Base/USDC)
Coinbase ──► Webhook (HMAC-signed) ──► Your endpoint ──► verify ──► queue ──► fulfill (idempotent)
Nightly  ──► Reconciliation job (Commerce ledger vs your orders)
```

The webhook is the source of truth; the redirect is only a UX convenience.

### Go-live checklist

- [ ] Account verified; **settlement currency = USDC** confirmed
- [ ] **Production** API key created, stored in secret manager
- [ ] `X-CC-Version: 2018-03-22` pinned on every request
- [ ] Webhook endpoint registered (HTTPS) with the correct subscribed events
- [ ] Webhook **shared secret** loaded; signatures verified
- [ ] Amounts computed server-side; settlement re-verified before fulfillment
- [ ] Idempotency keyed on `event.id`
- [ ] Charge → order mapping persisted via `metadata.order_id`
- [ ] Reconciliation job scheduled
- [ ] Monitoring, alerting, and dashboards in place
- [ ] Runbook written for failed/underpaid/delayed charges
- [ ] Tested an end-to-end real low-value payment in production

### Resilience patterns

#### Retry outbound API calls with backoff

```javascript
async function withRetry(fn, { retries = 4, baseMs = 300 } = {}) {
  let attempt = 0;
  for (;;) {
    try {
      return await fn();
    } catch (err) {
      const status = err.status ?? 0;
      const retryable = status === 429 || status >= 500 || status === 0;
      if (!retryable || attempt >= retries) throw err;
      const delay = baseMs * 2 ** attempt + Math.random() * 100; // jitter
      await new Promise((r) => setTimeout(r, delay));
      attempt += 1;
    }
  }
}

const charge = await withRetry(() => createCharge(params));
```

Respect `429` rate limits — back off rather than hammering the API.

#### Process webhooks asynchronously

Acknowledge fast, then do the work in a queue so slow fulfillment never causes Coinbase to retry (and duplicate) deliveries:

```javascript
app.post('/webhooks/coinbase', (req, res) => {
  if (!verifyCommerceSignature(req.rawBody, req.get('X-CC-Webhook-Signature'), WEBHOOK_SECRET)) {
    return res.status(400).send('Invalid signature');
  }
  // Persist the raw event, then enqueue. ACK immediately.
  enqueue('commerce-events', req.body);
  res.status(200).send('ok');
});
```

The worker validates idempotency (`event.id`), re-verifies the amount, and fulfills.

#### Dead-letter and replay

If a worker repeatedly fails on an event, move it to a **dead-letter queue** and alert. Because you persisted the raw event, you can **replay** it after fixing the bug. The dashboard can also **resend** events.

### Observability

Track and alert on:

| Metric | Why it matters |
|--------|----------------|
| Charge creation success rate | API/integration health |
| Webhook signature failure count | Possible attack or misconfig |
| Time from `charge:created` → `charge:confirmed` | Customer experience |
| `UNRESOLVED` charge count | Reconciliation workload |
| Fulfillment latency | Order SLA |
| Dead-letter queue depth | Stuck events |

Emit structured logs (safe fields only — see chapter 9) and wire alerts for: spikes in signature failures, webhook delivery gaps, and growing unresolved/dead-letter counts.

### Cost and settlement awareness

- Coinbase Commerce charges a flat **1% per transaction** — no monthly or setup fee. Account for it as a processing cost in your margins.
- On a $100 ETH payment settling to USDC, you receive roughly **99 USDC**; onchain network fees on Base are typically under a cent.
- Encourage **USDC on Base** for the fastest, cheapest, most predictable settlement.
- Reconcile and book in **USDC** for consistent accounting, retaining `transaction_id`/`network` for audit and tax.

### Operational runbook (essentials)

| Scenario | Operator action |
|----------|-----------------|
| Webhook signature failures spike | Verify the shared secret matches dashboard; check for endpoint changes; suspect probing |
| Charge stuck in `PENDING` | Wait for onchain confirmation; retrieve charge to inspect `payments` |
| `UNRESOLVED` (underpaid) | Apply policy: top-up request / refund / accept (chapter 8) |
| `UNRESOLVED` (overpaid) | Fulfill, refund surplus or grant credit |
| Delayed payment | Apply grace-window policy; honor or refund |
| Orphaned charge in reconciliation | Match by `metadata.order_id`; investigate missing order |
| Suspected key leak | Rotate API key immediately in Settings → Security; redeploy |

### Versioning and change management

- Keep the **`X-CC-Version`** header pinned and explicit.
- When upgrading the API version, test the new response schema in staging first, then roll out behind a flag.
- Note that the official `coinbase-commerce-node` SDK was **archived in 2025** — prefer the direct REST integration documented here (stable HTTP contract) or a maintained community library, and watch for migration guidance toward the **Onchain Payment Protocol**.

### Scaling considerations

- Make charge creation and webhook processing **stateless and horizontally scalable**.
- Use a durable **queue** between webhook receipt and fulfillment.
- Ensure your **idempotency store** (processed `event.id`s) is shared across instances (database/cache), not per-process memory.
- Partition reconciliation work for large volumes; paginate charge listings with `next_uri`.

### Compliance and records

- Retain charge, payment, and event records per your jurisdiction's financial/tax requirements.
- Store both the **fiat `local` amount** and the **settlement (USDC) amount** plus the onchain `transaction_id`.
- Provide customers with clear receipts referencing the charge `code` and transaction id.

### Key Takeaways

- Treat the **webhook as the source of truth**, process it **asynchronously**, and keep fulfillment **idempotent** and horizontally scalable.
- Add **retries with backoff** for outbound calls, **dead-letter + replay** for failed events, and **observability** on signature failures, confirmation latency, and unresolved counts.
- Budget for the flat **1% fee**, settle in **USDC** (favor **Base**), and reconcile/book consistently with full audit trails.
- Pin **`X-CC-Version`**, manage upgrades in staging, and prefer the **direct REST integration** since the official Node SDK is archived.
- Ship with a complete **go-live checklist** and an **operational runbook** for pending, unresolved, delayed, and key-leak scenarios.
