# Mollie
## 10. Production Best Practices

You have an integration that works in test mode. Going live well means making
it **reliable, secure, observable and compliant**. This final chapter is a
checklist-driven guide to running Mollie in production.

### Going live checklist

| Step | Action |
|------|--------|
| 1 | Complete Mollie **account verification** (KYC, bank account). |
| 2 | Activate the **payment methods** you need in the live profile. |
| 3 | Swap the **`test_` key for the `live_` key** via config, no code change. |
| 4 | Point `redirectUrl`/`webhookUrl` at **production HTTPS** URLs. |
| 5 | Re-run the **full flow with a small real payment** and refund it. |
| 6 | Confirm **webhooks reach production** and trigger fulfilment. |
| 7 | Verify **monitoring, alerting and reconciliation** are live. |

### Reliability

**Make everything idempotent.** Mollie may deliver a webhook more than once and
your reconciliation job may revisit the same payment. Guard every side effect
on the current state:

```javascript
async function fulfilOrder(order) {
  // Atomic guard: only the first caller transitions and ships
  const updated = await db.transition(order.id, 'paid', 'fulfilled');
  if (!updated) return;          // already fulfilled -> no-op
  await shipGoods(order);
  await sendConfirmationEmail(order);
}
```

**Always run a reconciliation job.** Webhooks can be missed during deploys or
outages. Periodically list recent payments and reconcile any order stuck in a
non-final state (see file 07). This guarantees eventual consistency.

**Handle retries and timeouts.** Return `200` only after persisting the result;
keep webhook handlers fast and push slow work (emails, invoices, ERP sync) to a
background queue.

**Respect rate limits.** The API is rate limited; back off on `429` responses,
and use **cursor pagination** (`_links.next`) for large lists rather than
hammering with concurrent requests.

### Correctness

- **Amounts are strings** with currency-correct decimals (`"10.00"`). Never
  build amounts with floating-point arithmetic — use integer minor units and
  format to a string.
- **Store the Mollie `id`** (`tr_...`, `ord_...`, `sub_...`) against your
  records for reconciliation and support.
- **Use `metadata`** to carry your own order id so webhooks and dashboard
  entries are traceable.
- **Trust only fetched status.** The webhook body carries just an `id`; fetch
  the resource for the real status.
- **Validate against `minimumAmount`/`maximumAmount`** and currency support per
  method before offering it.

### Security

- Keep `live_` keys, OAuth `client_secret` and tokens in a **secrets manager**;
  never in source control or client-side code.
- **Rotate** keys periodically and **revoke** immediately on suspected leak.
- Serve all redirect and webhook endpoints over **HTTPS**.
- Verify **signatures** on next-gen signed event webhooks; otherwise always
  re-fetch.
- Rely on Mollie's hosted checkout for **PCI** and **SCA/3-D Secure**
  compliance; use **Mollie Components** if you embed card fields so raw card
  data never hits your server.
- Apply **least-privilege OAuth scopes** for Connect integrations.

### Observability

You cannot operate payments blind. Instrument:

- **Structured logs** for every payment create, webhook receipt, status
  transition, refund and capture (with ids and amounts — never secrets or full
  card numbers).
- **Metrics**: payment success rate, webhook latency, refund volume,
  chargeback rate, `429` counts.
- **Alerts** on: spikes in `failed`/`expired`, webhook error rate, reconciler
  finding many stuck orders, or rising chargebacks.
- A **dashboard** correlating your order id (`metadata`) with Mollie ids for
  fast support and dispute handling.

### Error handling

Handle Mollie's HTTP status codes deliberately:

| Code | Meaning | Action |
|------|---------|--------|
| `200/201` | Success | Proceed. |
| `400/422` | Invalid request | Fix the payload; surface a clear error. |
| `401` | Bad/missing key | Check the API key/environment. |
| `403` | Not allowed | Check scope/permissions/testmode. |
| `404` | Not found | Verify the resource id. |
| `429` | Rate limited | Back off and retry. |
| `5xx` | Mollie issue | Retry with backoff; alert if persistent. |

Mollie error bodies include a machine-readable `status`, a `title`, and a
`detail` message plus a `_links.documentation` link — log these.

```json
{
  "status": 422,
  "title": "Unprocessable Entity",
  "detail": "The amount is required for this payment method.",
  "field": "amount"
}
```

### Financial operations

- Reconcile Mollie **settlements** against your bookkeeping; settlements group
  the payments, refunds and fees paid out to your bank.
- Track **fees** per transaction for accurate margins.
- Monitor **chargeback ratios**; high ratios risk account standing. Reduce them
  with 3-D Secure, fraud screening and responsive customer service.
- For subscriptions, watch for **failed/suspended** states (failed direct
  debits) and implement dunning (retry + customer notification).

### Performance & UX

- Use a **303 GET** redirect to the hosted checkout (never POST).
- Set a sensible **`locale`** so the checkout matches the customer's language.
- Offer the **right methods per market** (iDEAL in NL, Bancontact in BE) using
  amount/currency-filtered method discovery.
- Provide clear **paid / pending / failed** pages on return, re-fetching the
  payment to decide which to show.

### Pre-launch verification (final pass)

1. Real live payment end-to-end, then refunded. [ ]
2. Webhook fulfils even when the customer does **not** return. [ ]
3. Handler is **idempotent** (replay same id -> no double effect). [ ]
4. Reconciliation job recovers a deliberately "missed" webhook. [ ]
5. Failure paths (`failed`, `expired`, `canceled`) handled gracefully. [ ]
6. Secrets in a vault; HTTPS everywhere; alerts firing. [ ]
7. Refund, and (if used) capture and chargeback flows verified. [ ]

### Key Takeaways

- Going live is a **config change** (`test_` -> `live_`) plus production URLs
  and a real end-to-end test, not a rewrite.
- Build for **reliability**: idempotent handlers, a reconciliation job, fast
  `200` responses, `429` backoff, cursor pagination.
- Enforce **correctness**: string amounts, stored Mollie ids, `metadata`
  traceability, trust only fetched status.
- Lock down **security**: secrets management, HTTPS, signature verification,
  least-privilege scopes, PCI/SCA via hosted checkout.
- Add **observability** (logs, metrics, alerts) and disciplined **error
  handling** by HTTP status.
- Run **financial ops**: reconcile settlements/fees, watch chargebacks, handle
  subscription dunning — then complete the **pre-launch checklist**.
