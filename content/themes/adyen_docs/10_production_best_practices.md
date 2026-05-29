# Adyen
## 10. Production Best Practices

Going live is more than flipping credentials. This final chapter consolidates operational guidance for running Adyen in production: reliable webhooks, idempotency, authorization optimization, reconciliation, observability, and a go-live checklist.

### Treat Webhooks as the System of Record

Reiterating chapter 7 because it is the most common production failure: **never fulfill orders from front-end results or synchronous API responses alone.** Build your order state machine around verified webhooks.

- Persist every notification after **HMAC verification**.
- **Acknowledge fast** with `[accepted]`, then process from a queue.
- **De-duplicate** by `pspReference` + `eventCode`; expect retries and out-of-order delivery.
- Monitor webhook delivery health and alert on gaps.

### Idempotency Everywhere

Network retries, queue redelivery, and user double-clicks all risk duplicate charges. Send an **Idempotency-Key** header on payment and modification POSTs:

```
Idempotency-Key: order-12345-payment-attempt-1
```

Adyen returns the original result for repeated keys instead of creating a new transaction. Generate stable keys tied to a business action, not random per-retry.

### Pin and Manage API Versions

- Pin an explicit version in the URL (for example, `/v72/...`); do not rely on "latest" implicitly.
- Track Adyen **release notes** and plan upgrades deliberately (Web v6 needs Checkout API v69+).
- Test version upgrades in the test environment before promoting.

### Optimize Authorization Rates

Higher acceptance directly grows revenue:

- **Network tokenization** – tokens survive card reissuance and lift auth rates.
- **Account Updater** – keeps stored card details current for recurring charges.
- **Auto Rescue / intelligent retries** – Adyen retries soft declines on optimal timing for subscriptions.
- Send rich data (billing address, 3DS2 device data, line items) to improve issuer decisions.
- Use **local acquiring** where available to reduce cross-border declines.

### Handle Declines Gracefully

Map `refusalReason` / `refusalReasonCode` to helpful shopper messaging, but avoid leaking sensitive detail. Offer an alternate payment method on refusal. Distinguish **soft declines** (retry-worthy) from **hard declines** (do not retry the same card).

### Reconciliation and Reporting

- Use Adyen **settlement and payment accounting reports** to reconcile captures, refunds, fees, and payouts against your ledger.
- Match on `merchantReference` (your order) and `pspReference` (Adyen).
- Subscribe to `REPORT_AVAILABLE` webhooks and automate report ingestion.
- For platforms, reconcile per balance account with the **Balance Report** (chapter 8).

### Observability and Operations

- Log every Adyen request/response with the **PSP reference** and your reference, **redacting** card data and secrets.
- Set up dashboards for authorization rate, refusal reasons, webhook latency, and modification success.
- Alert on spikes in `Error`/`Refused`, webhook 4xx/5xx from your endpoint, and HMAC failures.
- Use Adyen's status page and your own synthetic checks for uptime.

### Security in Production

- Server-side **API key** and **HMAC key** in a secrets manager; rotate periodically.
- **Client key** locked to production origins only.
- Least-privilege web service users.
- Enforce **TLS** and **3DS2/SCA** for cards.
- Submit and maintain **PCI DSS** documentation.

### Performance and Resilience

- Set sane HTTP timeouts and retry with backoff (plus idempotency keys).
- Make webhook processing **asynchronous** so a slow downstream never blocks the `[accepted]` response.
- Handle async/voucher methods (Pix, Boleto) with appropriate **pending** order states and expiry handling.
- Design for **at-least-once** webhook delivery throughout.

### Go-Live Checklist

| Area | Item |
|------|------|
| Credentials | Live API key, live client key, live HMAC key configured. |
| Endpoint | Live URL prefix inserted; base URLs switched to live. |
| Origins | Production domains allow-listed on the client key. |
| Webhooks | Live webhook URL added, HMAC enabled, `[accepted]` returned, retries handled. |
| Security | TLS enforced, 3DS2 enabled, PCI docs submitted. |
| Methods | Required payment methods enabled and approved. |
| Idempotency | Idempotency keys on payment/modification calls. |
| Reconciliation | Report ingestion and ledger matching in place. |
| Monitoring | Dashboards and alerts live. |
| Test | A real low-value live transaction processed and a webhook validated. |

### Common Pitfalls to Avoid

- Fulfilling on front-end `resultCode` instead of the webhook.
- Skipping or mis-ordering fields in **HMAC** verification.
- Forgetting the **live URL prefix**, causing 401/404 in production.
- Not handling **duplicate** webhooks, causing double fulfillment.
- Treating amounts as major units (they are **minor units**).
- Hard-coding API versions to "latest" and being surprised by behavior changes.

### Key Takeaways

- Build fulfillment around **verified webhooks**; acknowledge fast and process asynchronously.
- Use **idempotency keys** on every retry-prone call to prevent duplicate charges.
- **Pin API versions** and upgrade deliberately following release notes.
- Lift revenue with **network tokenization, Account Updater, and intelligent retries**; handle declines gracefully.
- **Reconcile** with Adyen reports using `merchantReference` and `pspReference`.
- Work through the **go-live checklist** and avoid the listed pitfalls before and after launch.
