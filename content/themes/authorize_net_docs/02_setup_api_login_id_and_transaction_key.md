# Authorize.net
## 2. Setup, API Login ID and Transaction Key

Before you can send a single request, you need credentials. This chapter covers creating a **sandbox account**, obtaining your **API Login ID**, **Transaction Key**, **Signature Key**, and **Public Client Key**, where each one is used, and how to keep them safe.

### Step 1: Create a Sandbox Account

Go to the developer sandbox sign-up page and register a free sandbox account. You do **not** need a real merchant account to get a sandbox.

```
https://developer.authorize.net/hello_world/sandbox.html
```

During sign-up you choose a sandbox processor (Card Not Present is the usual default). After registration you receive a **sandbox API Login ID** and **Transaction Key** by email and inside the Sandbox Merchant Interface.

### Step 2: Locate Your Credentials in the Merchant Interface

Log into the appropriate Merchant Interface:

| Environment | URL |
|-------------|-----|
| **Sandbox** | https://sandbox.authorize.net |
| **Production** | https://account.authorize.net |

Then navigate to **Account → Settings → Security Settings → API Credentials & Keys**.

### The Four Credentials Explained

| Credential | Used by | Secret? | Purpose |
|-----------|---------|---------|---------|
| **API Login ID** | All server requests | Semi-secret | Identifies your account in `merchantAuthentication`. |
| **Transaction Key** | All server requests | **Secret** | Authenticates server-to-server API calls. |
| **Signature Key** | Webhooks / hashing | **Secret** | HMAC-SHA512 verification of webhook payloads and response hashes. |
| **Public Client Key** | Accept.js (browser) | Public | Safe to expose in client-side JavaScript for tokenization. |

#### API Login ID

A short alphanumeric string identifying your gateway account. It appears in every API request inside `merchantAuthentication.name`. It is not a password, but treat it as semi-sensitive.

#### Transaction Key

A 16-character key that acts as the password for server-to-server API calls. When you generate a **new** Transaction Key the old one is disabled (with an optional grace period). It must **never** appear in client-side code. It goes in `merchantAuthentication.transactionKey`.

To generate one: **Security Settings → API Credentials & Keys → New Transaction Key**. You will be asked to verify your **Secret Answer**.

#### Signature Key

A long (128-character hex) key used to compute an **HMAC-SHA512** hash. Authorize.Net signs webhook notifications with it so you can verify they genuinely came from the gateway (Chapter 8). Generate it on the same API Credentials & Keys page.

#### Public Client Key

Designed specifically for **Accept.js** in the browser. Because tokenization happens client-side, this key is meant to be public — it cannot be used for server API calls. Generate it under **API Credentials & Keys → New Public Client Key**.

### Step 3: Confirm Your Endpoints

```
Sandbox transactional : https://apitest.authorize.net/xml/v1/request.api
Production transactional: https://api.authorize.net/xml/v1/request.api
```

The credentials and the endpoint **must match**. Sandbox credentials only work on the sandbox endpoint.

### Step 4: Verify Credentials with authenticateTestRequest

The cheapest way to confirm your API Login ID and Transaction Key work is the lightweight `authenticateTestRequest`, which performs no transaction:

```bash
curl -s https://apitest.authorize.net/xml/v1/request.api \
  -H "Content-Type: application/json" \
  -d '{
    "authenticateTestRequest": {
      "merchantAuthentication": {
        "name": "YOUR_API_LOGIN_ID",
        "transactionKey": "YOUR_TRANSACTION_KEY"
      }
    }
  }'
```

A successful response looks like:

```json
{
  "messages": {
    "resultCode": "Ok",
    "message": [
      { "code": "I00001", "text": "Successful." }
    ]
  }
}
```

If you instead see `E00007 User authentication failed`, the credentials or endpoint do not match.

> Note: JSON responses from Authorize.Net may begin with a **UTF-8 BOM** (`﻿`). Strip leading whitespace/BOM before parsing JSON, or many parsers will fail.

### Step 5: Store Credentials as Environment Variables

Never hard-code secrets. Load them from the environment or a secrets manager:

```bash
export AUTHNET_LOGIN_ID="YOUR_API_LOGIN_ID"
export AUTHNET_TRANSACTION_KEY="YOUR_TRANSACTION_KEY"
export AUTHNET_SIGNATURE_KEY="YOUR_SIGNATURE_KEY"
export AUTHNET_CLIENT_KEY="YOUR_PUBLIC_CLIENT_KEY"
export AUTHNET_ENV="sandbox"   # or "production"
```

Example of reading them in Node.js:

```javascript
const config = {
  loginId: process.env.AUTHNET_LOGIN_ID,
  transactionKey: process.env.AUTHNET_TRANSACTION_KEY,
  endpoint: process.env.AUTHNET_ENV === "production"
    ? "https://api.authorize.net/xml/v1/request.api"
    : "https://apitest.authorize.net/xml/v1/request.api",
};
```

### Installing an Official SDK (Optional)

If you prefer an SDK, install the official package for your language:

```bash
# PHP (Composer)
composer require authorizenet/authorizenet

# Python (pip)
pip install authorizenet

# Node.js (npm)
npm install authorizenet
```

### Credential Hygiene Checklist

- Keep the **Transaction Key** and **Signature Key** server-side only.
- Only the **Public Client Key** belongs in browser code.
- Rotate keys if you suspect compromise; rotation invalidates the previous key.
- Use separate credential sets for sandbox and production.
- Restrict who in your team can view the Merchant Interface security settings.

### Key Takeaways

- You need a **sandbox account** to start; no real merchant account required.
- **API Login ID + Transaction Key** authenticate server API calls; the **Signature Key** verifies webhooks; the **Public Client Key** powers Accept.js in the browser.
- Verify setup with the no-cost **`authenticateTestRequest`** before building anything.
- Credentials and endpoints must match the environment, and JSON responses may carry a **BOM** you must strip.
- Store all secrets in environment variables or a secrets manager — never in client code or version control.
