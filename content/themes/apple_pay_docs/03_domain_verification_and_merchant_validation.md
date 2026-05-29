# Apple Pay
## 3. Domain Verification and Merchant Validation

This chapter covers the two web-only trust steps: the **one-time domain verification** that registers a website with your Merchant ID, and the **per-session merchant validation** that proves at runtime that a payment request comes from a legitimate merchant. (In-app integrations skip both.)

### Step 1: Domain Verification (One Time per Domain)

Before Safari will display the payment sheet for a domain, that exact domain must be **registered and verified** for your Merchant ID. Verification proves you control the domain by hosting a file Apple provides.

#### Hosting the Association File

1. In **Certificates, IDs & Profiles**, open your Merchant ID and add a domain under **Merchant Domains**.
2. Download the file named:

```
apple-developer-merchantid-domain-association
```

3. Host it (exact name, no extension) at the well-known path on the **HTTPS root** of the domain:

```
https://www.example.com/.well-known/apple-developer-merchantid-domain-association
```

4. Make sure it is served with `Content-Type: text/plain`, returns **HTTP 200**, has **no redirects**, and is reachable over a valid TLS certificate.
5. Back in the portal, click **Verify**. Apple downloads the file and checks the contents byte-for-byte.

Common pitfalls:

- The file is served from a CDN that strips the `.well-known` path or rewrites it.
- A SPA router intercepts `/.well-known/...` and returns `index.html`.
- HTTP→HTTPS or apex→www redirects break the exact-URL fetch.
- Each subdomain (`www`, `checkout`, `app`) must be **registered separately**.

Example Nginx rule to serve the file untouched:

```nginx
location = /.well-known/apple-developer-merchantid-domain-association {
    default_type text/plain;
    alias /var/www/well-known/apple-developer-merchantid-domain-association;
}
```

### Programmatic Domain Registration (Optional)

For platforms managing many merchant domains, Apple offers the **Apple Pay Web Merchant Registration API**, letting you register/unregister domains programmatically instead of using the portal. You still host the association file; the API triggers the verification. This is mostly relevant to PSPs and platforms.

### Step 2: Merchant Validation (Every Session)

When the payment sheet opens, the Apple Pay JS API fires `onvalidatemerchant`. You must obtain a short-lived **merchant session** from Apple and pass it back, all within the gesture-initiated session.

#### The Validation Flow

```
Browser: ApplePaySession.begin()
   -> fires onvalidatemerchant with event.validationURL
Browser -> YOUR server: POST /apple-pay/validate { validationURL }
YOUR server -> Apple (mutual TLS w/ Merchant Identity Cert):
   POST validationURL { merchantIdentifier, displayName, initiative, initiativeContext }
Apple -> YOUR server: opaque merchant session JSON
YOUR server -> Browser: merchant session JSON
Browser: session.completeMerchantValidation(merchantSession)
```

Critical rules:

- **Never call the validation URL from the browser.** It requires your Merchant Identity Certificate (a private credential).
- The returned merchant session is **single-use** and **expires after 5 minutes**.
- `initiative` is `"web"`; `initiativeContext` is the **fully-qualified domain name** showing the sheet (e.g. `www.example.com`) — it must be a verified domain.

#### Client Side

```javascript
session.onvalidatemerchant = async (event) => {
  try {
    const res = await fetch('/apple-pay/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ validationURL: event.validationURL })
    });
    const merchantSession = await res.json();
    session.completeMerchantValidation(merchantSession);
  } catch (err) {
    session.abort();
  }
};
```

#### Server Side (Node.js with mutual TLS)

```javascript
import https from 'node:https';
import fs from 'node:fs';
import fetch from 'node-fetch';

const merchantIdentityAgent = new https.Agent({
  cert: fs.readFileSync('/secrets/merchant_identity.pem'),
  key: fs.readFileSync('/secrets/merchant_identity.key'),
});

app.post('/apple-pay/validate', async (req, res) => {
  const { validationURL } = req.body;

  // Validate the host is one of Apple's known domains before calling it.
  if (!/^https:\/\/apple-pay-gateway[^.]*\.apple\.com\//.test(validationURL)) {
    return res.status(400).json({ error: 'Invalid validation URL' });
  }

  const appleRes = await fetch(validationURL, {
    method: 'POST',
    agent: merchantIdentityAgent,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      merchantIdentifier: 'merchant.com.example.store',
      displayName: 'Example Store',
      initiative: 'web',
      initiativeContext: 'www.example.com',
    }),
  });

  const merchantSession = await appleRes.json();
  res.json(merchantSession);
});
```

> Security note: Always **whitelist the validation URL host** (it should be an `apple.com` gateway) before your server makes the outbound request, to prevent SSRF where an attacker tricks your server into calling an arbitrary URL with your client certificate.

### How the Two Steps Relate

| Aspect | Domain Verification | Merchant Validation |
|--------|---------------------|---------------------|
| Frequency | Once per domain | Every payment session |
| Mechanism | Hosted file | Mutual-TLS server call |
| Credential | None (file proof) | Merchant Identity Certificate |
| Where | Apple Developer portal | Your server at runtime |
| Failure symptom | Button/sheet never appears | Sheet opens then aborts |

### Using a PSP for Validation

Most PSPs (Stripe, Braintree, Adyen) offer a **hosted merchant validation endpoint**, so you call the PSP instead of Apple directly and skip managing the identity certificate yourself. With Stripe, for example, registering your domain in the dashboard and using `stripe.js` handles validation transparently. Choose this if you want less cryptographic plumbing.

### Key Takeaways

- **Domain verification** is a one-time file at `/.well-known/apple-developer-merchantid-domain-association`, exact name, HTTPS 200, no redirects.
- Register **each subdomain separately**; SPA routers and CDNs frequently break the well-known path.
- **Merchant validation** runs on every session via `onvalidatemerchant`; obtain the merchant session **server-side** with the **Merchant Identity Certificate**.
- The merchant session is **single-use** and expires in **5 minutes**.
- **Whitelist the Apple validation host** server-side to prevent SSRF.
- A **PSP can handle validation** for you, removing identity-certificate management.
