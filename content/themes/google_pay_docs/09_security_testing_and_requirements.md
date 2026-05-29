# Google Pay
## 9. Security, Test Environment & Requirements

This document consolidates the **security model**, the **`TEST` environment**, and the **technical & policy requirements** you must satisfy before going live. Getting these right is what separates a demo from a production-ready integration.

### The Security Model

Google Pay is designed to keep sensitive card data out of your hands:

- **No PANs in the client.** Your JavaScript/app never receives a raw card number; the payment sheet is rendered by Google.
- **Encrypted tokens.** The credential is an **ECv2** envelope (file 04) encrypted to the gateway (`PAYMENT_GATEWAY`) or to your key (`DIRECT`).
- **Signed by Google.** The token includes a signing-key chain rooted in Google's published keys, so recipients can verify it genuinely came from Google and was not tampered with.
- **User authentication.** The user authenticates to the sheet (screen lock / biometrics) before a credential is released; device-tokenized cards add a **3DS cryptogram**.

The net effect: in `PAYMENT_GATEWAY` mode you stay in the **lowest PCI tier (SAQ A)** because you transmit only tokens you cannot decrypt.

### Server-Side Security Rules

| Rule | Why |
|------|-----|
| Charge **only on the server** | Client cannot be trusted with amount or secret keys |
| Derive **amount from the cart server-side** | Prevents price tampering |
| Treat tokens as **single-use, short-lived** | They expire (`messageExpiration`); never reuse |
| Never **log the decrypted PAN** | PCI violation |
| Store secrets in a **KMS/secret manager** | Avoid leaking PSP keys / `DIRECT` private keys |
| Use **idempotency keys** | Avoid duplicate charges on retry |
| Validate **token freshness** | Reject expired `messageExpiration` |

For `DIRECT` mode additionally: **rotate keys annually**, keep private keys in an **HSM/KMS**, and verify the **Google signature chain** (Tink does this for you).

### The TEST Environment

`environment: 'TEST'` (web) / `WalletConstants.ENVIRONMENT_TEST` (Android) is your sandbox:

- **No registration needed** — develop before opening the Console.
- **`isReadyToPay()` works** and the sheet renders normally.
- The sheet returns **dummy, non-chargeable test cards**. The token is structurally valid but **cannot be charged**.
- Lets you exercise the **entire UX**: button, sheet, shipping callbacks, error states.

```js
const client = new google.payments.api.PaymentsClient({ environment: 'TEST' });
```

> In `TEST`, `merchantInfo.merchantId` is not validated. Do not assume a successful `TEST` flow means production is configured correctly — promote carefully (file 02).

### Testing With Real Cards (PSP Sandboxes)

Because `TEST` cards are non-chargeable, end-to-end charge testing requires **`environment: 'PRODUCTION'`** with your **PSP in sandbox/test mode**, using real cards saved to your own Google Account. Many teams do final verification with a real card and immediately refund a small amount. Always pair the Google Pay environment with the matching PSP key set.

| Test goal | Google Pay env | PSP keys |
|-----------|----------------|----------|
| UX / flow / callbacks | `TEST` | n/a |
| End-to-end charge | `PRODUCTION` | sandbox/test |
| Live | `PRODUCTION` | live |

### Technical Requirements

| Area | Web | Android |
|------|-----|---------|
| Transport | **HTTPS** required | App via Google Play |
| Library | `pay.js` from Google CDN (do not self-host) | `play-services-wallet` 19.x+ |
| API version | `apiVersion: 2, apiVersionMinor: 0` | same |
| Min platform | Modern browser (Chrome, etc.) | `minSdk 21`, `compileSdk 34+` |
| User gesture | `loadPaymentData()` on click only | launched from a click |

> **Never self-host `pay.js`.** Loading it from `https://pay.google.com/gp/p/js/pay.js` guarantees you get security and branding updates and is a policy requirement.

### Policy & Acceptance Requirements

Google reviews production integrations for compliance:

