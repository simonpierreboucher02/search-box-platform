# Google Pay
## 4. Tokenization Specification (Gateway vs Direct)

The **`tokenizationSpecification`** is the single most important security decision in your integration. It tells Google **who is allowed to decrypt** the payment credential. There are exactly two `type` values: **`PAYMENT_GATEWAY`** and **`DIRECT`**. This document explains both, when to use each, and the structure of the encrypted token.

### The Object

The `tokenizationSpecification` lives inside each `CARD` payment method:

```js
const cardPaymentMethod = {
  type: 'CARD',
  parameters: {
    allowedAuthMethods: ['PAN_ONLY', 'CRYPTOGRAM_3DS'],
    allowedCardNetworks: ['AMEX', 'DISCOVER', 'MASTERCARD', 'VISA']
  },
  tokenizationSpecification: { /* PAYMENT_GATEWAY or DIRECT */ }
};
```

### Option A — PAYMENT_GATEWAY (recommended)

In **`PAYMENT_GATEWAY`** mode, Google encrypts the token so that your **payment gateway / PSP** can decrypt it. You forward the token to the gateway; the gateway returns a charge. **You never see card data**, so your PCI scope stays minimal (typically SAQ A).

```js
const tokenizationSpecification = {
  type: 'PAYMENT_GATEWAY',
  parameters: {
    gateway: 'stripe',                 // your gateway's Google Pay identifier
    gatewayMerchantId: 'acct_123ABC'   // your account ID at that gateway
  }
};
```

**`parameters` fields** depend on the gateway. Common patterns:

| Gateway | `gateway` value | Extra parameters |
|---------|-----------------|------------------|
| Stripe | `stripe` | `stripe:version`, `stripe:publishableKey` |
| Adyen | `adyen` | `gatewayMerchantId` = your Adyen merchant account |
| Braintree | `braintree` | `braintree:apiVersion`, `braintree:sdkVersion`, `braintree:merchantId`, `braintree:clientKey`, `braintree:authorizationFingerprint` |
| Checkout.com | `checkoutltd` | `publicKey` |

Stripe example with required extra parameters:

```js
const tokenizationSpecification = {
  type: 'PAYMENT_GATEWAY',
  parameters: {
    gateway: 'stripe',
    'stripe:version': '2024-06-20',
    'stripe:publishableKey': 'pk_live_xxx'
  }
};
```

> Always consult your **PSP's Google Pay documentation** for the exact `gateway` string and required parameters — they are defined by the gateway, not by Google. A wrong `gateway` value produces a token your PSP cannot decrypt.

The resulting `tokenizationData.type` in the response will be `PAYMENT_GATEWAY`.

### Option B — DIRECT (advanced, PCI-restricted)

In **`DIRECT`** mode, Google encrypts the token to **your own public key**, and you decrypt it on your servers. This is only permitted if you are **PCI DSS Level 1 compliant, validated by a Qualified Security Assessor (QSA)**, and have the infrastructure to handle raw card credentials. **Third parties supplying gateway/processing services on behalf of other merchants are not eligible for DIRECT.**

```js
const tokenizationSpecification = {
  type: 'DIRECT',
  parameters: {
    protocolVersion: 'ECv2',
    publicKey: 'BOdo...base64-encoded-uncompressed-EC-public-key...=='
  }
};
```

| Field | Meaning |
|-------|---------|
| `protocolVersion` | Always `ECv2` for new integrations (ECv1 is legacy) |
| `publicKey` | Base64 of your **uncompressed P-256 (NIST secp256r1)** public key |

You generate the key pair with OpenSSL:

```bash
# Private key (keep secret, store in a KMS/HSM)
openssl ec -in private.pem -pubout -text -noout 2>/dev/null

# Generate a new P-256 key pair
openssl ecparam -name prime256v1 -genkey -noout -out private.pem
openssl ec -in private.pem -pubout -out public.pem
```

The base64 you put in `publicKey` is the uncompressed point from `public.pem`.

### Anatomy of the ECv2 Token

Whichever mode you choose, the `tokenizationData.token` is a JSON **string** of this shape:

