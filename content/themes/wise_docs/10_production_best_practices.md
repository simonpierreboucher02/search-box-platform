# Wise API
## 10. Production Best Practices

You have the full pipeline: quotes, recipients, transfers, balances, webhooks, and SCA.
This final file distills the operational discipline needed to run a Wise integration
**reliably and safely in production** — idempotency, error handling, reconciliation,
funding hygiene, security, and a go-live checklist.

### Idempotency Everywhere

Payments must never double-execute. Apply Wise's **per-operation** idempotency
consistently:

| Operation                         | Idempotency mechanism                      |
|-----------------------------------|--------------------------------------------|
| Create transfer (`POST /v1/transfers`) | `customerTransactionId` (UUID in body) |
| Convert/move between balances     | `X-idempotence-uuid` header                |
| Your webhook handlers             | Dedupe on `(resource.id, state, occurred_at)` |

Generate the idempotency value **before** the first attempt, persist it, and **reuse the
same value on every retry** of that logical operation.

### Robust Error Handling & Retries

- Parse the structured `errors[]` body (`code`, `message`, `path`) for `400`/`422` and
  surface actionable messages.
- Treat **`403`** specially — it is usually an **SCA challenge** (`x-2fa-approval`), not a
  permanent failure. Clear it and retry (file 09).
- On **`429`** (rate limited) and `5xx`, retry with **exponential backoff + jitter**.
  Only retry idempotent calls, or non-idempotent calls that carry an idempotency key.
- Set sensible **timeouts** and **connection pools**; never block a user request on a
  long Wise call — do money movement asynchronously.

```python
import time, random

def with_backoff(call, max_attempts=5):
    for attempt in range(max_attempts):
        resp = call()
        if resp.status_code not in (429, 500, 502, 503, 504):
            return resp
        sleep = min(2 ** attempt + random.random(), 30)
        time.sleep(sleep)
    return resp
```

### Quote Freshness

The locked rate expires (~30 minutes) at `rateExpirationTime`. In production:

- Create the **authenticated quote** as close to transfer creation as possible.
- If the user lingers, **re-quote** before creating/funding the transfer.
- Never fund against an expired quote — handle the resulting error by re-quoting.

### Funding & Balance Hygiene

- **Check available balance before funding** (`amount` − `reservedAmount` ≥ source +
  fee) to avoid insufficient-funds rejections.
- Automate **balance top-ups / conversions** so payout currencies are funded ahead of
  demand.
- Monitor `reservedAmount` — in-flight transfers reserve funds and reduce spendable cash.

### Event-Driven Status, Not Polling

- Rely on **`transfers#state-change`** webhooks for status; reserve polling for a slow
  reconciliation safety net.
- **Verify the `X-Signature-SHA256` signature** on every webhook (RSA/SHA-256/Base64)
  against the correct environment's public key, using the **raw** body.
- Order events by **`occurred_at`** (delivery order is not guaranteed); make handlers
  **idempotent** and respond with a fast `2xx`.

### Reconciliation

- Persist and correlate every ID: `profileId`, `quoteId`, recipient `id`, `transferId`,
  `customerTransactionId`, and balance account `id`.
- Pull **balance statements** periodically and reconcile against your ledger (statement
  reads are SCA-protected in the EU/UK).
- Alert on transfers stuck in `processing` beyond expected ETA, and on `bounced_back` /
  `charged_back` events.

### Security in Production

- Store all secrets in a **secrets manager**; **encrypt refresh tokens at rest**;
  **rotate** the client secret on a schedule.
- Keep **SCA private keys** off application nodes where possible and tightly access-
  controlled — they authorize money movement.
- For partner/enterprise flows, enable **JOSE** message signing/encryption and **mTLS**
  (including for webhook delivery).
- Enforce **least privilege** on OAuth scopes and tokens; never log full request bodies
  containing PII or credentials.

### Recipient Data Quality

- Always drive recipient forms from the **Account Requirements** API; never hard-code
  fields, and re-fetch when `refreshRequirementsOnChange` fields change.
- Validate against the returned `validationRegexp` client-side to cut `400` round-trips.
- Ensure `accountHolderName` matches the bank record to avoid payout delays/bounces.

### Go-Live Checklist

| Area            | Check                                                          |
|-----------------|---------------------------------------------------------------|
| Environments    | Switched base URL to `api.transferwise.com`; prod credentials |
| Auth            | Tokens/secrets in secrets manager; rotation scheduled         |
| SCA             | Tested 2FA flow in Sandbox (enabled); keys uploaded to prod   |
| Idempotency     | Transfer + conversion + webhook dedup all implemented         |
| Webhooks        | Subscriptions created; signature verification live; `2xx` fast|
| Error handling  | Backoff for `429`/`5xx`; SCA `403` retry path; structured errors |
| Reconciliation  | Statement pulls + alerting on stuck/bounced transfers         |
| Funding         | Balance checks + automated top-ups                            |
| Monitoring      | Latency, error rate, webhook delivery, transfer-state SLAs    |

### Key Takeaways

- Apply **per-operation idempotency** (`customerTransactionId`, `X-idempotence-uuid`,
  webhook dedup) and reuse keys on retries.
- Handle errors deliberately: structured `errors[]`, SCA `403` retry, and
  **backoff + jitter** for `429`/`5xx`.
- Keep quotes **fresh** (re-quote before funding) and **check balances** before funding;
  automate top-ups.
- Drive status with **signed, verified webhooks** ordered by `occurred_at`, backed by a
  polling/reconciliation safety net.
- Lock down secrets and **SCA keys**, use **JOSE + mTLS** for partner flows, and clear the
  **go-live checklist** before sending real money.
