# Square
## 10. Production Best Practices

You have built and tested every flow in the Sandbox. This final chapter is the checklist and the patterns for running a Square integration **in production**: going live, resilience, observability, versioning, and long-term maintenance.

### Going Live Checklist

| Step | Action |
|------|--------|
| Credentials | Switch to **production** access token / OAuth, base URL `connect.squareup.com` |
| App ID | Use the **production Application ID** in the Web Payments SDK and the production `square.js` |
| Webhooks | Create a **production** subscription with the **production signature key** |
| Versioning | Pin `Square-Version` and confirm it matches what you tested |
| Locations | Use real `location_id` values from the live account |
| Secrets | Load production secrets from a vault, not `.env` files in the repo |

Never mix Sandbox and production credentials — they are not interchangeable, and a mismatch fails authentication.

### Pin and Manage the API Version

Always send an explicit `Square-Version` header so an upstream change never silently alters behavior:

```bash
-H 'Square-Version: 2026-01-22'
```

When adopting a newer version: read the changelog, bump the header in Sandbox, run your full test suite, then roll out behind a deploy you can revert. Bump the **webhook subscription** version in the same cycle so event payloads stay consistent with your parser.

### Idempotency Everywhere

Every write operation that moves money or creates records should carry a **persisted** idempotency key. Generate it before the first attempt, store it with the operation, and reuse it on retry.

```js
import { randomUUID } from "node:crypto";

async function chargeOnce(order) {
  order.idempotencyKey ??= randomUUID();
  await order.save();
  return client.payments.create({
    idempotencyKey: order.idempotencyKey,
    sourceId: order.paymentToken,
    amountMoney: { amount: BigInt(order.totalCents), currency: "USD" },
    locationId: process.env.SQUARE_LOCATION_ID,
  });
}
```

### Retries and Backoff

Networks and rate limits will fail some calls. Retry **safely** — only operations protected by idempotency keys or read-only GETs — with **exponential backoff and jitter**.

```js
async function withRetry(fn, attempts = 4) {
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      const status = err.statusCode ?? 0;
      const retryable = status === 429 || status >= 500;
      if (!retryable || i === attempts - 1) throw err;
      const backoff = 2 ** i * 200 + Math.random() * 100; // jitter
      await new Promise((r) => setTimeout(r, backoff));
    }
  }
}
```

Respect `429` responses; back off rather than hammering the API.

### Reconcile with Webhooks, Not Polling

Treat the synchronous CreatePayment response as *optimistic* and let **webhooks** be the source of truth for final state:

- Mark an order "pending" when you submit the charge.
- Confirm "paid" only when `payment.updated` arrives with `status: COMPLETED` (verified signature).
- Run a periodic reconciliation job that lists payments/orders for a window and repairs any state your webhook handler missed (events can be delayed or, rarely, dropped).

This protects you from lost responses and at-least-once delivery alike.

### Idempotent, Deduplicated Webhook Handlers

In production your webhook endpoint must:

1. Verify the signature (constant-time).
2. Return **2xx immediately**, then process on a queue.
3. **Deduplicate** on `event_id`.
4. Apply effects **idempotently** so a replay is a no-op.

```js
async function handleEvent(event) {
  if (await alreadyProcessed(event.event_id)) return; // dedupe
  switch (event.type) {
    case "payment.updated":
      await syncPayment(event.data.object.payment);
      break;
    case "oauth.authorization.revoked":
      await offboardMerchant(event.merchant_id);
      break;
  }
  await markProcessed(event.event_id);
}
```

### OAuth Token Hygiene (Multi-Seller Apps)

- Store tokens **per `merchant_id`**, encrypted at rest.
- **Refresh proactively** — every 7 days or less — rather than waiting for the 30-day expiry.
- For **PKCE** apps, remember refresh tokens are **single-use** and expire after 90 days; persist the new one each refresh.
- Handle `oauth.authorization.revoked` by deleting stored tokens and disabling that seller's automation.

### Observability and Money Reconciliation

| Practice | Why |
|----------|-----|
| Log `event_id`, `payment.id`, `order.id`, `idempotency_key` | Trace any transaction end to end |
| Alert on decline-rate spikes and webhook signature failures | Early fraud / misconfiguration signal |
| Daily reconciliation vs. Square reporting | Catch drift between your ledger and Square's |
| Never log tokens, PANs, or secrets | Stay PCI-safe and avoid leaks |

### Error Handling Discipline

Branch on the structured `errors[].category` / `errors[].code`, not on human strings:

| Category | Typical response |
|----------|------------------|
| `PAYMENT_METHOD_ERROR` | Ask buyer to retry with a new token |
| `INVALID_REQUEST_ERROR` | Bug in your request — fix and do not blind-retry |
| `RATE_LIMIT_ERROR` (429) | Back off with jitter |
| `API_ERROR` (5xx) | Retry idempotent ops; alert if persistent |

### Use the Official SDKs

Prefer the maintained SDKs (`square` for Node, `squareup` for Python, plus Java/.NET/PHP/Ruby/Go) over hand-rolled HTTP. They keep models current with the pinned API version, handle pagination cursors, and reduce serialization bugs. Keep the SDK dependency updated and re-test on upgrades.

### Maintenance Rhythm

- Watch the Square developer changelog and deprecation notices.
- Re-test against new API versions in Sandbox on a regular cadence.
- Rotate the webhook signature key and audit OAuth scopes periodically.
- Keep SDKs and TLS/crypto libraries patched.

### Key Takeaways

- Going live means swapping **every** credential, URL, App ID, and webhook to production — never mix environments.
- **Pin `Square-Version`**, upgrade deliberately in Sandbox, and keep your webhook subscription version in lockstep.
- Make all money-moving writes **idempotent** and retry only with **exponential backoff + jitter**, respecting `429`.
- Treat **webhooks as the source of truth**, with deduped idempotent handlers plus a periodic **reconciliation** job.
- For multi-seller apps, store OAuth tokens per `merchant_id`, **refresh proactively**, and offboard on revocation.
- Branch on structured **error codes**, use the **official SDKs**, never log secrets, and maintain a regular **patch/audit cadence**.
