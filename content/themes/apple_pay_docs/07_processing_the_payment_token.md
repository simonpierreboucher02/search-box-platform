# Apple Pay
## 7. Decrypting and Processing the Payment Token

Whether the token came from the web (`payment.token.paymentData`) or in-app (`PKPaymentToken.paymentData`), it is an **encrypted blob**. To collect money you must either let your **Payment Service Provider (PSP)** decrypt and charge it, or decrypt it yourself and submit the result to a processor. This chapter covers both.

### Two Strategies

| Strategy | PCI scope | Who holds the private key | Effort |
|----------|-----------|---------------------------|--------|
| **PSP decrypts** (recommended for most) | Minimal | The PSP (you upload a PSP-provided CSR) | Low |
| **Self-decrypt then submit** | Higher (you touch card data) | You | High |

If you are not **PCI-DSS** compliant, you generally **must** let the PSP decrypt. Self-decryption is for organizations with the compliance posture to handle raw card data.

### Strategy A: Let the PSP Handle It

You forward the raw token to the PSP and it returns a charge result. The PSP holds the matching private key (because you uploaded its CSR when creating the payment processing certificate, Chapter 2).

#### Stripe

With Stripe, the Apple Pay token is delivered as a **PaymentMethod / token** through Stripe.js or the iOS SDK; on the server you simply confirm a PaymentIntent:

```javascript
// Node, server-side
const paymentIntent = await stripe.paymentIntents.create({
  amount: 4200,            // cents
  currency: 'usd',
  payment_method_data: {
    type: 'card',
    card: { token: stripeApplePayToken }, // produced client-side by Stripe
  },
  confirm: true,
});
```

For raw Apple Pay tokens, Stripe also accepts the token via its **tokenization** endpoint; in practice the Stripe SDKs convert the Apple Pay `PKPayment` into a Stripe token for you.

#### Adyen

Adyen accepts the Apple Pay token directly. **Stringify and base64-encode `payment.token.paymentData`** and submit it as `applePayToken`:

```javascript
const tokenString = JSON.stringify(applePayToken.paymentData); // or the raw token object
const applePayToken = Buffer.from(tokenString).toString('base64');

const response = await adyenCheckout.payments({
  amount: { currency: 'USD', value: 4200 },
  reference: 'ORDER-1001',
  paymentMethod: {
    type: 'applepay',
    applePayToken, // base64 of the token's paymentData
  },
  merchantAccount: 'ExampleStoreECOM',
});
```

With Adyen you can either let Adyen decrypt (no PCI burden) or upload your own certificate and decrypt yourself before sending the decrypted payload. Adyen uses the token's **`publicKeyHash`** to choose the correct private key.

### Strategy B: Decrypt the Token Yourself

The token uses **`EC_v1`** (elliptic-curve, the common case) or `RSA_v1`. The `EC_v1` decryption is an ECDH + AES-GCM scheme.

#### The Token Recap

```json
{
  "version": "EC_v1",
  "data": "<base64 AES-GCM ciphertext>",
  "signature": "<base64 detached CMS/PKCS#7 signature>",
  "header": {
    "ephemeralPublicKey": "<base64 EC public key (SubjectPublicKeyInfo)>",
    "publicKeyHash": "<base64 SHA-256 of your cert's public key>",
    "transactionId": "<hex>"
  }
}
```

#### Decryption Steps (EC_v1)

1. **Verify the signature** — Confirm the detached CMS signature over `ephemeralPublicKey || data || transactionId || applicationData` chains up to Apple's root and that the leaf is the Apple Pay signing certificate. Reject if invalid.
2. **Select the private key** — Match `header.publicKeyHash` to one of your payment-processing certificates (this is what enables zero-downtime rotation).
3. **ECDH shared secret** — Perform Elliptic Curve Diffie-Hellman between your certificate's **private key** and the token's **ephemeralPublicKey**.
4. **Derive the symmetric key** — Run the shared secret through the **NIST SP 800-56A KDF** (single-step KDF with SHA-256), using Apple's fixed `info` of `"id-aes256-GCM" || "Apple" || <merchant public key hash bytes>`.
5. **AES-256-GCM decrypt** — Decrypt `data` with the derived key and a **zero IV**; the GCM tag (appended to the ciphertext) authenticates it.

#### Example with Node.js

The community library `apple-pay-decrypt` implements exactly this:

```javascript
const { PaymentToken } = require('apple-pay-decrypt');

const token = new PaymentToken(applePayToken); // the full EC_v1 object
const decrypted = token.decrypt(
  fs.readFileSync('apple_pay_cert.pem', 'utf8'),     // your cert (PEM)
  fs.readFileSync('apple_pay_private.key', 'utf8'),  // your private key (PEM)
);

console.log(decrypted);
```

The decrypted payload contains the card data needed to authorize:

```json
{
  "applicationPrimaryAccountNumber": "4111111111111111",
  "applicationExpirationDate": "281231",
  "currencyCode": "840",
  "transactionAmount": 4200,
  "deviceManufacturerIdentifier": "040010030273",
  "paymentDataType": "3DSecure",
  "paymentData": {
    "onlinePaymentCryptogram": "<base64 cryptogram>",
    "eciIndicator": "07"
  }
}
```

You then submit the **DPAN**, **expiry**, **cryptogram**, and **ECI** to your acquirer as a **network-tokenized / 3DS** transaction.

### Replay and Integrity Protection

- **Reject expired tokens** — Validate the signature timestamp; Apple recommends rejecting tokens older than a few minutes.
- **Enforce single use** — Persist `header.transactionId` and reject duplicates to prevent replay.
- **Verify the amount** — Confirm `transactionAmount` in the decrypted payload equals the amount you authorized; mismatches indicate tampering or a stale token.

### Choosing a Path

For nearly all teams, **use a PSP**: it removes PCI scope, manages the private key, handles network tokenization, and abstracts `EC_v1`/`RSA_v1` differences. Self-decryption only makes sense when you have direct acquirer relationships and the compliance to match.

### Key Takeaways

- The token is **encrypted**; you either let a **PSP decrypt and charge** it (low PCI scope) or **decrypt it yourself** (high PCI scope).
- For Adyen, **base64-encode `paymentData`** and send as `applePayToken`; for Stripe the SDK converts the `PKPayment` into a Stripe token.
- Self-decryption (EC_v1) = **verify signature → ECDH → SP 800-56A KDF → AES-256-GCM** with a zero IV.
- The **`publicKeyHash`** picks the private key, enabling **certificate rotation**.
- Always **verify the signature**, **reject replays via `transactionId`**, and **check the amount**.
- Default to a **PSP** unless you have a strong reason to handle raw card data.
