# Square
## 2. Setup, Access Tokens, and OAuth

Before any API call succeeds you need a Square account, an **application** in the Developer Console, and the right **credentials**. This chapter covers project setup, the difference between personal access tokens and OAuth tokens, and how to implement the full OAuth authorization flow so your app can act on behalf of other sellers.

### Create a Developer Application

1. Sign in at the **Square Developer Console** (`developer.squareup.com`).
2. Create a new **application**. Each application has two credential sets: one for **Sandbox**, one for **Production**.
3. Note your **Application ID** (public, used by the Web Payments SDK) and your **access token** (secret, server-side only).

### Credential Types

| Credential | Visibility | Used for |
|------------|-----------|----------|
| **Application ID** | Public | Initializing the Web Payments SDK in the browser |
| **Access token** | Secret | Authenticating REST calls server-side |
| **OAuth client secret** | Secret | Exchanging authorization codes for tokens |
| **Webhook signature key** | Secret | Verifying inbound webhook authenticity |

The Sandbox access token from the console is perfect for single-account development. For multi-seller production apps you need **OAuth**.

### Personal Access Token vs OAuth

- A **personal access token** authorizes calls against *your own* Square account. Great for internal tools and getting started.
- **OAuth** lets *other sellers* grant your application scoped permission to their accounts. This is mandatory for marketplaces, SaaS, and any app listed on the App Marketplace.

### Environment Variables

Never hardcode secrets. A typical `.env`:

```bash
SQUARE_ENVIRONMENT=sandbox
SQUARE_ACCESS_TOKEN=EAAAxxxxxxxxxxxxxxxx
SQUARE_APPLICATION_ID=sandbox-sq0idb-xxxxxxxx
SQUARE_OAUTH_CLIENT_SECRET=sandbox-sq0csb-xxxxxxxx
SQUARE_WEBHOOK_SIGNATURE_KEY=xxxxxxxxxxxxxxxx
```

Initialize the Node SDK from these:

```js
import { SquareClient, SquareEnvironment } from "square";

const client = new SquareClient({
  token: process.env.SQUARE_ACCESS_TOKEN,
  environment:
    process.env.SQUARE_ENVIRONMENT === "production"
      ? SquareEnvironment.Production
      : SquareEnvironment.Sandbox,
});
```

### The OAuth Authorization Flow

Square implements standard **OAuth 2.0**. There are two flows:

- **Authorization Code flow** — for confidential (server-side) apps that can keep a client secret. Refresh tokens remain valid until revoked.
- **PKCE flow** — for public clients that cannot hold a secret. Refresh tokens are **single-use** and expire after **90 days**.

#### Step 1 — Redirect the seller to authorize

Build an authorization URL with the **scopes** you need. Include a random **state** value to prevent CSRF.

```text
https://connect.squareup.com/oauth2/authorize
  ?client_id=YOUR_APPLICATION_ID
  &scope=PAYMENTS_WRITE+PAYMENTS_READ+ORDERS_WRITE+MERCHANT_PROFILE_READ
  &session=false
  &state=82201dd8d83d23cc8a48caf52b
```

The seller logs in and approves. Square redirects back to your registered **redirect URL** with `?code=...&state=...`.

#### Step 2 — Exchange the code for tokens

```bash
curl https://connect.squareup.com/oauth2/token \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_APPLICATION_ID",
    "client_secret": "YOUR_OAUTH_CLIENT_SECRET",
    "code": "AUTHORIZATION_CODE",
    "grant_type": "authorization_code"
  }'
```

The response contains the credentials you store per seller:

```json
{
  "access_token": "EAAAE-xxxx",
  "token_type": "bearer",
  "expires_at": "2026-06-28T20:00:00Z",
  "merchant_id": "MERCHANT_ID",
  "refresh_token": "EQAAl-xxxx"
}
```

### Token Lifetimes

| Token | Lifetime |
|-------|----------|
| OAuth access token | **30 days** (except `short_lived` tokens) |
| Refresh token (code flow) | Valid until access is revoked |
| Refresh token (PKCE flow) | **Single-use**, expires after 90 days |

Square recommends **automatically renewing access tokens every 7 days or less** rather than waiting for expiry, so a transient failure never strands a seller.

### Refreshing an Access Token

```bash
curl https://connect.squareup.com/oauth2/token \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Content-Type: application/json' \
  -d '{
    "client_id": "YOUR_APPLICATION_ID",
    "client_secret": "YOUR_OAUTH_CLIENT_SECRET",
    "grant_type": "refresh_token",
    "refresh_token": "STORED_REFRESH_TOKEN"
  }'
```

Persist the **new** access token (and, for PKCE, the new refresh token) returned each time.

### Limiting Scope

You can mint a **reduced-permission** token from an existing one using the optional `scopes` field on the ObtainToken endpoint. This implements least privilege: a background worker that only reads payments can hold a `PAYMENTS_READ`-only token even though the original grant was broader.

### Common OAuth Scopes

| Scope | Grants |
|-------|--------|
| `MERCHANT_PROFILE_READ` | Read merchant and location data |
| `PAYMENTS_READ` / `PAYMENTS_WRITE` | Read / create payments and refunds |
| `ORDERS_READ` / `ORDERS_WRITE` | Read / create orders |
| `ITEMS_READ` / `ITEMS_WRITE` | Read / write catalog |
| `CUSTOMERS_READ` / `CUSTOMERS_WRITE` | Read / write customer profiles |
| `BANK_ACCOUNTS_READ` | Read linked bank accounts |

Request only the scopes you actually use; sellers see and approve the list.

### Revoking Tokens

When a seller uninstalls your app, revoke their token so it can never be misused:

```bash
curl https://connect.squareup.com/oauth2/revoke \
  -X POST \
  -H 'Square-Version: 2026-01-22' \
  -H 'Authorization: Client YOUR_OAUTH_CLIENT_SECRET' \
  -H 'Content-Type: application/json' \
  -d '{ "client_id": "YOUR_APPLICATION_ID", "merchant_id": "MERCHANT_ID" }'
```

Note the unusual `Authorization: Client ...` scheme used only by the revoke endpoint.

### Key Takeaways

- Each Developer Console **application** has separate Sandbox and Production credential sets.
- Use a **personal access token** for your own account; use **OAuth** to act on behalf of other sellers.
- The **Authorization Code flow** suits server apps; **PKCE** suits public clients with single-use, 90-day refresh tokens.
- OAuth access tokens last **30 days** — proactively refresh every **7 days or less**.
- Always pass a random `state`, request **least-privilege scopes**, store tokens per `merchant_id`, and **revoke** on uninstall.
