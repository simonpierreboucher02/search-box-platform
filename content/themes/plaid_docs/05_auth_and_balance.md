# Plaid
## 5. Auth & Balance

**Auth** and **Balance** are the two products at the heart of money movement. Auth gives you the **account and routing numbers** needed to set up ACH transfers, while Balance gives you **real-time funds** so you can verify a user can actually cover a payment. This chapter shows how to retrieve both, how to combine them safely, and how to test them in Sandbox.

### Auth: Account & Routing Numbers

The `/auth/get` endpoint returns the bank account numbers required to debit or credit an account via ACH (US), EFT (Canada), BACS (UK), or SEPA (EU).

```bash
curl -X POST https://sandbox.plaid.com/auth/get \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "access_token": "access-sandbox-de3ce8ef..."
  }'
```

Response:

```json
{
  "accounts": [
    {
      "account_id": "BxBXxLj1m4HMXBm9WZZmCWVbPjX16EHwv99vp",
      "name": "Plaid Checking",
      "subtype": "checking",
      "balances": { "available": 100.0, "current": 110.0, "iso_currency_code": "USD" }
    }
  ],
  "numbers": {
    "ach": [
      {
        "account_id": "BxBXxLj1m4HMXBm9WZZmCWVbPjX16EHwv99vp",
        "account": "1111222233330000",
        "routing": "011401533",
        "wire_routing": "021000021"
      }
    ],
    "eft": [],
    "international": [],
    "bacs": []
  },
  "item": { "item_id": "M5eVJq..." },
  "request_id": "..."
}
```

Key fields under `numbers.ach`:

| Field | Meaning |
|-------|---------|
| `account` | The full account number for the deposit account. |
| `routing` | The ABA routing number for ACH. |
| `wire_routing` | The routing number for domestic wire transfers (may differ from ACH). |

The `numbers` object is keyed by network — `ach` for US, `eft` for Canada, `bacs` for the UK, `international` for IBAN-based regions.

### Node.js Example

```js
const resp = await plaidClient.authGet({ access_token: accessToken });
const ach = resp.data.numbers.ach[0];
console.log(`Routing: ${ach.routing}, Account: ${ach.account}`);
```

### Balance: Real-Time Funds

Most balance values returned by `/accounts/get` or product calls are **cached**. When you need an authoritative, up-to-the-second balance — for example, right before initiating a debit — call `/accounts/balance/get`, which forces a live fetch from the institution.

```bash
curl -X POST https://sandbox.plaid.com/accounts/balance/get \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_CLIENT_ID",
    "secret": "YOUR_SANDBOX_SECRET",
    "access_token": "access-sandbox-de3ce8ef...",
    "options": { "account_ids": ["BxBXxLj1m4HMXBm9WZZmCWVbPjX16EHwv99vp"] }
  }'
```

```json
{
  "accounts": [
    {
      "account_id": "BxBXxLj1m4HMXBm9WZZmCWVbPjX16EHwv99vp",
      "balances": {
        "available": 100.0,
        "current": 110.0,
        "limit": null,
        "iso_currency_code": "USD"
      }
    }
  ],
  "request_id": "..."
}
```

### available vs. current

Understanding the two balance fields prevents costly mistakes:

| Field | Meaning |
|-------|---------|
| `available` | Funds you can actually spend right now (accounts for pending transactions and holds). Use this for affordability checks. |
| `current` | The total posted balance, ignoring pending activity. |
| `limit` | For credit accounts, the credit limit. |

Always base a "can the user afford this?" decision on **`available`**, not `current`.

> Balance is a **real-time, billed** call (commonly $0.05–$0.15 per successful call, with volume discounts). Do not call it in a tight loop — fetch it at the moment of decision, then act.

### Combining Auth, Balance & Identity for Payments

A robust ACH onboarding flow chains three products to reduce risk:

1. **Auth** — get the account/routing numbers to set up the transfer.
2. **Identity** — confirm the account holder's name matches your user (chapter 7).
3. **Balance** — verify sufficient `available` funds just before debiting.

```js
async function preparePayment(accessToken, amount) {
  const auth = await plaidClient.authGet({ access_token: accessToken });
  const numbers = auth.data.numbers.ach[0];

  const bal = await plaidClient.accountsBalanceGet({
    access_token: accessToken,
    options: { account_ids: [numbers.account_id] },
  });
  const available = bal.data.accounts[0].balances.available;

  if (available < amount) {
    throw new Error('Insufficient funds');
  }
  return { routing: numbers.routing, account: numbers.account };
}
```

For higher-assurance risk scoring, Plaid offers **Signal**, which uses ML to predict the likelihood of an ACH return — often used alongside Auth and Balance.

### Testing in Sandbox

The default `user_good` Item exposes deterministic Auth numbers (routing `011401533`, account ending `0000`) and the balances shown above. To simulate insufficient funds or specific balances, use `/sandbox/public_token/create` with a custom user configuration, or adjust the `override_accounts` option when creating the Sandbox public token.

### Verifying Account Ownership Without Numbers

If you only need to **verify** ownership rather than initiate ACH yourself (e.g. you use a processor like Stripe or Dwolla), you typically pass a **processor_token** instead of the raw account number. Create one with `/processor/token/create` and hand it to your payment processor — the raw numbers never touch your servers.

### Key Takeaways

- **Auth** (`/auth/get`) returns account, routing, and wire-routing numbers keyed by network (`ach`, `eft`, `bacs`, `international`).
- **Balance** (`/accounts/balance/get`) forces a real-time, billed fetch; use it right before moving money.
- Decide affordability on **`available`**, never `current`.
- Chain **Auth + Identity + Balance** (and optionally Signal) for safer ACH flows.
- Use **processor_tokens** when a payment processor moves the money so raw account numbers stay off your servers.
