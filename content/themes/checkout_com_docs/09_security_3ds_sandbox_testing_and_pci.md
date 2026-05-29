# Checkout.com
## 9. Security, 3DS, Sandbox Testing & PCI

Payments are a high-trust domain. This file covers the security pillars of a Checkout.com
integration: **3D Secure (3DS)** authentication, **PCI DSS** scope, **sandbox testing**
with test cards, and general hardening.

### PCI DSS Scope

**PCI DSS** is the security standard for handling cardholder data. Your obligations
depend on whether raw card data touches your systems.

| Integration | What touches your server | SAQ level |
|-------------|--------------------------|-----------|
| **Flow** | Only a token (`tok_...`) | **SAQ A** |
| **Frames** (legacy) | Only a token | **SAQ A** |
| **Payment Sessions + CKO tokenization** | Only a token | **SAQ A** |
| **Direct API with raw card data** | Full PAN/CVV | **SAQ D** |

> **Stay SAQ A.** Use **Flow** (or Frames until its 30 June 2026 deprecation) so raw
> card numbers never reach your servers. Only choose SAQ D if you are already a fully
> compliant Level 1 environment.

### What Is 3D Secure?

**3D Secure (3DS)** is an authentication protocol that adds a verification step (biometric,
OTP, app approval) to confirm the cardholder is genuine. It shifts **liability for fraud
chargebacks** from you to the issuer on successful authentication and is **required by
SCA** (Strong Customer Authentication) under PSD2 in Europe. Checkout.com supports all
3DS protocol versions **up to and including 2.2.0**.

### Outcomes of 3DS

| Outcome | Meaning | Liability |
|---------|---------|-----------|
| **Frictionless** | Issuer approves silently | Shifts to issuer |
| **Challenge** | Cardholder must verify | Shifts to issuer if passed |
| **Attempted** | Issuer not enrolled, attempt recorded | Often shifts |
| **Failed / Declined** | Authentication failed | Stays with you / blocked |

### Requesting 3DS

Enable 3DS on the payment request. With Flow this is handled automatically; with the
Payments API you set the `3ds` object:

```bash
curl https://api.sandbox.checkout.com/payments \
  -H "Authorization: Bearer sk_sbox_xxxxxxxxxxxxxxxxxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "source": { "type": "token", "token": "tok_xxxxxxxxxxxx" },
    "amount": 6540,
    "currency": "EUR",
    "3ds": {
      "enabled": true,
      "challenge_indicator": "no_preference",
      "attempt_n3d": false
    },
    "success_url": "https://example.com/success",
    "failure_url": "https://example.com/failure"
  }'
```

| `3ds` field | Purpose |
|-------------|---------|
| `enabled` | Turn on 3DS authentication |
| `challenge_indicator` | `no_preference`, `no_challenge_requested`, `challenge_requested` |
| `attempt_n3d` | Fall back to non-3DS if 3DS unavailable |
| `exemption` | Request an SCA exemption (e.g. `low_value`, `trusted_listing`) |

A 3DS payment typically returns `202 Pending` with a `_links.redirect`; send the
customer there, then confirm the result on return (file 03).

### SCA Exemptions

Under PSD2/SCA you can request **exemptions** to reduce friction where allowed:

- **Low value** — transactions under a threshold (e.g. EUR 30).
- **Transaction risk analysis (TRA)** — low-risk based on your fraud rates.
- **Trusted beneficiary** — cardholder whitelisted you.
- **Recurring / MIT** — subsequent merchant-initiated charges.

Exemptions trade liability protection for conversion; use them deliberately.

### Sandbox Testing

The **sandbox** mirrors production behavior with no real money. Use sandbox keys
(`sk_sbox_...`, `pk_sbox_...`) and the sandbox base URL.

**General test card rules:**

- Any valid **future expiry** date in `MM/YY` or `MM/YYYY`.
- Any **3-digit CVV** for Visa/Mastercard, **4-digit** for American Express.
- For a challenged 3DS test on the simulator page, enter the password **`Checkout1!`**.

**Representative test cards:**

| Card number | Scheme | Use |
|-------------|--------|-----|
| `4242 4242 4242 4242` | Visa | Successful payment |
| `4543 4740 0224 9996` | Visa | 3DS-enrolled (challenge) |
| `5436 0310 3060 6378` | Mastercard | Successful payment |
| `3782 822463 10005` | Amex | Successful payment |
| `4024 0071 1383 4677` | Visa | Decline scenario |

> Test card numbers can change; always confirm against the official **Test cards** page
> before relying on a specific number.

**Simulating declines:** Some sandbox flows let you drive specific results by sending a
particular `amount` or using a designated decline card, so you can exercise your
`response_code` handling and webhook paths.

### Security Hardening Checklist

- **Secrets:** Keep `sk_...` and signature keys in a secrets manager; never commit or
  log them. Rotate periodically.
- **Least privilege:** Use OAuth clients scoped to exactly what each service needs.
- **TLS everywhere:** Serve webhook endpoints over HTTPS; reject plaintext.
- **Verify webhooks:** Always check the `Cko-Signature` HMAC (file 07).
- **Idempotency:** Use `Cko-Idempotency-Key` on payments and payouts.
- **Server-side amounts:** Compute and validate `amount`/`currency` on the server, never
  trust the client.
- **3DS by default** in SCA regions; request exemptions consciously.
- **Rate limiting & retries:** Handle `429` with exponential backoff.

### Key Takeaways

- Keep card data off your servers to remain at **PCI SAQ A** — use **Flow**; reserve
  **SAQ D** for fully compliant environments only.
- **3DS** (up to 2.2.0) authenticates the cardholder, **shifts fraud liability**, and
  satisfies **SCA**; enable it via the `3ds` object or automatically through Flow.
- Use **SCA exemptions** deliberately to balance friction and liability.
- Test in the **sandbox** with documented **test cards**; use password **`Checkout1!`**
  on the 3DS challenge simulator.
- Harden with **secrets management**, **scoped keys**, **webhook verification**,
  **idempotency**, and **server-side validation**.
