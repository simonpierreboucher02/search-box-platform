# Braintree
## 2. Setup, API Keys & Client Tokens

Before writing any payment code you need a Braintree account, a set of API credentials, and a working **server SDK** capable of generating **client tokens**. This chapter walks through account setup, where to find your keys, how to configure the gateway safely, and how to mint the client token that bootstraps every client-side integration.

### Creating a Sandbox Account

1. Sign up for a free **sandbox** account at the Braintree / PayPal developer portal.
2. Log in to the **sandbox Control Panel**.
3. Navigate to **Settings → API Keys, Tokenization Keys & Encryption Keys**.

Your sandbox account comes pre-provisioned so you can start building immediately, with no real money involved.

### The Four Credentials

The server SDK authenticates with four values. Treat the **private key** like a password.

| Credential | Where it lives | Secret? |
|------------|----------------|---------|
| **Merchant ID** | Identifies your account | No (but not public-facing) |
| **Public key** | Used with the private key by the server SDK | No |
| **Private key** | Authenticates server API calls | **Yes — keep secret** |
| **Tokenization key** | Optional client-only key, an alternative to client tokens for some flows | No |

> The **public key + private key** pair is used **only on your server**. Never ship the private key to a browser or mobile app.

### Installing the Server SDK

Braintree publishes official server SDKs for Node.js, Ruby, Python, PHP, Java, and .NET. Examples below use **Node.js** and **Ruby**.

```bash
# Node.js
npm install braintree

# Ruby
gem install braintree
```

### Configuring the Gateway

Store credentials in **environment variables**, not in source control.

**Node.js:**

```javascript
const braintree = require("braintree");

const gateway = new braintree.BraintreeGateway({
  environment: braintree.Environment.Sandbox,
  merchantId: process.env.BT_MERCHANT_ID,
  publicKey: process.env.BT_PUBLIC_KEY,
  privateKey: process.env.BT_PRIVATE_KEY,
});

module.exports = gateway;
```

**Ruby:**

```ruby
require "braintree"

Braintree::Configuration.environment = :sandbox
Braintree::Configuration.merchant_id = ENV["BT_MERCHANT_ID"]
Braintree::Configuration.public_key  = ENV["BT_PUBLIC_KEY"]
Braintree::Configuration.private_key = ENV["BT_PRIVATE_KEY"]
```

A sample `.env` file (never commit this):

```
BT_MERCHANT_ID=use_your_merchant_id
BT_PUBLIC_KEY=use_your_public_key
BT_PRIVATE_KEY=use_your_private_key
```

### What a Client Token Is

A **client token** is a signed, short-lived blob your **server generates** and passes to the **client SDK**. It contains all authorization and configuration the client needs to communicate with Braintree without ever seeing your private key. Each token should be generated fresh per page load / session — do not cache or reuse client tokens across users.

### Generating a Client Token

**Node.js (callback style):**

```javascript
gateway.clientToken.generate({}, (err, response) => {
  if (err) {
    return console.error(err);
  }
  const clientToken = response.clientToken;
  // send clientToken to the browser
});
```

**Node.js (promise / async-await):**

```javascript
app.get("/client_token", async (req, res) => {
  try {
    const response = await gateway.clientToken.generate({});
    res.json({ clientToken: response.clientToken });
  } catch (err) {
    res.status(500).json({ error: "Could not generate client token" });
  }
});
```

**Ruby:**

```ruby
get "/client_token" do
  content_type :json
  { client_token: Braintree::ClientToken.generate }.to_json
end
```

### Optional Client Token Parameters

You can scope a client token to a specific vaulted customer or configure verification behavior.

| Parameter | Purpose |
|-----------|---------|
| `customerId` | Returns the customer's saved payment methods to the client SDK. |
| `version` | Client token version (`1`, `2`, or `3`; default is `2`). |
| `merchantAccountId` | Use a specific merchant account (multi-currency setups). |
| `options.verifyCard` | Run card verification when vaulting via the client. |

```javascript
gateway.clientToken.generate({
  customerId: "a-customer-id",
  options: { verifyCard: true },
}, (err, response) => {
  const clientToken = response.clientToken;
});
```

### The Setup-to-Token Flow

```
Browser                       Your Server                  Braintree
  | GET /client_token ----------> |                            |
  |                               | clientToken.generate() --> |
  |                               | <----- signed token ------ |
  | <----- { clientToken } ------ |                            |
  | initialize client SDK         |                            |
```

### Tokenization Keys (Alternative)

A **tokenization key** is a static, client-safe key you can embed directly in client code to tokenize payment methods **without** a server round trip for a client token. It is convenient for simple, non-vaulting flows but **cannot** access saved customer data and offers less control. For most production apps, **prefer client tokens generated server-side**.

### Common Setup Mistakes

- **Hard-coding credentials** in client code or committing `.env` to git.
- **Reusing one client token** for all users (generate per session).
- **Mixing sandbox keys with the production environment** (or vice versa).
- Forgetting to set `environment` explicitly, defaulting to the wrong target.

### Key Takeaways

- A Braintree integration needs a **merchant ID**, **public key**, and **private key**; the private key is secret and **server-only**.
- Install an official **server SDK** and configure the gateway from **environment variables**.
- The server **generates a client token** with `clientToken.generate` and sends it to the client SDK for each session.
- Optional params like `customerId` and `options.verifyCard` tailor the token's behavior.
- **Tokenization keys** are a simpler, client-embeddable alternative but lack vault access; **client tokens are preferred** for production.
- Keep **sandbox** and **production** credentials strictly separated.
