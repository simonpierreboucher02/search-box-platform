# Apple Pay
## 1. Introduction and Fundamentals

Apple Pay is a digital wallet and contactless payment technology that lets users pay securely in apps, on the web, and in physical stores. For developers, it provides a **frictionless checkout** experience: instead of typing card numbers and shipping addresses, the user authenticates with **Face ID**, **Touch ID**, or device passcode, and a payment is completed in seconds.

This knowledge base is a fundamentals-to-production learning path for integrating Apple Pay on the **Web** (Apple Pay JS API and the Payment Request API) and **in-app** (PassKit / `PKPaymentRequest`). This first chapter explains the conceptual model so the rest of the path makes sense.

### Where Apple Pay Runs

| Surface | Technology | Devices |
|---------|-----------|---------|
| In-app (iOS/iPadOS/watchOS) | PassKit (`PKPaymentAuthorizationController`) | iPhone, iPad, Apple Watch |
| Web (Safari) | Apple Pay JS API | Mac, iPhone, iPad with Safari |
| Web (cross-browser via Safari handoff) | Payment Request API | Safari, and Safari on a paired device |
| In-store | NFC + Secure Element | iPhone, Apple Watch |

This documentation focuses on the **app** and **web** developer flows, not in-store contactless terminals (which are merchant-acquirer hardware integrations).

### How Apple Pay Works: The Token Model

The single most important concept is that **Apple Pay never gives you the user's real card number**. Instead it uses a layered tokenization model:

1. **Device Account Number (DPAN)** — When a user adds a card to Wallet, the card networks issue a device-specific number that is stored in the device's **Secure Element**. The merchant never sees the real **Primary Account Number (PAN)**, sometimes called the FPAN.
2. **Payment Token** — At checkout, the Secure Element generates a one-time **payment token** containing the DPAN plus a dynamic cryptogram. This token is encrypted with the **merchant's public key** (from your Apple Pay payment processing certificate).
3. **Decryption & processing** — Your server (or your Payment Service Provider) decrypts the token and submits it to the card network for authorization, exactly like a normal card transaction.

```
User taps "Pay"  ->  Secure Element creates encrypted payment token
                 ->  Token delivered to your app/website
                 ->  Your server / PSP decrypts the token
                 ->  Token submitted to acquirer / card network
                 ->  Authorization response
```

Because the token is **encrypted to your merchant certificate** and includes a **per-transaction cryptogram**, it is useless if intercepted. This is why Apple Pay transactions are generally treated as **card-present-grade** by networks and often qualify for liability and rate benefits.

### The Encrypted Payment Token Structure

When the user authorizes, you receive a token object. On the web, the relevant field is `payment.token.paymentData`; in-app it is `PKPaymentToken.paymentData`. Decoded, an `EC_v1` token looks like this:

```json
{
  "version": "EC_v1",
  "data": "<base64 AES-GCM ciphertext>",
  "signature": "<base64 detached PKCS#7 signature>",
  "header": {
    "ephemeralPublicKey": "<base64 EC public key>",
    "publicKeyHash": "<base64 SHA-256 of your cert public key>",
    "transactionId": "<hex transaction id>"
  }
}
```

- **`version`** — `EC_v1` (ECC-based, the common case) or `RSA_v1` (legacy, China UnionPay).
- **`data`** — the encrypted payment payload (DPAN, expiry, cryptogram).
- **`header.ephemeralPublicKey`** — used with your private key in an **ECDH** key agreement to derive the symmetric AES key.
- **`header.publicKeyHash`** — identifies which of your certificates to use for decryption.
- **`signature`** — lets you verify the token was produced by Apple and not tampered with.

Chapter 7 covers decryption and PSP processing in depth.

### The Two Validation Layers

Apple Pay involves two distinct "trust" steps that beginners often confuse:

- **Domain verification (web only, one-time)** — You prove you own a domain by hosting a file. Done once per domain in the Apple Developer portal. See Chapter 3.
- **Merchant validation (web only, per-session)** — At the moment the payment sheet opens, your server requests a short-lived **merchant session** from Apple, proving in real time that the request comes from a registered merchant. See Chapters 3 and 4.

In-app integrations do **not** require domain verification or runtime merchant validation — that trust is established by your app's entitlements and Merchant ID.

### The Core Building Blocks

| Concept | Purpose | Where created |
|---------|---------|---------------|
| **Apple Developer account** | Enrollment required for all Apple Pay work | developer.apple.com |
| **Merchant ID** | Globally unique identifier for your business (`merchant.com.example`) | Certificates, IDs & Profiles |
| **Payment Processing Certificate** | Public/private key pair to encrypt/decrypt tokens | Merchant ID config |
| **Merchant Identity Certificate** | TLS client cert for merchant validation (web) | Merchant ID config |
| **Registered domain** | Verified web domain allowed to show the sheet | Merchant ID config |

### A Minimal Web Feature Check

Before showing any Apple Pay UI, always feature-detect:

```javascript
function applePayAvailable() {
  return (
    window.ApplePaySession &&
    ApplePaySession.supportsVersion(3) &&
    ApplePaySession.canMakePayments()
  );
}

if (applePayAvailable()) {
  document.querySelector('#apple-pay-button').hidden = false;
}
```

`canMakePayments()` returns synchronously whether the device is capable. `canMakePaymentsWithActiveCard(merchantId)` returns a promise indicating whether the user actually has a usable card — useful for deciding whether to show a setup prompt.

### Why Use Apple Pay

- **Higher conversion** — Removes manual data entry; Apple reports developers using best practices see substantial increases in checkout conversion.
- **Security** — No raw card data touches your systems; reduces **PCI DSS** scope.
- **Trust** — Biometric authorization and a recognizable, consistent payment sheet.
- **Speed** — Pre-filled shipping and contact info.

### Key Takeaways

- Apple Pay replaces raw card numbers with **encrypted, single-use payment tokens** tied to your merchant certificate.
- The user authenticates with **biometrics**; the **Secure Element** generates the token.
- There are two web-only trust layers: **one-time domain verification** and **per-session merchant validation**.
- In-app uses **PassKit**; web uses the **Apple Pay JS API** or the **Payment Request API**.
- Always **feature-detect** before showing the Apple Pay button.
- Token decryption happens **server-side** (yourself or via a PSP), never in the browser.
