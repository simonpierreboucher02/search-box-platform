# Adyen
## 9. Security, Testing, and Compliance (PCI and 3DS2)

Payments carry strict security and regulatory obligations. This chapter covers **PCI DSS** scope reduction, **3D Secure 2** strong authentication, Adyen's risk tooling, and how to **test** all of it safely with test cards and credentials.

### PCI DSS and Scope Reduction

**PCI DSS** governs how cardholder data is handled. The less raw card data your systems touch, the smaller your compliance burden. Adyen minimizes scope by **encrypting card data on the client**:

- With **Drop-in/Components**, card fields live in Adyen-hosted **iframes (Secured Fields)**; the PAN is encrypted in the browser and never reaches your server or DOM.
- With **Hosted Checkout / Pay by Link**, Adyen hosts the whole page, giving the lowest scope (often **SAQ A**).

Adyen may require you to submit **PCI DSS documentation** (such as a Self-Assessment Questionnaire) before you can accept card payments in the **live** environment. Choosing Drop-in/Components or Hosted Checkout keeps you in the lighter SAQ A / SAQ A-EP categories instead of the far heavier SAQ D.

### 3D Secure 2 (3DS2)

**3D Secure 2 (3DS2)** is the strong customer authentication protocol for cards. It shifts fraud **liability** to the issuer when authentication succeeds and is required for **SCA** under regulations like PSD2 in Europe. 3DS2 uses richer device/transaction data to authenticate frictionlessly when risk is low, only challenging the shopper (OTP, biometric, banking app) when needed.

There are two integration styles:

| Style | How it works | When to use |
|-------|--------------|-------------|
| **Redirect 3DS2** | Shopper is redirected to the issuer's authentication page. | Simplest; handled automatically by Drop-in/Sessions. |
| **Native 3DS2** | Authentication happens inline within your UI via the SDK. | Smoother UX; more integration work. |

With **Drop-in + Sessions**, 3DS2 is handled for you. In the Advanced flow you handle the `action` (a `threeDS2` or redirect action) and complete it via `/payments/details`.

### Authentication Outcomes and Liability Shift

A successful 3DS2 authentication typically grants a **liability shift** to the issuer for fraud chargebacks. Frictionless flows skip the challenge; challenge flows require shopper interaction. Some scenarios (for example, merchant-initiated transactions or out-of-scope regions) may proceed without a challenge or without liability shift.

### Adyen Risk Management (RevenueProtect)

Adyen's built-in fraud engine, **RevenueProtect**, scores transactions and applies configurable **risk rules** (velocity checks, blocklists, referral/review rules, custom rules). You tune it in the Customer Area to balance fraud prevention against false declines, without a separate fraud vendor.

### Testing Card Payments

In the **test** environment no real money moves. Use Adyen's official **test card numbers**. Examples (use any future expiry, e.g. `03/2030`, and any CVC like `737` for Amex use 4 digits):

| Brand | Test number | CVC |
|-------|-------------|-----|
| Visa | `4111 1111 4555 1142` | `737` |
| Mastercard | `5577 0000 5577 0004` | `737` |
| American Express | `3700 0000 0000 002` | `7373` |

Always copy the current list from Adyen's **Test card numbers** documentation, as specific numbers map to specific behaviors.

### Testing 3D Secure 2

Adyen provides test cards enrolled in 3DS2 plus credentials to drive each authentication path:

- For **native (app-based) challenges**, use password **`1234`** to pass the challenge; use any other value to **fail** it.
- For **text challenges**, special values let you simulate scenarios, including **`NoLiabilityShift`** to test a successful authentication that does not carry liability shift.
- **Native** authentication produces the `IdentifyShopper` / fingerprinting result code first, then a challenge if required.

Use these to verify both **frictionless** and **challenge** flows, plus refusals.

### Testing Local Methods and Webhooks

- Redirect methods (iDEAL, Klarna) present test approve/refuse screens in the test environment.
- Trigger and inspect **test webhooks** from the Customer Area, and confirm your **HMAC verification** (chapter 7) accepts valid signatures and rejects tampered ones.
- Simulate refusals and specific result codes using designated test amounts/cards documented by Adyen.

### Security Best Practices

- Keep the **API key** and **HMAC key** server-side only; never in client code.
- Lock the **client key** to allowed origins.
- Always **verify webhook HMAC** with constant-time comparison.
- Serve all endpoints over **TLS**; require HTTPS for `returnUrl` and webhook URLs.
- Use **idempotency keys** to prevent duplicate charges on retries.
- Apply least-privilege roles to web service users and rotate credentials.
- Enable **3DS2** to obtain liability shift and meet SCA requirements.

### Key Takeaways

- Using **Drop-in/Components** (iframe-encrypted fields) or **Hosted Checkout** dramatically reduces **PCI DSS** scope (toward SAQ A / A-EP).
- Adyen may require **PCI documentation** before live card processing.
- **3DS2** provides strong authentication, satisfies **SCA**, and shifts fraud **liability** to the issuer on success.
- With **Drop-in + Sessions**, 3DS2 is handled automatically.
- Test with Adyen's **official test cards**; use challenge password **`1234`** (pass) and **`NoLiabilityShift`** for the no-shift scenario.
- Keep server secrets server-side, verify webhook HMAC, enforce TLS, and use idempotency keys.
