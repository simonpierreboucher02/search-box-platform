# Stripe
## 9. Security, PCI Compliance, SCA/3DS, and Testing

Handling payments means handling regulation and risk. This chapter covers your **PCI DSS** obligations, **Strong Customer Authentication (SCA)** and **3D Secure (3DS)**, fraud prevention with **Radar**, and the **testing** practices that keep all of this verifiable before you go live.

### PCI DSS Compliance

**PCI DSS** is the card-industry security standard for anyone who touches cardholder data. Stripe dramatically reduces your burden by ensuring raw card data goes **directly to Stripe**, never through your servers.

| Integration | Card data location | Typical PCI scope |
|-------------|--------------------|--------------------|
| **Stripe Checkout** (hosted/embedded) | Stripe's domain | **SAQ A** (simplest) |
| **Payment Element / Stripe.js** | Stripe-hosted iframe in your page | **SAQ A** |
| Custom form posting raw PAN to your server | Your server | **SAQ D** (heavy) — avoid |

Use **Elements** or **Checkout** and you qualify for **SAQ A**, the shortest self-assessment questionnaire. The non-negotiable rules:

- **Never log, store, or transmit** raw card numbers, CVV, or expiry.
- Only ever handle **tokens**: PaymentMethod IDs (`pm_`), PaymentIntent IDs (`pi_`), Customer IDs (`cus_`).
- Serve all pages with card UI over **HTTPS/TLS**.
- Treat PCI as an **ongoing process**, not a one-time checkbox.

### Strong Customer Authentication (SCA)

**SCA** is a regulatory requirement (PSD2 in the EEA, plus similar rules in the UK, India, and elsewhere) that many card payments be authenticated with at least two factors. In practice this means **3D Secure**.

The correct way to satisfy SCA is to use **PaymentIntents** and **SetupIntents** with **Stripe.js / the Payment Element**. They detect when authentication is required and trigger the bank's 3DS challenge automatically — this is the main reason the legacy direct Charges API is discouraged.

### 3D Secure (3DS)

**3DS** (and the modern **3DS2**) adds an authentication step where the issuing bank verifies the cardholder (app approval, biometrics, OTP). When required, the PaymentIntent enters **`requires_action`** and Stripe.js presents the challenge; on success the payment continues to `succeeded`.

```js
// Stripe.js handles requires_action automatically during confirmPayment
const { error } = await stripe.confirmPayment({
  elements,
  confirmParams: { return_url: 'https://example.com/complete' },
});
// If 3DS is needed, the customer is shown the bank challenge, then redirected.
```

### SCA Exemptions

Not every payment needs a challenge. Stripe **automatically requests applicable exemptions** to reduce friction, including:

- **Low-value** transactions (broadly under ~30 EUR).
- **Recurring fixed-amount** charges after the first authenticated payment.
- **Merchant-initiated transactions (MIT)** for saved cards charged off-session.
- **Trusted beneficiary** (customer added you to their allowlist).

Issuers make the final decision, but letting Stripe manage exemptions maximizes conversion while staying compliant.

### Fraud Prevention with Radar

**Stripe Radar** is built-in, machine-learning fraud detection. It scores every payment and can block or review suspicious ones.

- Each charge gets a **risk score** and **risk level** (`normal`, `elevated`, `highest`).
- Write custom **Radar rules** (e.g. block if risk is highest, request 3DS if elevated, block mismatched CVC/ZIP).
- Review borderline payments in the Dashboard review queue.
- Radar for Fraud Teams adds richer rules, allow/block lists, and analytics.

Request 3DS specifically for risky payments via the PaymentIntent:

```js
const pi = await stripe.paymentIntents.create({
  amount: 5000, currency: 'usd',
  automatic_payment_methods: { enabled: true },
  payment_method_options: {
    card: { request_three_d_secure: 'any' }, // force 3DS when supported
  },
});
```

### Testing in Test Mode

Test mode mirrors live but moves no real money. Use Stripe's **test cards** to exercise every path.

| Card number | Behavior |
|-------------|----------|
| `4242 4242 4242 4242` | Visa — succeeds, no authentication |
| `4000 0025 0000 3155` | Requires 3D Secure; **succeeds** after the challenge |
| `4000 0027 6000 3184` | Requires 3D Secure; authentication **fails** |
| `4000 0000 0000 9995` | Declined — `insufficient_funds` |
| `4000 0000 0000 0002` | Generic card **declined** |
| `4000 0000 0000 0341` | Attaches OK but **fails** on charge |

Use any future expiry, any 3-digit CVC, and any postal code with test cards.

```bash
# Trigger a 3DS-required test payment intent
curl https://api.stripe.com/v1/payment_intents \
  -u "sk_test_...:" \
  -d amount=2000 -d currency=usd \
  -d "payment_method_data[type]"=card \
  -d "payment_method_data[card][token]"=tok_threeDSecure2Required
```

### What to Test Before Launch

- **Successful** card payment, including with 3DS challenge.
- **Failed** 3DS authentication and declined cards (each decline code).
- **Subscription renewals**, trials, upgrades/downgrades, and dunning.
- **Refunds** (full and partial) and **disputes** (use test dispute triggers).
- **Webhook** delivery and idempotency (replay the same event).
- **Off-session** charges that raise `requires_action`.

Use the **Stripe CLI** to drive events: `stripe trigger payment_intent.payment_failed`, `stripe trigger charge.dispute.created`.

### Operational Security

- Verify **webhook signatures** (Chapter 7) on the raw body — fake events are a real attack vector.
- Store secret/restricted keys in a **vault**, scope with **RAKs**, and **rotate** on suspicion.
- Use **idempotency keys** so retries never double-charge.
- Enforce **HTTPS** everywhere and keep Stripe.js loaded from `https://js.stripe.com/v3/` (never self-hosted) so security updates apply automatically.

### Key Takeaways

- Use **Elements/Checkout** to keep card data on Stripe and qualify for the simplest PCI tier, **SAQ A**; only ever handle **tokens**.
- Satisfy **SCA** with **PaymentIntents/SetupIntents + Stripe.js**, which trigger **3D Secure** automatically and request **exemptions** to cut friction.
- Use **Radar** risk scoring and rules to block/review fraud and optionally force 3DS on risky payments.
- Exercise every path with **test cards** (success, 3DS success/fail, declines) and the **Stripe CLI** before going live.
- Harden operations: **verify webhook signatures**, vault and rotate keys, use **idempotency keys**, and enforce **HTTPS**.
