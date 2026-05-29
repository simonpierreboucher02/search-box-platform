# Coinbase Commerce
## 9. Security & Testing

Payment integrations are high-value attack targets. A forged webhook, a leaked API key, or a trusted client-side amount can cost real money. This chapter covers how to **secure** your Commerce integration and how to **test** it thoroughly before and after launch.

### The threat model

| Threat | Impact | Primary defense |
|--------|--------|-----------------|
| Leaked API key | Attacker creates charges / reads data | Secret manager, rotation, least exposure |
| Forged webhook | Fake "paid" → free goods | HMAC signature verification |
| Replayed webhook | Double fulfillment | Idempotency on `event.id` |
| Client-trusted amount | Pay $1, claim $100 product | Server sets price; verify settlement |
| Man-in-the-middle | Intercepted data | HTTPS everywhere |
| Logged secrets | Secrets exposed in logs | Redact keys/signatures from logs |

### Protecting the API key

- Store it in a **secret manager** (or environment variables injected at runtime), never in source, never in client code.
- The browser must **never** see the key. Charges are created on your server; the client only receives the public `hosted_url`.
- **Rotate** keys periodically and immediately if exposure is suspected. Revoke old keys in **Settings → Security**.
- Apply **least privilege** — restrict who and what services can read the secret.

```javascript
// GOOD: server-only usage
const charge = await commerceRequest('/charges', { method: 'POST', body });

// BAD: never do this in front-end code
// fetch('https://api.commerce.coinbase.com/charges', {
//   headers: { 'X-CC-Api-Key': 'sk_live_...' } // leaks the secret to every visitor
// });
```

### Always verify webhook signatures

The most important security control is **HMAC-SHA256 verification** of every webhook against the **raw body** using your **webhook shared secret** (chapter 7). Without it, anyone who learns your endpoint URL can POST a fake `charge:confirmed`.

```javascript
if (!verifyCommerceSignature(req.rawBody, req.get('X-CC-Webhook-Signature'), WEBHOOK_SECRET)) {
  return res.status(400).send('Invalid signature');
}
```

Use **constant-time comparison** (`crypto.timingSafeEqual`) to avoid timing side channels.

### Never trust the client for amounts

The customer's browser must not dictate price. Compute the amount **server-side** from your own catalog/cart, and after payment **re-verify** the settled amount against what you expected.

```javascript
// Server derives the price; client cannot tamper with it
const amount = await cartTotal(orderId); // authoritative server-side value
const charge = await createCharge({ name, description, amount, metadata: { order_id: orderId } });
```

On the confirming webhook, re-check `pricing.settlement` before fulfilling (see chapters 7 and 8).

### Idempotency and double-fulfillment

Webhooks may be delivered multiple times. Persist processed `event.id` values and guard order state transitions so the same payment never fulfills twice.

```javascript
async function processEvent(event) {
  if (await db.events.exists(event.id)) return; // already handled
  await db.events.insert({ id: event.id, type: event.type });
  await routeEvent(event);
}
```

### Transport and endpoint hardening

- Serve everything over **HTTPS**; reject plain HTTP.
- Your webhook endpoint should accept only `POST`, validate `Content-Type`, and reject unsigned requests with `400`.
- Consider rate-limiting and basic abuse protection on the public endpoint.
- Do not leak internal errors in webhook responses; return a simple `200`/`400`.

### Logging hygiene

- **Redact** the API key, webhook secret, and `X-CC-Webhook-Signature` from logs.
- Log `charge.id`, `code`, `event.id`, status, and `transaction_id` — these are safe and useful for support.

```javascript
function safeLog(event) {
  logger.info('commerce_webhook', {
    eventId: event.id,
    type: event.type,
    chargeId: event.data?.id,
    code: event.data?.code,
    status: event.data?.timeline?.at(-1)?.status,
  });
}
```

### Testing strategy

Build a layered test suite:

#### 1. Unit tests — signature verification

```javascript
import crypto from 'node:crypto';
import { isValidWebhook } from './webhook.js';

test('accepts a correctly signed body', () => {
  const secret = 'test_secret';
  const body = JSON.stringify({ event: { type: 'charge:confirmed' } });
  const sig = crypto.createHmac('sha256', secret).update(body).digest('hex');
  expect(isValidWebhook(body, sig, secret)).toBe(true);
});

test('rejects a tampered body', () => {
  const secret = 'test_secret';
  const body = JSON.stringify({ event: { type: 'charge:confirmed' } });
  const sig = crypto.createHmac('sha256', secret).update(body).digest('hex');
  expect(isValidWebhook(body + 'x', sig, secret)).toBe(false);
});
```

#### 2. Unit tests — reconciliation

Feed `classifyPayment` (chapter 8) sample charges for exact, under, over, and multiple payments and assert the classification.

#### 3. Integration tests — charge creation

Mock the Commerce REST API (or use a sandboxed key) and assert your code sends the correct body and headers and parses `hosted_url`.

#### 4. End-to-end tests — real low-value charges

- Create a small **`fixed_price`** charge (e.g. $0.50 in USDC on Base) and pay it with a test wallet.
- Confirm the `charge:confirmed` webhook arrives, verifies, and fulfills exactly once.
- Resend the same event from the dashboard and confirm it is **ignored** (idempotency works).

#### 5. Negative tests

- POST an **unsigned** body to your webhook → expect `400`.
- POST a body with a **valid signature but unknown event type** → expect graceful ignore + `200`.
- Simulate a **duplicate** `event.id` → expect no second fulfillment.

### Local webhook testing

Use an HTTPS tunnel to expose `localhost`:

```bash
ngrok http 3000
# register the https URL in Settings → Notifications, then trigger events
```

The dashboard's webhook log lets you **inspect deliveries** and **resend** events while debugging.

### Pre-launch security checklist

- [ ] API key in a secret manager; not in source or client code
- [ ] Webhook signatures verified with HMAC-SHA256 + constant-time compare
- [ ] Raw body captured before JSON parsing
- [ ] Amounts computed server-side and re-verified on confirmation
- [ ] Idempotency via `event.id`
- [ ] HTTPS enforced; endpoint accepts only signed POSTs
- [ ] Secrets/signatures redacted from logs
- [ ] Unit + integration + E2E + negative tests passing

### Key Takeaways

- The top controls are: **protect the API key**, **verify every webhook signature** (HMAC-SHA256, raw body, constant-time), and **never trust client-supplied amounts**.
- Make webhook handling **idempotent** with `event.id` to prevent double fulfillment.
- Enforce **HTTPS**, reject unsigned requests, and **redact secrets** from logs.
- Test in layers: **unit** (signature, reconciliation), **integration** (charge creation), **E2E** (real low-value charge), and **negative** (unsigned/duplicate/unknown events).
- Use an **HTTPS tunnel** and the dashboard's **resend** feature for local webhook testing; run a **pre-launch checklist**.
