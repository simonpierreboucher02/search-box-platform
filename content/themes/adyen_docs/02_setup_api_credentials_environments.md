# Adyen
## 2. Setup, API Credentials, and Environments

Before writing any payment code you need an Adyen account, a configured merchant account, and the right credentials for both the test and live environments. This chapter walks through obtaining and securing **API keys**, **client keys**, the **live URL prefix**, and the credentials used to verify webhooks.

### Getting Started

1. Sign up for a **test account** at `https://www.adyen.com/signup`.
2. Adyen creates a **company account** and at least one **merchant account** (named like `YourCompanyECOM`).
3. Log in to the **Customer Area** (`https://ca-test.adyen.com` for test) to manage settings.
4. To go live, complete onboarding, sign the contract, and submit any required PCI/KYC documents.

### Credential Types

Adyen uses several distinct credentials. Confusing them is the most common setup mistake.

| Credential | Used by | Where it lives | Purpose |
|------------|---------|----------------|---------|
| **API key** (`X-API-Key`) | Your server | Backend only, never exposed | Authenticates server-side API calls. |
| **Client key** | Your frontend | Browser/app (public) | Authorizes the Web/Mobile SDK and is locked to allowed origins. |
| **HMAC key** | Your server | Backend only | Verifies the signature on incoming webhooks. |
| **Basic auth (username/password)** | Webhook receiver | Backend only | Optional credentials Adyen sends with each webhook. |
| **Live URL prefix** | Your server (live only) | Backend config | Required component of the live endpoint hostname. |

### Creating an API Key

In the Customer Area: **Developers > API credentials**. Use a **web service user** (prefixed `ws@`) for server-to-server calls. Generate the API key and store it in a secret manager. API keys are environment-specific: a test key never works in live.

The API key is sent as a request header:

```
X-API-Key: AQEyhmfxL...your_test_key...
Content-Type: application/json
```

### Configuring the Client Key and Allowed Origins

The **client key** is safe to expose in browser code, but it only works from origins you allow-list. In **Developers > API credentials > [your credential] > Client settings**, add each origin (for example, `https://www.example.com`). Requests from other origins are rejected, which prevents key theft from being usable.

### Environments and Endpoints

| Environment | Customer Area | Checkout API base URL |
|-------------|---------------|------------------------|
| **Test** | `https://ca-test.adyen.com` | `https://checkout-test.adyen.com/v72` |
| **Live** | `https://ca-live.adyen.com` | `https://[prefix]-checkout-live.adyenpayments.com/checkout/v72` |

The **live URL prefix** is found under **Developers > API URLs** in the live Customer Area. It looks like `1797a841fbb37ca7-AdyenDemo`. Construct your live base URL by inserting it as shown above.

### A First Authenticated Request

The simplest health check is `/paymentMethods`, which returns the methods configured for your merchant account.

```bash
curl https://checkout-test.adyen.com/v72/paymentMethods \
  -H "X-API-Key: YOUR_TEST_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "merchantAccount": "YourCompanyECOM",
    "amount": { "currency": "EUR", "value": 1000 },
    "countryCode": "NL"
  }'
```

A `200 OK` with a `paymentMethods` array confirms your key, merchant account, and environment are wired correctly.

### Official SDKs

Adyen maintains server SDKs that wrap the REST API and handle base URLs per environment.

| Language | Package |
|----------|---------|
| Node.js | `@adyen/api-library` |
| Java | `com.adyen:adyen-java-api-library` |
| Python | `Adyen` (PyPI) |
| PHP | `adyen/php-api-library` |
| .NET | `Adyen` (NuGet) |
| Ruby | `adyen-ruby-api-library` |
| Go | `github.com/adyen/adyen-go-api-library` |

Node.js example:

```js
import { Client, CheckoutAPI } from "@adyen/api-library";

const client = new Client({
  apiKey: process.env.ADYEN_API_KEY,
  environment: "TEST", // or "LIVE"
  liveEndpointUrlPrefix: process.env.ADYEN_LIVE_PREFIX, // LIVE only
});

const checkout = new CheckoutAPI(client);
```

### Secrets Management

- **Never** commit API or HMAC keys to source control.
- Store secrets in a vault (AWS Secrets Manager, GCP Secret Manager, HashiCorp Vault, environment variables injected at runtime).
- Use **separate credentials per environment** and ideally per service.
- Rotate keys periodically; the Customer Area lets you generate a new key and revoke the old one.
- Scope each web service user to only the roles it needs.

### Going Live Checklist

- Create live API credentials and a live client key.
- Add production origins to the live client key's allowed origins.
- Configure the live **HMAC key** and webhook endpoint.
- Insert the **live URL prefix** into your endpoint configuration.
- Submit any required **PCI DSS** documentation.
- Run a small live transaction and verify the webhook arrives and validates.

### Key Takeaways

- Adyen uses four distinct credentials: **API key** (server), **client key** (browser), **HMAC key** (webhooks), and optional **basic auth**.
- Credentials are **environment-specific**; test keys never work in live and vice versa.
- The **client key** is public but is locked to allow-listed **origins**.
- Live calls require the company-specific **live URL prefix** in the hostname.
- Verify setup with a `/paymentMethods` call before building further.
- Keep all server-side secrets out of source control and in a secrets manager.
