# Authorize.net
## 10. Production Best Practices

You have learned the API model, charging, tokenization, profiles, subscriptions, webhooks, and security. This final chapter pulls it together into a production checklist: going live cleanly, building resilient code, handling money correctly, and operating the integration over time.

### Going Live: The Cutover Checklist

1. **Obtain production credentials** from the live Merchant Interface (`https://account.authorize.net`): API Login ID, a fresh Transaction Key, Signature Key, and Public Client Key.
2. **Swap every endpoint** from `apitest`/`jstest`/`test` to `api`/`js`/`accept` production hosts.
3. **Switch credentials via config**, not code edits — one environment variable should flip the whole app.
4. **Re-register webhooks** against the production REST endpoint (sandbox webhooks do not carry over).
5. **Confirm your merchant account is active** and funded for settlement.
6. **Run a small real transaction** ($0.01–$1.00), confirm it appears in reporting, then **refund or void** it.
7. **Verify TLS 1.2+** on all outbound calls and on your webhook receiver.

| Concern | Sandbox host | Production host |
|---------|--------------|-----------------|
| Transactional / REST | `apitest.authorize.net` | `api.authorize.net` |
| Accept.js | `jstest.authorize.net` | `js.authorize.net` |
| Hosted page | `test.authorize.net` | `accept.authorize.net` |
| Merchant Interface | `sandbox.authorize.net` | `account.authorize.net` |

### Environment Configuration Pattern

Drive everything from one flag so promotion is a config change, never a code change:

```javascript
const ENV = process.env.AUTHNET_ENV; // "sandbox" | "production"
const hosts = {
  sandbox:    { api: "apitest.authorize.net", js: "jstest.authorize.net" },
  production: { api: "api.authorize.net",      js: "js.authorize.net" }
};
const apiUrl = `https://${hosts[ENV].api}/xml/v1/request.api`;
```

### Money Handling Done Right

- **Use strings/decimals, never floats.** Send `"49.99"`, not a float `49.99`, to avoid rounding artifacts. Compute totals in integer cents internally.
- **Round before sending.** Submit exactly two decimal places.
- **Match capture ≤ authorization.** A `priorAuthCaptureTransaction` may capture the same or a lesser amount, never more.
- **Void before settlement, refund after.** Picking the wrong one errors out (Chapter 4).
- **Reconcile daily** with `getSettledBatchListRequest` against your own ledger.

### Resilient Request Handling

```javascript
async function charge(payload, { retries = 2 } = {}) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(30000)
      });
      const text = (await res.text()).replace(/^﻿/, ""); // strip BOM
      const data = JSON.parse(text);
      return data;
    } catch (err) {
      // Retry only on network/timeout errors, NOT on a returned decline.
      if (attempt === retries) throw err;
      await new Promise(r => setTimeout(r, 500 * 2 ** attempt)); // backoff
    }
  }
}
```

Key rules:

- **Set timeouts** on every call (30s is reasonable).
- **Retry only transport failures**, never a declined/errored *response* — that would risk double charges.
- **Strip the BOM** before JSON parsing.
- **Lean on duplicate detection.** Authorize.Net rejects near-duplicate charges within its `duplicateWindow`; design retries to respect this and key idempotency off your own order ID via `refId`.

### Robust Response Interpretation

Always evaluate both layers (Chapter 3):

```javascript
function interpret(resp) {
  if (resp.messages.resultCode !== "Ok") {
    return { ok: false, kind: "request_error", codes: resp.messages.message };
  }
  const code = resp.transactionResponse?.responseCode;
  switch (code) {
    case "1": return { ok: true,  kind: "approved", transId: resp.transactionResponse.transId };
    case "2": return { ok: false, kind: "declined" };
    case "3": return { ok: false, kind: "error" };
    case "4": return { ok: false, kind: "held_for_review" };
    default:  return { ok: false, kind: "unknown" };
  }
}
```

Persist the **`transId`** for every transaction — it is the handle for voids, refunds, and reporting.

### Webhook Operations

- **Verify the `X-ANET-Signature`** HMAC-SHA512 on every webhook (Chapter 8) before acting.
- **Respond 200 fast**, process asynchronously (queue), so the gateway does not retry or disable your endpoint.
- **Deduplicate** by `notificationId` — deliveries can repeat.
- **Reconcile** missed events with a scheduled reporting sweep; webhooks are best-effort, reporting is authoritative.

### Subscription Operations (ARB)

- Fund subscriptions from **CIM profiles** so customers can update cards without touching the subscription.
- Subscribe to `subscription.suspended` / `subscription.expiring` webhooks to proactively recover failing cards and prompt renewals.
- Monitor with `ARBGetSubscriptionStatusRequest`; reconcile the daily ARB email.

### Observability and Auditing

- **Log request/response metadata** (refId, transId, response/result codes, timing) — **never** card data.
- **Alert** on spikes in declines, errors, held transactions, or webhook signature failures.
- **Audit access** to credentials and the Merchant Interface; enable MFA.

### Maintenance Over Time

- **Rotate keys** periodically and immediately on suspected compromise (rotation disables the old key).
- **Watch the API change log** (`developer.authorize.net/api/changes.html`) for new fields and deprecations.
- **Keep SDKs updated** for TLS and security fixes.
- **Re-validate PCI** annually (SAQ + ASV scans) and re-confirm your scope hasn't grown (e.g. accidental raw-card handling).
- **Keep Accept.js loaded from Authorize.Net's domain** — never bundle or pin a self-hosted copy.

### Production Readiness Summary

| Area | Must-have |
|------|-----------|
| Endpoints | All production, switched by config |
| Credentials | Fresh, in secrets manager, MFA on portal |
| Money | Decimal strings, void/refund logic, daily reconciliation |
| Resilience | Timeouts, transport-only retries, idempotency by refId |
| Webhooks | Signature-verified, fast-200, deduped, reconciled |
| Security | TLS 1.2+, no PAN logging, least privilege |
| Compliance | Lowest feasible SAQ via tokenization; annual revalidation |

### Key Takeaways

- Promote to production by **switching config**, re-registering webhooks, and running a real then-refunded smoke test.
- Handle money as **decimal strings/cents**, capture ≤ auth, and **reconcile settlements daily**.
- **Retry only transport errors**, never declines; use **timeouts**, **BOM stripping**, and **idempotency via `refId`** to avoid double charges.
- Interpret **both** result layers and persist every **`transId`**.
- Operate webhooks defensively (verify, fast-200, dedupe, reconcile) and **maintain** the integration: rotate keys, track the change log, keep SDKs current, and revalidate **PCI** yearly.
