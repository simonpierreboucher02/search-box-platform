# Checkout.com
## 10. Production Best Practices

You have integrated payments, authentication, webhooks, and payouts in the sandbox. This
final file is the **go-live playbook**: what to verify before production, how to operate
reliably at scale, and how to maximize approval rates while staying compliant.

### Pre-Launch Checklist

| Area | Check |
|------|-------|
| **Keys** | Production keys issued; sandbox keys removed from prod config |
| **Base URLs** | Switched to `https://{prefix}.api.checkout.com` |
| **Webhooks** | Production endpoint registered, signed, verified, idempotent |
| **3DS** | Enabled where SCA applies; tested challenge + frictionless |
| **Idempotency** | Keys sent on all payments and payouts |
| **Error handling** | All `4xx`/`5xx` paths handled gracefully |
| **Logging** | No PAN/CVV/secret keys ever logged |
| **PCI** | Correct SAQ completed (A for Flow) |
| **Reconciliation** | Settlement reports mapped to orders |
| **Monitoring/alerts** | Decline-rate and webhook-failure alerts wired |

### Reliability Patterns

**Idempotency on every mutation.** Generate a stable `Cko-Idempotency-Key` (e.g. a UUID
tied to the order) so network retries never double-charge or double-pay.

```js
const idempotencyKey = `order:${orderId}:charge`;
await cko.payments.request(payload, idempotencyKey);
```

**Retry with backoff** on transient failures (`429`, `5xx`, timeouts) — but only for
idempotent calls:

```js
async function withRetry(fn, attempts = 4) {
  for (let i = 0; i < attempts; i++) {
    try { return await fn(); }
    catch (e) {
      const retryable = [429, 500, 502, 503, 504].includes(e.http_code);
      if (!retryable || i === attempts - 1) throw e;
      await new Promise((r) => setTimeout(r, 250 * 2 ** i)); // 250ms,500ms,1s,2s
    }
  }
}
```

**Webhooks as source of truth.** Treat the synchronous response as preliminary; finalize
order state from verified webhooks, and re-confirm critical states with
`GET /payments/{id}`.

**Graceful timeouts.** If `POST /payments` times out, do **not** assume failure — replay
with the same idempotency key, or query the payment by `reference`.

### Maximizing Approval Rates

Declines cost revenue. Improve acceptance with:

- **Network tokens** — use `source.type: "network_token"` (or Flow's network
  tokenization). Network tokens lift authorization rates and auto-update on card reissue.
- **Network token + fallback card** — supply a network token plus a fallback card so a
  network-token decline can be retried with the card automatically.
- **3DS where it helps** — authentication can both satisfy SCA and reduce issuer
  declines on risky transactions.
- **Account Updater** — keep stored credentials fresh as cards expire/reissue.
- **Intelligent retries** — for soft declines (e.g. `20051` insufficient funds), retry
  later; for hard declines (e.g. `20005` stolen card), do not retry.
- **Smart routing** — let Checkout.com route across acquirers/corridors for the best
  acceptance.

**Decline-handling guide:**

| `response_code` | Summary | Retry? |
|-----------------|---------|--------|
| `20051` | Insufficient funds | Yes, later |
| `20061` | Withdrawal limit exceeded | Yes, later |
| `20005` | Declined - do not honour | No |
| `20014` | Invalid card number | No (fix data) |
| `30015` | No such issuer | No |

### Observability

- **Use `reference` and `metadata`** to correlate payments with your orders, customers,
  and carts. Searchable in the Dashboard and reports.
- **Track key metrics:** authorization rate, capture rate, refund rate, dispute rate,
  webhook delivery success, p95 API latency.
- **Alert** on spikes in declines or webhook 5xx responses — they often signal an
  outage or a config regression.

### Disputes & Chargebacks

React to `dispute_received` webhooks promptly. Maintain a workflow to gather evidence
(order, delivery, 3DS results) and submit it within the scheme deadline. **3DS-authenticated**
transactions usually carry **liability shift**, reducing your exposure to fraud disputes.

### Reconciliation & Settlement

- Pull **settlement / financial reports** and match each payout/settlement line to your
  internal ledger.
- Account for **fees**, **refunds**, **chargebacks**, and **FX** when reconciling.
- For payouts, confirm delivery via `payment_paid` and watch for `payment_returned`.

### Compliance & Data Hygiene

- Complete the appropriate **PCI SAQ** and renew it annually.
- Honor **data subject** requests; minimize stored PII.
- Apply **AML/sanctions** screening on payouts; capture accurate sender/recipient data.
- Respect **SCA/PSD2** in Europe; document any exemption strategy.

### Operational Runbook

1. **Rotate** secret and webhook keys on a schedule and after any suspected exposure.
2. **Monitor** dashboards and alerts daily.
3. **Replay** failed webhooks from the Dashboard if your endpoint had downtime.
4. **Load test** against the sandbox before high-traffic events.
5. **Document** your decline-handling and retry policy for on-call engineers.

### Going Live: Final Steps

1. Switch keys and base URLs to **production**.
2. Run a **small real transaction** end to end (charge, capture, refund) to validate.
3. Confirm a **production webhook** is received and verified.
4. Enable **monitoring and alerts**.
5. Keep the **sandbox** wired in CI for ongoing regression testing.

### Key Takeaways

- Before go-live, verify **keys, base URLs, webhooks, 3DS, idempotency, logging, PCI,
  and reconciliation** against the checklist.
- Build for reliability with **idempotency keys**, **backoff retries**, and
  **webhook-as-source-of-truth**, handling timeouts by safe replay.
- Lift approval rates with **network tokens (+ fallback card)**, **Account Updater**,
  **3DS where it helps**, and **intelligent retries** by decline type.
- Operate with **observability** (metrics + alerts), prompt **dispute** handling, and
  rigorous **settlement reconciliation**.
- Stay compliant: **PCI SAQ**, **SCA/PSD2**, and **AML** for payouts; rotate secrets and
  keep a clear **runbook**.
