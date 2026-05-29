# Braintree
## 10. Production Best Practices

Going live means more than swapping credentials. This final chapter is a production checklist: migrating from sandbox to production, idempotency and reliability, error handling, observability, performance, and operational hygiene to run a healthy Braintree integration at scale.

### From Sandbox to Production

Production is a **separate account** with its own merchant ID and API keys. Apply for and activate a production account, then mirror your tested configuration.

```javascript
const gateway = new braintree.BraintreeGateway({
  environment: braintree.Environment.Production, // changed from Sandbox
  merchantId: process.env.BT_MERCHANT_ID,        // production values
  publicKey: process.env.BT_PUBLIC_KEY,
  privateKey: process.env.BT_PRIVATE_KEY,
});
```

#### Go-Live Checklist

| Item | Why |
|------|-----|
| Production account approved & active | Required to process real funds. |
| **Production credentials** in env / secrets manager | Never hard-code or commit. |
| Settings mirror tested sandbox config | Avoid surprises in live behavior. |
| **Recurring plans recreated** in production | Plans do **not** copy from sandbox. |
| **Webhook URL** registered for production | Sandbox webhooks don't carry over. |
| 3DS / SCA settings configured | Compliance & liability shift. |
| Statement **descriptor** set | Reduces "what is this charge?" disputes. |
| Dedicated **API user** created | So suspending a person doesn't break payments. |

> Real payment methods are required in production — **sandbox test cards and test nonces will not work**, and every settled test transaction moves real money and incurs fees.

### Idempotency and Avoiding Double Charges

Network retries can resubmit a charge. Protect against duplicates:

- Generate a unique **order ID** per checkout and pass it as `orderId`.
- Before charging, check whether a transaction already exists for that order (search by `orderId`).
- Disable the pay button on the client after the first submit.

```javascript
async function chargeOnce(orderId, amount, nonce) {
  // Guard: has this order already been charged?
  const existing = await findTransactionByOrderId(orderId);
  if (existing) return existing;

  return gateway.transaction.sale({
    amount,
    paymentMethodNonce: nonce,
    orderId,
    options: { submitForSettlement: true },
  });
}
```

### Robust Error Handling

Handle the three result shapes (chapter 05) plus transport failures.

```javascript
async function safeSale(params) {
  let result;
  try {
    result = await gateway.transaction.sale(params);
  } catch (networkErr) {
    // SDK/transport error — DO NOT blindly retry a charge; verify state first
    await alertOncall(networkErr);
    throw new Error("Payment temporarily unavailable");
  }

  if (result.success) return result.transaction;

  if (result.transaction) {
    // Declined: surface a friendly, non-revealing message
    throw new PaymentDeclined(mapDeclineMessage(result.transaction));
  }

  // Validation errors
  const details = result.errors.deepErrors().map((e) => e.code);
  throw new ValidationError(details);
}
```

> On a transport error mid-charge, **do not auto-retry blindly** — you may double-charge. Verify the transaction's existence (search by `orderId`) before retrying.

### Surfacing Decline Reasons Safely

Map processor responses to user-friendly messages, but **don't leak fraud logic**.

| Internal status | Customer-facing message |
|-----------------|-------------------------|
| `processor_declined` | "Your card was declined. Please try another payment method." |
| `gateway_rejected` (cvv/avs) | "Please check your card details and try again." |
| `gateway_rejected` (fraud) | Generic decline (never reveal fraud detection). |
| Validation error | Field-specific guidance. |

### Webhooks in Production

- Register a **production HTTPS** webhook endpoint and re-test connectivity.
- Make handlers **idempotent** (Braintree may resend) and **respond 200 fast**.
- Monitor for missed events and reconcile via API search as a backstop.
- Subscribe to dispute, subscription, and disbursement kinds you depend on.

### Reconciliation and Reporting

- Use **webhooks** for real-time state, but reconcile periodically with **transaction search** and **settlement / disbursement** data.
- Match Braintree disbursements against your bank deposits.
- Track key metrics: authorization rate, decline reasons, dispute rate, settlement timing.

### Performance and Reliability

| Practice | Benefit |
|----------|---------|
| Reuse a **single gateway instance** | Avoid re-initializing per request. |
| Generate **client tokens per session**, not per keystroke | Reduce load. |
| Set sensible **timeouts** and handle them | Resilience to slow networks. |
| Process webhooks **asynchronously** (queue) | Fast 200s, no timeouts. |
| Cache **plan / configuration** lookups | Fewer redundant calls. |

### Observability

- Log transaction **IDs**, **statuses**, and **order IDs** (never full card data or nonces in plaintext).
- Emit metrics for success/decline/error rates and alert on anomalies.
- Trace the full path: client token → nonce → sale → settlement → disbursement.
- Keep an **audit trail** linking your orders to Braintree transaction IDs.

### Security Hygiene (Recap)

- **Private key** in a secrets manager; rotate on suspicion of exposure.
- **HTTPS everywhere**, including the webhook endpoint.
- Keep card data inside **Hosted Fields / Drop-in** iframes (SAQ A).
- Enforce **3DS / SCA** where required and verify **liability shift**.
- Least-privilege access to the Control Panel; dedicated **API user** for code.

### Common Production Pitfalls

- Forgetting to **recreate recurring plans** in production.
- Leaving the **environment** set to `Sandbox` after deploy.
- **Trusting client-supplied amounts** instead of computing server-side.
- No **idempotency**, leading to duplicate charges on retry.
- **Synchronous, slow webhook handlers** causing timeouts and retries.
- Revealing **fraud/decline internals** to customers.

### Production Readiness Checklist

| Area | Ready when... |
|------|---------------|
| Credentials | Production keys in secrets manager; environment = `Production`. |
| Plans | Recurring plans recreated and verified. |
| Webhooks | HTTPS endpoint registered, verified, idempotent, async. |
| 3DS/SCA | Enabled and liability shift enforced where required. |
| Idempotency | `orderId` + pre-charge guard in place. |
| Errors | Three result shapes + transport failures handled. |
| Observability | Logging, metrics, alerts, reconciliation in place. |
| Security | HTTPS, SAQ A, least privilege, key rotation plan. |

### Key Takeaways

- Production is a **separate account**; switch the **environment**, use **production credentials**, and **recreate recurring plans and webhook endpoints** (they do not transfer from sandbox).
- Enforce **idempotency** with a unique `orderId` and a pre-charge guard to prevent **double charges**; never blindly retry a charge after a transport error.
- Handle **all result shapes** and surface **safe, non-revealing** decline messages.
- Run webhooks **asynchronously**, **idempotently**, over **HTTPS**, and **reconcile** with API search and disbursement data.
- Invest in **observability** (transaction IDs, statuses, metrics, audit trail) without logging sensitive data.
- Maintain security hygiene: secret management, **HTTPS everywhere**, **SAQ A** via Hosted Fields/Drop-in, **3DS/SCA**, and least-privilege access.
