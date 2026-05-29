# Plaid
## 2. Setup, API Keys & Environments

Before you can call any endpoint, you need a Plaid account, a set of API credentials, and a clear understanding of which **environment** you are targeting. This chapter walks through provisioning credentials, the differences between Sandbox and Production, and setting up a clean local development workflow.

### Creating an Account

Sign up at the Plaid Dashboard. New accounts automatically receive access to **Sandbox** (free, unlimited) and a limited **Production** key set. There is no separate paid tier required to start building — billing only begins when you make billable Production calls.

### API Credentials

Every request to Plaid is authenticated with two values found in the Dashboard under **Developers → Keys**:

| Credential | Purpose |
|------------|---------|
| **client_id** | Identifies your Plaid team. The same across all environments. |
| **secret** | A per-environment secret. There is a distinct secret for Sandbox and for Production. |

Both are sent in the JSON body of every request (not in headers):

```json
{
  "client_id": "5f9...e21",
  "secret": "sandbox-secret-value",
  "...": "other params"
}
```

> Treat the **secret** like a password. It must never appear in client-side code, mobile apps, version control, or logs.

### The Environments

As of 2026, Plaid operates **two** environments. (The older "Development" environment was retired; Sandbox now covers all pre-production testing.)

| Environment | Base URL | Purpose | Data |
|-------------|----------|---------|------|
| **Sandbox** | `https://sandbox.plaid.com` | Build and test with simulated banks and deterministic test credentials. Free and unlimited. | Fake but realistic |
| **Production** | `https://production.plaid.com` | Live data from real users and real institutions. Billed per product call. | Real |

You select the environment simply by changing the base URL and using the matching secret. The request bodies are otherwise identical.

### Sandbox Test Credentials

Sandbox uses fixed credentials so your tests are reproducible. The primary login works for most products:

| Field | Value |
|-------|-------|
| username | `user_good` |
| password | `pass_good` |
| 2FA code (if prompted) | `1234` |

Other special usernames simulate edge cases (e.g. accounts that require re-authentication, MFA variants, or error states). When using special credentials other than `user_good`, prefer the `/sandbox/public_token/create` flow or a non-OAuth institution such as **First Platypus Bank** (`ins_109508`).

### Skipping Link in Sandbox

In Sandbox you can create an Item programmatically without opening the Link UI, which is invaluable for automated tests:

```bash
curl -X POST https://sandbox.plaid.com/sandbox/public_token/create \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "institution_id": "ins_109508",
    "initial_products": ["transactions"]
  }'
```

The response contains a `public_token` you can immediately exchange for an `access_token` (see chapter 3).

### Choosing an SDK

Plaid maintains official server-side libraries. Install the one matching your stack:

```bash
# Node.js
npm install plaid

# Python
pip install plaid-python

# Ruby
gem install plaid
```

A minimal Node.js client configured for Sandbox:

```js
import { Configuration, PlaidApi, PlaidEnvironments } from 'plaid';

const config = new Configuration({
  basePath: PlaidEnvironments.sandbox, // or .production
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET,
    },
  },
});

export const plaidClient = new PlaidApi(config);
```

### Environment Variables

Keep credentials out of source control. A typical `.env` file:

```bash
PLAID_CLIENT_ID=5f9a...e21
PLAID_SECRET=sandbox-secret-value
PLAID_ENV=sandbox
PLAID_PRODUCTS=auth,transactions
PLAID_COUNTRY_CODES=US
```

Load them with a library such as `dotenv` and reference `process.env` — never hardcode.

### Going to Production

Sandbox access is automatic, but launching against real banks requires completing your **company profile**, **application profile**, and a **security questionnaire** in the Dashboard. Some OAuth institutions will not work until this review is approved. Plan for this lead time before launch (covered fully in chapter 10).

### Verifying Your Setup

A quick smoke test that exercises authentication without an Item:

```bash
curl -X POST https://sandbox.plaid.com/categories/get \
  -H 'Content-Type: application/json' \
  -d '{}'
```

If you get a JSON list of categories back, your network path to Plaid works. Then test with credentials using `/institutions/get` from chapter 1.

### Key Takeaways

- Authentication uses a **client_id** (shared) and a **secret** (per environment), sent in the request body.
- There are two environments: **Sandbox** (`sandbox.plaid.com`, free, fake data) and **Production** (`production.plaid.com`, billed, real data).
- Sandbox login is `user_good` / `pass_good`, 2FA `1234`; `/sandbox/public_token/create` lets you skip Link in tests.
- Use the official SDK and store all credentials in environment variables, never in client code or git.
- Production access requires completing Dashboard profiles and a security review before launch.
