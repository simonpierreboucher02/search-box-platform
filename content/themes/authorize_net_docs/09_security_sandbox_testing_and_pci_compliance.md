# Authorize.net
## 9. Security, Sandbox Testing and PCI Compliance

A payment integration is only as good as its security and its testing. This chapter covers the **sandbox** environment, **test cards** and response triggers, **PCI DSS** obligations, and the security practices that keep your integration (and your customers) safe.

### The Sandbox Environment

The sandbox is a fully separate world with its own credentials and endpoints. Transactions there are **never** sent to banks and **never** move money.

| | Endpoint |
|--|----------|
| **Sandbox transactional** | `https://apitest.authorize.net/xml/v1/request.api` |
| **Sandbox webhooks** | `https://apitest.authorize.net/rest/v1/webhooks` |
| **Sandbox Accept.js** | `https://jstest.authorize.net/v1/Accept.js` |
| **Sandbox hosted page** | `https://test.authorize.net/payment/payment` |
| **Sandbox Merchant Interface** | `https://sandbox.authorize.net` |

Sandbox credentials only work on sandbox endpoints. Mixing them with production URLs returns `E00007`.

### Test Credit Card Numbers

Use these **only** in the sandbox, with any **future** expiration date (e.g. `2037-12`):

| Card type | Number |
|-----------|--------|
| **Visa** | 4111111111111111 |
| **Visa (2nd)** | 4007000000027 |
| **Visa (3rd)** | 4012888818888 |
| **Mastercard** | 5424000000000015 |
| **Mastercard (2-series)** | 2223000010309703 |
| **American Express** | 370000000000002 |
| **Discover** | 6011000000000012 |
| **JCB** | 3088000000000017 |
| **Diners Club / Carte Blanche** | 38000000000006 |

For **eCheck.Net**, use a valid routing number (from the Federal Reserve list) and any account number; sandbox amounts **under $100** are accepted, amounts **over $100** are declined.

### Triggering Specific Responses in Sandbox

You can force AVS, CVV, decline, and partial-auth outcomes with specific field values:

| To simulate | Set |
|-------------|-----|
| **Decline** | Billing ZIP `46282` |
| **AVS variations** | ZIP codes in the `46203`–`46217` range |
| **Partial / prepaid auth** | ZIP codes `46225`–`46228` |
| **CVV responses** | `cardCode` values `900`–`903` |
| **General error** | Specific test amounts documented in the Testing Guide |

These let you exercise approve, decline, error, AVS-mismatch, and held-for-review code paths before going live.

### Test the Full Flow, Not Just the Happy Path

Before production, verify each of these in the sandbox:

- Approved sale, declined sale, error, and **held-for-review** (`responseCode` 1/2/3/4).
- AVS mismatch and CVV mismatch handling.
- Void (pre-settlement) and refund (post-settlement).
- Accept.js nonce generation and `opaqueData` charge.
- CIM create/charge/update/delete.
- ARB create/update/cancel and status query.
- Webhook delivery and **signature verification**.
- Duplicate-transaction rejection.

### PCI DSS: What You Must Comply With

**PCI DSS** (Payment Card Industry Data Security Standard) applies to **everyone** that stores, processes, or transmits cardholder data. Authorize.Net itself is **PCI DSS Level 1** certified (the highest level), but **your** obligations depend on how card data flows through *your* systems.

| Integration | Card data touches your server? | Your SAQ |
|-------------|-------------------------------|----------|
| Raw card to your API (Chapter 4) | Yes | **SAQ D** (most demanding) |
| **Accept.js** custom form | No (JS → Authorize.Net) | **SAQ A-EP** |
| **AcceptUI / Accept Hosted** | No | **SAQ A** (least demanding) |

The lesson: **never receive raw PANs on your server** unless you genuinely must. Tokenization (Chapter 5) and CIM (Chapter 6) collapse your scope dramatically.

### The Twelve PCI DSS Requirement Areas (Summary)

1. Install and maintain network security controls (firewalls).
2. Apply secure configurations (no vendor defaults).
3. Protect stored account data (you ideally store **none** — use tokens).
4. Encrypt cardholder data in transit (**TLS 1.2+**).
5. Protect against malware.
6. Develop and maintain secure systems and software.
7. Restrict access by business need-to-know.
8. Identify users and authenticate access (MFA on admin).
9. Restrict physical access.
10. Log and monitor all access.
11. Test security regularly (ASV scans, pen tests).
12. Maintain an information-security policy.

Authorize.Net partners with an **Approved Scanning Vendor (ASV)** to help merchants validate compliance.

### Application Security Practices

- **TLS everywhere.** Reject non-HTTPS. Authorize.Net requires **TLS 1.2 or higher**; older protocols are disabled.
- **Secrets management.** Keep Transaction Key and Signature Key in a secrets manager or env vars, never in code or VCS. Rotate on suspicion of compromise.
- **Least privilege.** Limit who can view Merchant Interface security settings and generate keys.
- **Validate webhooks.** Always verify the `X-ANET-Signature` HMAC before trusting any webhook (Chapter 8).
- **Never log card data.** Strip PANs/CVV from logs; the gateway returns masked numbers (`XXXX1111`) anyway — keep it that way.
- **Verify AVS/CVV.** Reject mismatches per your risk policy to reduce fraud and chargebacks.
- **Use the Fraud Detection Suite (FDS).** Configure velocity, amount, and geographic filters in the Merchant Interface.
- **Use the right environment.** Guard against accidentally running tests against production credentials.

### Validating Stored Cards Safely

When vaulting cards (CIM/ARB), prefer `validationMode: "testMode"` during development and `"liveMode"` in production (which runs an auto-voided validation charge), so you catch bad cards before scheduling future charges.

### Key Takeaways

- The **sandbox** is fully isolated with its own credentials/endpoints; use the listed **test cards** with a future expiration and trigger declines/AVS/CVV via specific ZIPs and card codes.
- Test **all** outcomes (approve/decline/error/held), void/refund, tokenization, CIM, ARB, and **webhook signature verification** before launch.
- **PCI DSS** scope depends on whether raw cards touch your server: raw = **SAQ D**, Accept.js = **SAQ A-EP**, Accept Hosted = **SAQ A**.
- Authorize.Net is **PCI Level 1** certified, but compliance is **shared** — minimize scope with tokens and store no PANs.
- Enforce **TLS 1.2+**, secrets management, least privilege, signed-webhook verification, and never log card data.
