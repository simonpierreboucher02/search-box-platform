# Google Pay
## 1. Introduction & Fundamentals

The **Google Pay API** lets you accept payments from cards saved to a user's Google Account, including those saved to Google Wallet, on Android devices, in Chrome, and in any modern browser. Instead of typing card numbers into a form, the user taps a **Google Pay button**, confirms in a payment sheet, and your application receives a secure, tokenized payment credential that you forward to your payment processor.

This document explains how Google Pay works conceptually, what tokenization means, and the moving parts you will assemble across the rest of this knowledge base.

### What Google Pay Is (and Is Not)

Google Pay is a **payment method aggregator and tokenization layer**. It is not a payment processor or acquiring bank. Google does not move money, settle funds, or hold a merchant account on your behalf.

| Concern | Owned by Google Pay | Owned by you / your PSP |
|---------|--------------------|--------------------------|
| Card storage in user's Google Account | Yes | No |
| Authentication of the user (biometrics, screen lock) | Yes | No |
| Encryption of the payment credential | Yes | No |
| Decryption of the token | Only in `DIRECT` mode | Gateway in `PAYMENT_GATEWAY` mode |
| Authorization & settlement | No | Yes (PSP / acquirer) |
| Refunds, chargebacks, disputes | No | Yes (PSP / acquirer) |

The mental model: **Google Pay hands you a payment credential; your existing payment stack charges it.**

### Two Surfaces, One Concept

There are two distinct but closely related APIs:

- **Google Pay API for Web** — a JavaScript library (`pay.js`) loaded from `https://pay.google.com/gp/p/js/pay.js`. Works in Chrome and other modern browsers.
- **Google Pay API for Android** — part of **Google Play services** (the Wallet library, `com.google.android.gms:play-services-wallet`). Used by native Android apps.

Both APIs share the same **request/response JSON schema** (the `PaymentDataRequest` and `PaymentData` objects). If you learn the JSON contract once, it transfers between platforms. This is a deliberate design choice that makes Google Pay relatively portable.

### The Card Types Behind a Google Pay Token

When a user pays, the underlying credential is one of two things:

- **DEVICE-bound / tokenized card (a "DPAN")** — A *Device Account Number* issued by the card network. The real card number (the **FPAN**, Funding Primary Account Number) is never exposed. These are cards the user has set up for contactless/in-app payments. They include **3-D Secure-style cryptographic data** in the token.
- **Server card ("PAN_ONLY")** — A card saved to the Google Account but not tokenized to a device. The token contains the actual card number (PAN) and expiry, encrypted by Google.

You declare which you accept via `allowedAuthMethods`:

```json
"allowedAuthMethods": ["PAN_ONLY", "CRYPTOGRAM_3DS"]
```

- **`PAN_ONLY`** — accept server-stored cards (PAN + expiry).
- **`CRYPTOGRAM_3DS`** — accept device-tokenized cards carrying a 3DS cryptogram. These often qualify for better fraud-liability and interchange treatment because they behave like an authenticated transaction.

Most merchants accept both for maximum coverage.

### How a Payment Flows End-to-End

The high-level lifecycle is identical on web and Android:

```
1. App initializes PaymentsClient with an environment (TEST or PRODUCTION).
2. App calls isReadyToPay() to check the device/browser supports your
   configured payment methods. If true -> render the Google Pay button.
3. User taps the button. App calls loadPaymentData(PaymentDataRequest).
4. Google shows the payment sheet. User selects a card and confirms.
5. Google returns a PaymentData object containing an encrypted
   paymentMethodData.tokenizationData.token.
6. App forwards that token to its backend.
7. Backend sends the token to the PSP/gateway (or decrypts it itself
   in DIRECT mode) and creates a charge.
8. PSP authorizes via the card network; app shows success/failure.
```

The token in step 5 is the heart of the system. Everything else is plumbing around producing and consuming that token.

### What Tokenization Means Here

**Tokenization** in the Google Pay context is the process by which Google takes the user's selected card and produces an **encrypted payload** that only an authorized recipient can read. There are two recipients possible:

- A **payment gateway** Google already has an integration with (mode `PAYMENT_GATEWAY`). Google encrypts the token so your gateway can decrypt it. You never see card data.
- **You directly** (mode `DIRECT`), if you are a PCI DSS Level 1 service provider. Google encrypts to *your* public key and you decrypt on your servers using the **Tink** library.

