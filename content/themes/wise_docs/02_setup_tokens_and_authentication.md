# Wise API
## 2. Setup, API Tokens & Authentication

Before you can call any money-moving endpoint you need an account, an environment, and
credentials. This file walks through registration, the two authentication models
(**personal API tokens** and **OAuth 2.0**), and how every request must be authorized.

### Step 1 — Create Sandbox & Production Accounts

Sandbox and Production are isolated. Sign up separately for each:

| Environment    | Sign-up / console                          |
|----------------|--------------------------------------------|
| **Sandbox**    | `https://sandbox.transferwise.tech`        |
| **Production** | `https://wise.com`                         |

The **Developer Hub** (in your account settings, under *API tokens* / *Developer*) is
where you create tokens, register OAuth clients, upload public keys for SCA/signing, and
manage webhook subscriptions.

### Step 2 — Choose an Authentication Model

Wise uses standard **OAuth 2.0** for authorization and adds advanced transport/message
security via **mTLS** and the **JOSE** framework. There are two practical paths:

- **Personal API token** — a long-lived bearer token tied to your own profile. Ideal
  when you are automating *your own* Wise account. Fastest to start.
- **OAuth 2.0** — for partners/enterprises building on behalf of end customers. Uses a
  registered client, authorization codes, and short-lived access + refresh tokens.

### Personal API Tokens

Generate a token in the Developer Hub. Pass it as a Bearer token on every request:

```bash
curl -X GET 'https://api.sandbox.transferwise.tech/v2/profiles' \
  -H 'Authorization: Bearer 8ca1cd2-1234-4a2e-9f01-aaaaaaaaaaaa'
```

A successful response lists the profiles your token can act on:

```json
[
  {
    "id": 12345678,
    "type": "PERSONAL",
    "fullName": "Jane Doe"
  },
  {
    "id": 87654321,
    "type": "BUSINESS",
    "fullName": "Acme Ltd"
  }
]
```

Note the `id` values — that is your `profileId`, required in many later calls.

### OAuth 2.0 (Partners & Enterprise)

For partner integrations you register a **client** in the Developer Hub and receive a
`client_id` and `client_secret`. The typical flows are:

- **Authorization Code** — to act on behalf of an end user. Redirect the user to Wise
  to grant consent, receive a `code`, then exchange it for tokens.
- **Client Credentials** — for app-level operations that are not user-specific (for
  example, application-level webhook management).

Exchange a client-credentials grant for an access token:

```bash
curl -X POST 'https://api.sandbox.transferwise.tech/oauth/token' \
  -u '<client_id>:<client_secret>' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d 'grant_type=client_credentials'
```

```json
{
  "access_token": "eyJhbGciOi...",
  "token_type": "bearer",
  "expires_in": 43199,
  "scope": "transfers"
}
```

Refresh an expiring user token:

```bash
curl -X POST 'https://api.sandbox.transferwise.tech/oauth/token' \
  -u '<client_id>:<client_secret>' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -d 'grant_type=refresh_token&refresh_token=<refresh_token>'
```

### Required Headers

| Header            | Purpose                                              |
|-------------------|------------------------------------------------------|
| `Authorization`   | `Bearer <token>` — always required                   |
| `Content-Type`    | `application/json` for POST/PUT bodies               |
| `X-Signature-SHA256` *(inbound)* | Sent **by Wise** on webhooks, you verify it |
| `x-2fa-approval`  | Used to clear an SCA challenge (see file 09)          |

### Storing Credentials Safely

Wise's own guidance is explicit, and it is non-negotiable for production:

- **Never** expose client credentials or tokens in client-side code, logs, or URLs.
- Store credentials and tokens in a **secrets manager**.
- **Encrypt refresh tokens at rest.**
- **Rotate** your client secret periodically via the Developer Hub.

### Quick Verification

Confirm your setup end-to-end by listing profiles, then fetching one:

```bash
# 1. List profiles
curl -s 'https://api.sandbox.transferwise.tech/v2/profiles' \
  -H 'Authorization: Bearer <TOKEN>'

# 2. Fetch a single profile by id
curl -s 'https://api.sandbox.transferwise.tech/v2/profiles/12345678' \
  -H 'Authorization: Bearer <TOKEN>'
```

If both return `200 OK`, your credentials and environment are correctly wired.

### Key Takeaways

- Sandbox and Production are **separate accounts** with separate credentials.
- Use a **personal API token** to automate your own account, or **OAuth 2.0** to build
  for end customers.
- Every request carries `Authorization: Bearer <token>`; JSON bodies need
  `Content-Type: application/json`.
- Client-credentials and refresh-token grants are issued at `POST /oauth/token`.
- Store secrets in a **secrets manager**, encrypt refresh tokens, and rotate the client
  secret — never log or embed tokens.
- Verify setup with `GET /v2/profiles` before building anything else.
