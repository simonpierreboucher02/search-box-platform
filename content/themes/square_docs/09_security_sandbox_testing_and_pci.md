# Square
## 9. Security, Sandbox Testing, and PCI

Handling payments means handling trust. This chapter covers how to protect credentials, how Square's tokenization shrinks your **PCI** obligations, and how to test thoroughly in the **Sandbox** before touching real money.

### PCI DSS and Tokenization

**PCI DSS** (Payment Card Industry Data Security Standard) governs anyone who stores, processes, or transmits cardholder data. Square is **PCI DSS compliant** as a processor, but your scope depends on *how card data flows through your system*.

The single most important design rule: **never let raw card numbers touch your server.** The Web Payments SDK (Chapter 4) collects card data inside Square-hosted iframes and returns only a **payment token**. Because your code only ever sees a token — never the PAN, CVV, or full expiry — you qualify for the lightest **SAQ A** self-assessment instead of the far heavier questionnaires.

| Approach | PCI burden |
|----------|-----------|
| Card fields in Square iframe (Web Payments SDK) | Minimal (SAQ A) |
| Card data posted through your own server | Heavy (SAQ D) — avoid |

PCI compliance is **ongoing**, not a one-time checkbox: monitor dependencies, rotate secrets, and review access regularly.

### Protecting Credentials

| Secret | Rule |
|--------|------|
| Access token / OAuth token | Server-side only, in a secrets manager — never in client code or git |
| OAuth client secret | Server-side only |
| Webhook signature key | Server-side only; rotate if exposed |
| Application ID | Public — safe in the browser (used by the Web Payments SDK) |

Practical rules:

- Keep secrets in environment variables or a managed vault, never hardcoded.
- Use **least-privilege OAuth scopes** (Chapter 2) and reduced-scope tokens for narrow workers.
- **Revoke** tokens on uninstall; rotate any secret you suspect is leaked.
- Enforce **HTTPS** everywhere — Square requires TLS for API and webhook traffic.

### Verify Everything Server-Side

Client-supplied values are advisory. Always:

- Treat the **payment token** as opaque; compute the **amount** on your server from your own order data, never from a number the browser sent.
- **Verify webhook signatures** (Chapter 8) before acting on any event.
- Use **idempotency keys** (Chapter 3) so retries and replays cannot double-charge.

### The Sandbox

The **Sandbox** is a fully isolated replica of Square's APIs. It uses the base URL `https://connect.squareupsandbox.com`, separate **Sandbox access tokens**, and moves **no real money**. Build and exercise every flow here first.

```js
import { SquareClient, SquareEnvironment } from "square";

const client = new SquareClient({
  token: process.env.SQUARE_SANDBOX_ACCESS_TOKEN,
  environment: SquareEnvironment.Sandbox,
});
```

The Developer Console lets you create multiple **Sandbox test accounts**, each with its own seller dashboard, so you can simulate different merchants and OAuth grants.

### Sandbox Test Card Nonces

In the Sandbox, the Web Payments SDK returns **predefined test tokens** that map to specific outcomes — letting you exercise success and failure paths without real cards. For example, a `cnon:card-nonce-ok` token simulates a successful charge, while other special nonces simulate declines, CVV failures, or insufficient funds.

```bash
curl https://connect.squareupsandbox.com/v2/payments \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Bearer SANDBOX_ACCESS_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "idempotency_key": "test-001",
    "source_id": "cnon:card-nonce-ok",
    "amount_money": { "amount": 100, "currency": "USD" },
    "location_id": "SANDBOX_LOCATION_ID"
  }'
```

### Simulating Decline Scenarios

The Sandbox provides manual test card numbers (entered in the SDK form) that force specific declines, so you can confirm your error handling:

| Scenario | What to assert |
|----------|---------------|
| Successful charge | Payment `COMPLETED`, order marked paid |
| Card declined | Friendly retry message, no order fulfillment |
| CVV / postal mismatch | Surface field-level error from `result.errors` |
| Insufficient funds | Decline handled, idempotency key reusable on retry |

Always test the **unhappy paths**, not just success.

### Testing Webhooks in Sandbox

Create a Sandbox webhook subscription with its **own signature key**, then trigger events by performing actions (a Sandbox payment fires `payment.updated`). The Developer Console can also send a **test event** to confirm connectivity. Verify the signature in Sandbox exactly as you will in production.

### A Pre-Production Security Checklist

- [ ] All secrets live in a vault / env vars, never in source control.
- [ ] Browser code uses only the **Application ID**; no tokens client-side.
- [ ] Amounts are computed and validated **server-side**.
- [ ] Every write uses a persisted **idempotency key**.
- [ ] Webhook signatures verified with **constant-time** comparison.
- [ ] OAuth tokens use **least-privilege scopes** and are refreshed proactively.
- [ ] HTTPS/TLS enforced on all endpoints, including the webhook URL.
- [ ] Production and Sandbox credentials are clearly separated by environment.
- [ ] Decline, network-failure, and duplicate-request paths all tested.

### Key Takeaways

- Keep raw card data out of your server via the **Web Payments SDK** to qualify for the lightest **PCI SAQ A** scope.
- The **Application ID** is public; **all tokens, the OAuth secret, and the signature key are server-only** — store them in a vault.
- **Compute amounts server-side**, **verify webhook signatures**, and **use idempotency keys** — never trust the client.
- The **Sandbox** is isolated, moves no money, and provides **test nonces** and decline cards to exercise success *and* failure paths.
- PCI compliance is **continuous**: rotate secrets, enforce TLS, apply least privilege, and test unhappy paths before launch.
