# Apple Pay
## 2. Requirements, Merchant ID and Certificates

Before writing any code you must set up the cryptographic identity that makes Apple Pay work. This chapter walks through the prerequisites, creating a **Merchant ID**, and generating the **two certificates** Apple Pay relies on.

### Prerequisites Checklist

| Requirement | Web | In-app | Notes |
|-------------|-----|--------|-------|
| Apple Developer Program membership | Yes | Yes | Paid enrollment ($99/yr) |
| Merchant ID | Yes | Yes | Created in Certificates, IDs & Profiles |
| Payment Processing Certificate | Yes | Yes | Encrypts/decrypts the payment token |
| Merchant Identity Certificate | Yes | No | TLS client cert for merchant validation |
| Verified domain | Yes | No | Hosts the association file |
| App ID with Apple Pay capability | No | Yes | Enables the entitlement |
| Xcode + provisioning profile | No | Yes | Links app to Merchant ID |
| HTTPS site | Yes | n/a | Apple Pay JS requires TLS |
| Payment Service Provider or acquirer | Yes | Yes | To actually settle funds |

You also need a **payment processor** relationship. Apple Pay only produces an encrypted token — something has to authorize and settle the money. Most teams use a **PSP** such as Stripe, Adyen, Braintree, Checkout.com, or Worldpay (covered in Chapter 7).

### Creating a Merchant ID

A **Merchant ID** uniquely identifies you to Apple Pay across all your apps and websites.

1. Sign in to **developer.apple.com** → **Certificates, Identifiers & Profiles**.
2. Choose **Identifiers**, click the **+**, and select **Merchant IDs**.
3. Enter a **Description** (e.g. "Example Store") and an **Identifier**. By convention this is reverse-DNS prefixed with `merchant.`:

```
merchant.com.example.store
```

The identifier is permanent and must be globally unique. Use the same Merchant ID for your app and website if they represent the same business — it lets you share certificates and gives users a consistent experience.

### The Two Certificates Explained

Apple Pay uses two certificates that serve completely different purposes. Confusing them is the most common setup mistake.

| Certificate | Purpose | Used by | Lifetime |
|-------------|---------|---------|----------|
| **Payment Processing Certificate** | Encrypts the payment token (public key) and decrypts it (private key) | Apple's Secure Element + your decryption code/PSP | ~25 months; rotate before expiry |
| **Merchant Identity Certificate** | Authenticates your server to Apple during merchant validation (mutual TLS) | Your server, web only | ~25 months |

### Generating the Payment Processing Certificate

This certificate's **public key** is given to Apple so the device can encrypt tokens; you (or your PSP) hold the **private key** to decrypt them.

If your **PSP handles decryption**, the PSP often gives you a **Certificate Signing Request (CSR)** to upload — that way the PSP owns the private key and can decrypt on your behalf. If you decrypt yourself, you generate the CSR locally.

To generate a CSR and key yourself with OpenSSL:

```bash
# 1. Generate a private key (NIST P-256 / prime256v1 for EC_v1)
openssl ecparam -out applepay_private.key -name prime256v1 -genkey

# 2. Create a CSR from that key
openssl req -new -sha256 -key applepay_private.key \
  -out applepay_payment_processing.csr \
  -subj "/CN=Apple Pay Payment Processing/O=Example Store/C=US"
```

Then in the Merchant ID configuration:

1. Select your Merchant ID → **Apple Pay Payment Processing Certificate** → **Create Certificate**.
2. Upload the `.csr`.
3. Download the issued `apple_pay.cer`.

Convert to PEM for server use:

```bash
openssl x509 -inform der -in apple_pay.cer -out apple_pay_cert.pem
```

Keep the private key secret. Its public-key hash appears in every token's `header.publicKeyHash`, which is how the device picks which certificate to encrypt to.

### Generating the Merchant Identity Certificate (Web)

This certificate is used for **mutual TLS** when your server calls Apple's merchant validation endpoint.

```bash
# Generate an RSA 2048 key and CSR
openssl req -new -newkey rsa:2048 -nodes \
  -keyout merchant_identity.key \
  -out merchant_identity.csr \
  -subj "/CN=merchant.com.example.store/O=Example Store/C=US"
```

1. Merchant ID → **Apple Pay Merchant Identity Certificate** → **Create Certificate**.
2. Upload the CSR, download the issued certificate.
3. Combine the certificate and private key into the format your HTTP client needs (often a PEM pair or a `.p12`):

```bash
openssl pkcs12 -export \
  -out merchant_identity.p12 \
  -inkey merchant_identity.key \
  -in merchant_identity.cer
```

Chapter 3 shows how this certificate is used in the actual validation call.

### In-App: App ID and Entitlement

For in-app payments you do not need the identity certificate or domains, but you must enable the capability:

1. In your App ID, enable **Apple Pay Payment Processing**.
2. Associate your **Merchant ID(s)** with the App ID.
3. In Xcode, add the **Apple Pay** capability under **Signing & Capabilities** and check the Merchant ID(s).

This adds the entitlement to your app:

```xml
<!-- YourApp.entitlements -->
<key>com.apple.developer.in-app-payments</key>
<array>
  <string>merchant.com.example.store</string>
</array>
```

### Certificate Lifecycle and Rotation

- Certificates expire roughly every **25 months**. Apple emails you before expiry.
- **Rotate proactively**: create a new payment processing certificate, deploy the new private key alongside the old one, and decrypt using the certificate matching each token's `publicKeyHash`. Supporting **multiple active certificates** lets you rotate with zero downtime.
- Store private keys in a **secrets manager / HSM**, never in source control.

### Key Takeaways

- A **Merchant ID** (`merchant.com.example...`) is the root of your Apple Pay identity; reuse it across app and web.
- The **Payment Processing Certificate** encrypts/decrypts tokens; the **Merchant Identity Certificate** authenticates your server for web merchant validation.
- If your **PSP decrypts** tokens, upload the PSP-provided CSR so the PSP holds the private key.
- In-app needs the **Apple Pay entitlement** linked to your Merchant ID, not domain/identity setup.
- Plan **certificate rotation**; support multiple active certificates keyed by `publicKeyHash`.
