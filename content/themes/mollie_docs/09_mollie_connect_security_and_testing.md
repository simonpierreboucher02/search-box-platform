# Mollie
## 9. Mollie Connect (Platforms) & Security / Testing

If you build a **platform** or **marketplace** where many merchants accept
payments through your software, **Mollie Connect** lets you act on their behalf
and route/split funds. This chapter also covers security and testing, which are
especially important once you handle other people's money.

### What is Mollie Connect

**Mollie Connect** is a suite of tools for two models:

| Model | Description |
|-------|-------------|
| **Platforms (SaaS)** | Your software lets merchants accept payments through *their own* Mollie accounts, which you manage on their behalf. |
| **Marketplaces** | You collect a payment and **split** it between yourself and one or more connected sellers. |

Both are built on **OAuth**, so you make API calls on behalf of connected
organizations without ever handling their credentials.

### OAuth: connecting an account

1. Register an **OAuth application** in the Mollie Dashboard to get a
   `client_id` and `client_secret`, plus a redirect URI.
2. Send the merchant to Mollie's **authorize** endpoint with the **scopes** you
   need (for example `payments.read payments.write profiles.read`).
3. The merchant logs in and consents; Mollie redirects back with a `code`.
4. Exchange the `code` for an **access token** and a **refresh token**.

```bash
# Step 4: exchange the authorization code for tokens
curl -X POST https://api.mollie.com/oauth2/tokens \
  -u "client_id:client_secret" \
  -d "grant_type=authorization_code" \
  -d "code=auth_xxxxxxxx" \
  -d "redirect_uri=https://platform.example.com/oauth/callback"
```

```json
{
  "access_token": "access_Wwvu7egPcJLLJ9Kb7J632x8wJ2zMeJ",
  "refresh_token": "refresh_DJM23Hyz...",
  "token_type": "bearer",
  "expires_in": 3600,
  "scope": "payments.read payments.write"
}
```

Access tokens are **short-lived**; use the **refresh token** to obtain new ones:

```bash
curl -X POST https://api.mollie.com/oauth2/tokens \
  -u "client_id:client_secret" \
  -d "grant_type=refresh_token" \
  -d "refresh_token=refresh_DJM23Hyz..."
```

### Acting on behalf of a connected account

With an OAuth `access_token`, calls operate on the connected merchant. Because
the token is not bound to one profile or environment, you must specify:

- **`profileId`** — which of the merchant's profiles the payment belongs to.
- **`testmode`** — `true`/`false`, since OAuth tokens are environment-agnostic.

```bash
curl -X POST https://api.mollie.com/v2/payments \
  -H "Authorization: Bearer access_Wwvu7egPcJLLJ9Kb7J632x8wJ2zMeJ" \
  -H "Content-Type: application/json" \
  -d '{
    "profileId": "pfl_v9hTwCvYqw",
    "testmode": true,
    "amount": {"currency": "EUR", "value": "20.00"},
    "description": "Marketplace order #501",
    "redirectUrl": "https://platform.example.com/orders/501",
    "webhookUrl": "https://platform.example.com/webhooks/mollie"
  }'
```

### Splitting payments (marketplaces)

For marketplaces, add a **`routing`** array to the payment to split funds
between your platform and connected sellers. Each route has an `amount` and a
`destination` (the seller's organization id).

```bash
curl -X POST https://api.mollie.com/v2/payments \
  -H "Authorization: Bearer access_xxx" \
  -H "Content-Type: application/json" \
  -d '{
    "profileId": "pfl_v9hTwCvYqw",
    "amount": {"currency": "EUR", "value": "100.00"},
    "description": "Marketplace order #501",
    "redirectUrl": "https://platform.example.com/orders/501",
    "webhookUrl": "https://platform.example.com/webhooks/mollie",
    "routing": [
      {
        "amount": {"currency": "EUR", "value": "90.00"},
        "destination": {"type": "organization", "organizationId": "org_1234567"}
      }
    ]
  }'
```

The remaining `10.00` stays with the platform (your fee). Notes:

- Split Payments currently support **EUR and GBP**; routes are not converted
  across currencies (each route is in the payment's currency or the
  submerchant's, not mixed).
- You can also take an **application fee** so the platform's cut is clearly
  separated.

### Security

Handling money for others raises the security bar. Apply these consistently:

| Area | Practice |
|------|----------|
| **Key storage** | Keep API keys, `client_secret` and tokens in a secrets manager / env vars; never in code or the browser. |
| **Webhook trust** | Treat the webhook body's `id` as untrusted; always **fetch** the real status. Validate **signatures** on next-gen signed events. |
| **HTTPS only** | All endpoints (redirect and webhook URLs) must be HTTPS. |
| **Least privilege** | Request only the OAuth **scopes** you need. |
| **Token rotation** | Refresh access tokens; rotate/revoke compromised keys. |
| **SCA / 3-D Secure** | Rely on Mollie's hosted checkout for PSD2 compliance. |
| **Idempotency** | Make payment creation and webhook handling idempotent to avoid double charges/fulfilment. |
| **Logging** | Log payment ids, statuses and webhook receipts for reconciliation and audit — never log full card data or secrets. |

### Testing

Mollie's **test mode** is a complete sandbox. Test every path before going
live.

- **Use a `test_` key (or `testmode: true` with OAuth).** No real money moves.
- **Pick the outcome** on the test checkout: paid, failed, expired, etc., to
  drive each branch of your status handling.
- **Test the redirect and the webhook separately**: confirm fulfilment is
  triggered by the webhook even if the customer never returns.
- **Replay webhooks** with the same `id` to prove idempotency.
- **Exercise refunds, captures and chargebacks** in test mode.
- For Connect, run the **full OAuth flow** against a test merchant and verify
  `routing` splits in test mode.
- Use **ngrok / a tunnel** so Mollie can reach your local webhook over HTTPS.

```bash
# Smoke-test that an OAuth token + profile can list methods in test mode
curl "https://api.mollie.com/v2/methods?profileId=pfl_v9hTwCvYqw&testmode=true" \
  -H "Authorization: Bearer access_xxx"
```

### Key Takeaways

- **Mollie Connect** serves **Platforms** (manage merchants' accounts) and
  **Marketplaces** (split funds), both via **OAuth**.
- OAuth gives short-lived **access tokens** + **refresh tokens**; on-behalf
  calls require **`profileId`** and **`testmode`**.
- Split funds with a **`routing`** array (`destination.organizationId`);
  supported in **EUR/GBP**, no cross-currency conversion.
- Security essentials: **secrets management, HTTPS, least-privilege scopes,
  token rotation, idempotency, signed-webhook verification**.
- **Test mode** is full-featured: choose outcomes, test webhook vs redirect,
  replay for idempotency, and run the whole OAuth + routing flow before going
  live.