```json
{
  "protocolVersion": "ECv2",
  "signature": "MEYCIQ...",
  "intermediateSigningKey": {
    "signedKey": "{\"keyValue\":\"...\",\"keyExpiration\":\"...\"}",
    "signatures": ["MEUCIQ..."]
  },
  "signedMessage": "{\"encryptedMessage\":\"...\",\"ephemeralPublicKey\":\"...\",\"tag\":\"...\"}"
}
```

The cryptography (ECv2):

1. Google signs the `signedMessage` with an **intermediate signing key**, which is itself signed by Google's **root signing key** (you verify the chain against Google's published keys).
2. The `signedMessage` contains an **`ephemeralPublicKey`** and an AES-GCM **`encryptedMessage`** + **`tag`**.
3. The recipient performs **ECDH** between the ephemeral key and the recipient's private key, derives AES + MAC keys via HKDF, and decrypts.

In `PAYMENT_GATEWAY` mode the **gateway** does all of this. In `DIRECT` mode **you** do it — using Google's **Tink** library, which implements the full verify-and-decrypt correctly. Do not hand-roll the crypto.

### Decrypting in DIRECT Mode with Tink

```java
// Java, using com.google.crypto.tink:apps-paymentmethodtoken
PaymentMethodTokenRecipient recipient =
    new PaymentMethodTokenRecipient.Builder()
        .fetchSenderVerifyingKeysWith(
            GooglePaymentsPublicKeysManager.INSTANCE_PRODUCTION) // root keys
        .recipientId("merchant:12345678901234567890")
        .protocolVersion("ECv2")
        .addRecipientPrivateKey(yourPemPrivateKey)
        .build();

String decryptedJson = recipient.unseal(googlePayTokenJson);
// decryptedJson contains PAN, expiry, and (for CRYPTOGRAM_3DS) the cryptogram
```

The decrypted payload (`DIRECT`, `CRYPTOGRAM_3DS`) looks like:

```json
{
  "messageExpiration": "1779999999000",
  "messageId": "AH2Ej...",
  "paymentMethod": "CARD",
  "paymentMethodDetails": {
    "authMethod": "CRYPTOGRAM_3DS",
    "pan": "4111111111111111",
    "expirationMonth": 12,
    "expirationYear": 2027,
    "cryptogram": "AAAAAA...",
    "eciIndicator": "05"
  }
}
```

For `PAN_ONLY` there is no `cryptogram`/`eciIndicator`.

### Choosing Between Them

| Criterion | PAYMENT_GATEWAY | DIRECT |
|-----------|-----------------|--------|
| PCI scope | Minimal (SAQ A) | Full Level 1 + QSA |
| You see raw PAN | No | Yes |
| Key management | None | Annual rotation, KMS/HSM |
| Eligibility | Any merchant | PCI L1 merchants only, not aggregators |
| Recommended for | ~99% of integrations | Large merchants processing directly |

**If in doubt, use `PAYMENT_GATEWAY`.** `DIRECT` is rarely the right answer and substantially increases compliance burden.

### Key Rotation (DIRECT only)

You must **rotate keys at least annually**. To rotate without downtime, register the new public key while keeping the old private key configured for decryption (support both keys during the transition window), then retire the old key once no tokens reference it.

### Key Takeaways

- `tokenizationSpecification.type` is either **`PAYMENT_GATEWAY`** (gateway decrypts) or **`DIRECT`** (you decrypt).
- **`PAYMENT_GATEWAY`** keeps you out of PCI scope and is the default recommendation; the `gateway` string and parameters come from **your PSP's docs**.
- **`DIRECT`** requires **PCI DSS Level 1 + QSA validation** and is not available to payment aggregators.
- Tokens are **ECv2** envelopes: signed-key chain + ECDH + AES-GCM. Verify and decrypt with **Tink**, never hand-rolled crypto.
- In `DIRECT`, the decrypted payload exposes the **PAN, expiry**, and (for `CRYPTOGRAM_3DS`) a **cryptogram** and **eciIndicator**.
- Rotate `DIRECT` keys **annually**, supporting old and new keys during the transition.