The encrypted token is an **ECv2** structure: an ephemeral-key ECDH + AES-GCM envelope, signed by Google so the recipient can verify authenticity. Tokenization is covered in depth in file 04.

The crucial security property: **raw card numbers are never present in your client-side code**, and in `PAYMENT_GATEWAY` mode never touch your servers in cleartext, which dramatically reduces your **PCI DSS scope**.

### Why Use Google Pay

- **Higher conversion** — one tap instead of a card form; no manual entry errors.
- **Reduced fraud & liability** — device-tokenized cards carry cryptographic authentication.
- **Reduced PCI scope** — you handle tokens, not PANs.
- **Saved shipping & contact info** — the payment sheet can return the buyer's name, email, phone, and shipping address.
- **Cross-platform reach** — same merchant config on Android and web.

### Requirements at a Glance

| Item | Web | Android |
|------|-----|---------|
| Library | `pay.js` from Google CDN | `play-services-wallet` 19.x+ |
| Account | Google Pay Business Console (production) | Same |
| Merchant ID | Required in `PRODUCTION` | Required in `PRODUCTION` |
| Hosting | HTTPS | App on Google Play |
| Min platform | Modern browser | `minSdkVersion 21`, `compileSdkVersion 34`+ |

These are detailed in files 02 and 09.

### Glossary of Core Terms

You will meet these terms throughout the knowledge base. Anchor them now.

| Term | Meaning |
|------|---------|
| **PaymentsClient** | The main object you construct; it exposes `isReadyToPay`, `loadPaymentData`, `createButton`, `prefetchPaymentData` |
| **isReadyToPay** | Pre-check that decides whether to show the Google Pay button |
| **PaymentDataRequest** | The full JSON request describing merchant, methods, tokenization, and transaction |
| **PaymentData** | The response object containing the encrypted token (and optional contact/shipping data) |
| **tokenizationSpecification** | Declares who decrypts the token: a gateway (`PAYMENT_GATEWAY`) or you (`DIRECT`) |
| **allowedAuthMethods** | `PAN_ONLY` and/or `CRYPTOGRAM_3DS` — which credential types you accept |
| **allowedCardNetworks** | `VISA`, `MASTERCARD`, `AMEX`, `DISCOVER`, etc. — accepted networks |
| **FPAN / DPAN** | Real card number vs. device-tokenized account number |
| **ECv2** | The cryptographic protocol version of the token envelope |
| **merchantInfo** | Your Google merchant ID + display name |
| **PSP / gateway** | The processor that decrypts the token and charges the card |

### How This Knowledge Base Is Organized

This is a fundamentals → production learning path. Read it in order:

| File | Topic |
|------|-------|
| 01 | Introduction & fundamentals (this file) |
| 02 | Setup & the Google Pay Business Console |
| 03 | The Google Pay API for Web |
| 04 | Tokenization specification (gateway vs direct) |
| 05 | Rendering the button & branding |
| 06 | Processing the token via a PSP |
| 07 | Android integration (PaymentsClient) |
| 08 | Callbacks, shipping & authorization |
| 09 | Security, test environment & requirements |
| 10 | Production best practices |

By the end you will be able to build, secure, test, and ship a Google Pay integration on both web and Android, against any major PSP.

### A Minimal Mental Checklist

Before any integration work, be able to answer:

1. **Which surface?** Web, Android, or both (you can share most config).
2. **Which tokenization mode?** Almost always `PAYMENT_GATEWAY` unless you are PCI L1.
3. **Which PSP?** It dictates the `gateway` string and how you charge the token.
4. **Which auth methods and networks** do you accept?
5. **Do you need shipping/contact data or live recalculation** (callbacks)?

Answering these five questions up front makes the rest of the implementation mechanical.

### Key Takeaways

- Google Pay is a **tokenization and authentication layer**, not a payment processor; your PSP still authorizes and settles.
- The same **JSON request/response schema** powers both the **Web** and **Android** APIs.
- Two underlying credential types exist: **`PAN_ONLY`** (server cards) and **`CRYPTOGRAM_3DS`** (device-tokenized, with 3DS cryptogram).
- The output is an **encrypted ECv2 token** delivered to either a **gateway** (`PAYMENT_GATEWAY`) or **you directly** (`DIRECT`).
- Using Google Pay reduces **PCI scope** and typically increases checkout conversion.
- Memorize the lifecycle: **init → isReadyToPay → button → loadPaymentData → token → backend → PSP charge.**