- **Brand guidelines** for the button (file 05).
- **`isReadyToPay()` gating** — never show the button to ineligible users.
- **Accurate business profile** in the Console (shown to users).
- **Permitted use** — comply with Google Pay's Acceptable Use / prohibited-business policies (no prohibited goods/services).
- **Correct `merchantId`** in production `merchantInfo`.
- **Working flow** — submitted screenshots/recordings must match the live experience.

### Privacy & Data Handling

- Only request data you need (`emailRequired`, `shippingAddressRequired`) — minimize collection.
- The **intermediate** shipping address in callbacks is **redacted** by design (no street lines) until final authorization.
- Handle returned PII (name, email, phone, address) under your privacy policy and applicable law (GDPR/CCPA).

### Hardening Checklist

- [ ] HTTPS everywhere; `pay.js` loaded from Google's CDN
- [ ] Button gated on `isReadyToPay()`
- [ ] Amount computed server-side; client amount ignored
- [ ] PSP secret keys / `DIRECT` private keys in KMS, never in source
- [ ] Idempotency keys on charge calls
- [ ] Token freshness validated; tokens never reused or persisted
- [ ] `DIRECT`: annual key rotation; signature chain verified via Tink
- [ ] PII handled per privacy policy; minimal data requested
- [ ] Brand + policy compliance confirmed before submitting for review

### Common Vulnerabilities & How Google Pay Mitigates Them

| Threat | Without Google Pay | With Google Pay |
|--------|--------------------|------------------|
| Card data theft from your DB | Full PAN at risk | No PAN stored (gateway mode) |
| Man-in-the-middle on credential | Cleartext card exposed | Encrypted ECv2 token, signed |
| Replay of a captured token | Possible | Tokens are single-use, expire |
| Price tampering by client | Possible if client sets price | Mitigated by server-side amount |
| Phishing of card form | Fake forms harvest PANs | Sheet rendered by Google, not your page |
| Tampered token | Hard to detect | Google signature chain verifies integrity |

The residual risks you still own are **server-side**: protecting PSP keys, computing amounts correctly, idempotency, and (for `DIRECT`) key custody. Google secures the credential path; you secure the charge path.

### Verifying the Token Server-Side (DIRECT)

In `DIRECT` mode, never trust a token until you have verified and decrypted it with **Tink**, which:

1. Verifies the **intermediate signing key** is signed by Google's **root key**.
2. Verifies the **`signedMessage`** signature.
3. Checks **`messageExpiration`** has not passed.
4. Performs the **ECDH + HKDF + AES-GCM** decryption.

If any step fails, reject the transaction. Do not partially process a token whose signature you could not verify.

### Recommended Test Matrix

Run these scenarios before launch:

| Scenario | Expected |
|----------|----------|
| Eligible device | Button shows, sheet opens, token returned |
| Ineligible device/browser | Button hidden, fallback shown |
| User cancels sheet | `CANCELED` handled silently |
| Unserviceable shipping country | `onPaymentDataChanged` returns error |
| Declined card (PSP sandbox) | `onPaymentAuthorized`/charge returns ERROR |
| Network retry on charge | Idempotency prevents double charge |
| Expired token | Server rejects |

### Key Takeaways

- The security model keeps **PANs out of your client** and delivers a **signed, encrypted ECv2 token**, keeping `PAYMENT_GATEWAY` merchants at **SAQ A**.
- The **`TEST`** environment needs no registration and exercises the full UX but returns **non-chargeable** cards.
- True end-to-end charge testing uses **`PRODUCTION` + PSP sandbox** with a real card; keep envs and keys aligned.
- Requirements: **HTTPS**, **non-self-hosted `pay.js`**, **`apiVersion 2`**, Android **`minSdk 21`/`compileSdk 34+`**, app on Google Play.
- Enforce server-side: **server-computed amounts**, **idempotency**, **single-use short-lived tokens**, **secrets in KMS**, and `DIRECT` **annual key rotation**.
- Pass Google's review by meeting **brand, gating, business-profile, and acceptable-use** policies.
