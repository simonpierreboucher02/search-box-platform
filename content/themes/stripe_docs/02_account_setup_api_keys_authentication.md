# Stripe
## 2. Account Setup, API Keys, and Authentication

Before writing integration code you need a Stripe account, a clear understanding of the **API key types**, and a secure strategy for storing and using credentials. This chapter covers account activation, the key model, restricted keys, the Stripe CLI, and authentication mechanics.

### Creating and Activating an Account

1. Sign up at the Stripe Dashboard and confirm your email.
2. You immediately get **test mode** access — no business details required.
3. To go live and receive payouts, **activate your account** by providing business details (legal entity, address, tax ID), a bank account for payouts, and identity verification of the account representative.

You can build a complete integration entirely in test mode before activation.

### The Two Core Key Types

Stripe issues two kinds of keys, in both a test and a live variant:

| Key | Prefix (test) | Prefix (live) | Where it runs | Sensitivity |
|-----|---------------|---------------|---------------|-------------|
| **Publishable key** | `pk_test_` | `pk_live_` | Browser / mobile client | Public — safe to expose |
| **Secret key** | `sk_test_` | `sk_live_` | Your server only | Secret — never expose |

- The **publishable key** identifies your account to Stripe.js / mobile SDKs and can only do safe client-side operations (such as confirming a PaymentIntent with its client secret).
- The **secret key** can do anything on your account. Treat it like a root password.

### Restricted API Keys (RAKs)

Stripe now recommends **restricted API keys** for most server-side use instead of the all-powerful secret key. A RAK (prefix `rk_test_` / `rk_live_`) grants exactly the permissions your integration needs — for example, read/write on Charges but no access to Connect or to your account balance. This limits blast radius if a key leaks.

You create RAKs in the Dashboard under Developers → API keys, choosing per-resource permissions (`None`, `Read`, or `Write`). If your account was created before mid-2026 you may not have any yet; creating and migrating to RAKs is a recommended hardening step.

### Authentication Mechanics

Stripe's API accepts the secret/restricted key two equivalent ways.

**HTTP Basic Auth** — key as the username, empty password:

```bash
curl https://api.stripe.com/v1/charges \
  -u "sk_test_REPLACE_WITH_YOUR_KEY:"
```

**Bearer token** — key in the `Authorization` header:

```bash
curl https://api.stripe.com/v1/charges \
  -H "Authorization: Bearer sk_test_REPLACE_WITH_YOUR_KEY"
```

The official SDKs handle this for you once you set the key.

### Configuring the SDKs

**Node.js:**

```js
const Stripe = require('stripe');
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2026-05-27', // pin a version explicitly
  maxNetworkRetries: 2,      // safe auto-retries with idempotency
});
```

**Python:**

```python
import stripe, os
stripe.api_key = os.environ["STRIPE_SECRET_KEY"]
stripe.api_version = "2026-05-27"
stripe.max_network_retries = 2
```

### Secret Management Best Practices

- **Never** commit keys to source control or embed them in client apps.
- Load keys from a **secrets vault** or environment variables (AWS Secrets Manager, GCP Secret Manager, Vault, Doppler, platform env vars).
- Use **separate keys per environment** (dev, staging, prod).
- **Rotate** keys if exposure is suspected — roll a new key, deploy, then revoke the old one. The Dashboard supports roll-with-expiry so you can phase out a key.
- Scope server keys to **RAKs** with least privilege.
- Restrict keys by IP allowlist where your infrastructure has stable egress IPs.

### The Stripe CLI

The **Stripe CLI** is essential for local development. It lets you:

- Authenticate with `stripe login` (browser-based pairing — no manual key copy).
- **Forward webhooks** to localhost: `stripe listen --forward-to localhost:4242/webhook`.
- **Trigger test events**: `stripe trigger payment_intent.succeeded`.
- Tail API request logs: `stripe logs tail`.
- Make raw API calls: `stripe customers create --email=test@example.com`.

```bash
# Install (macOS)
brew install stripe/stripe-cli/stripe

# Authenticate
stripe login

# Forward live-account test events to your local server
stripe listen --forward-to localhost:4242/webhook
```

The `stripe listen` command prints a **webhook signing secret** (`whsec_...`) you use to verify events locally (see Chapter 7).

### Organization and Account Headers

If you operate multiple Stripe accounts (common with Connect), you can act on a connected account by adding the **`Stripe-Account`** header:

```bash
curl https://api.stripe.com/v1/charges \
  -u "sk_test_...:" \
  -H "Stripe-Account: acct_1AbcDEfGhIjKlMnO"
```

### Key Takeaways

- Stripe issues a **publishable key** (client, public) and a **secret key** (server, private), each in test and live variants.
- Prefer **restricted API keys (RAKs)** with least-privilege permissions for server code.
- Authenticate via **HTTP Basic Auth** (key as username) or a **Bearer token**.
- Store keys in a **secrets vault / env vars**, never in code or client apps, and rotate on suspicion of leak.
- The **Stripe CLI** is the fastest path to local development, webhook forwarding, and event triggering.
- Use the **`Stripe-Account`** header to act on connected accounts.
