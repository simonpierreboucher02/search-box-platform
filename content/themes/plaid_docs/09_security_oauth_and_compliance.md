# Plaid
## 9. Security, OAuth Bank Flows & Compliance

Plaid handles regulated financial data, so security is not optional polish — it is a launch requirement. This chapter covers protecting credentials and tokens, implementing the **OAuth** bank connection flow that many institutions now mandate, and meeting the compliance obligations around consent and data handling.

### Protecting Secrets & Tokens

The foundation of Plaid security is keeping three things out of the wrong hands: your **secret**, your users' **access_tokens**, and the **raw banking data** you retrieve.

| Asset | Rule |
|-------|------|
| `client_id` / `secret` | Server-side only. Store in a secrets manager or env vars — never in client code, mobile bundles, or git. |
| `access_token` | Encrypt at rest. Never send to the client. Keep out of logs and error reports. |
| `public_token` | Transient; exchange and discard. Never persist. |
| Account numbers / PII | Encrypt at rest; prefer **processor_tokens** so raw numbers never reach you. |

Practical controls:

- **Encrypt access_tokens** in the database with an application-layer key (e.g. AES-256-GCM via a KMS-managed key), not just disk encryption.
- **Scrub logs** — never log full tokens, account numbers, or request bodies containing PII.
- **Least privilege** — each service gets only the products and DB access it needs.
- **No shared secrets across environments** — never use Production tokens in staging, and rotate keys annually or immediately on suspected compromise.
- **Rotate compromised tokens** with `/item/access_token/invalidate` (chapter 4).

### The OAuth Bank Flow

A growing number of institutions — and most banks in the EU/UK under open-banking regulation — require **OAuth**: instead of typing credentials into Link, the user is redirected to their bank's own login page, authenticates there, and is redirected back to your app.

#### Redirect URIs

OAuth requires a registered, allow-listed **redirect_uri** (web) or **Android package name / iOS universal link**. Register it in the Dashboard, then pass it when creating the `link_token`:

```json
{
  "user": { "client_user_id": "user-internal-id-12345" },
  "client_name": "My Finance App",
  "products": ["transactions"],
  "country_codes": ["US"],
  "language": "en",
  "redirect_uri": "https://app.myapp.com/oauth-return"
}
```

The full URI must exactly match a value registered in the Dashboard, and it must be served over **HTTPS with a valid certificate** — Plaid rejects self-signed certificates in Production.

#### Handling the Redirect (Web)

When the bank redirects the user back to your `redirect_uri`, you re-initialize Link to resume the session, passing the original `link_token` and the current page URL:

```js
// On the OAuth return page
const handler = Plaid.create({
  token: savedLinkToken,                  // the SAME link_token used to start
  receivedRedirectUri: window.location.href,
  onSuccess: (public_token) => exchange(public_token),
});
handler.open();
```

Because the user leaves and returns, you must persist the `link_token` (e.g. in `localStorage` or your session) before redirecting so it is available on return.

#### Mobile OAuth

On mobile, OAuth uses universal links / app links rather than raw redirect URIs, and you should implement **PKCE**-style protections where applicable. Native SDKs handle most of this when you configure the redirect/return URI correctly and register your app identifiers in the Dashboard.

### Transport & Network Security

- **TLS everywhere.** All Plaid API calls and your webhook/redirect endpoints must use HTTPS with valid, non-self-signed certificates.
- **Verify webhooks** with the `Plaid-Verification` JWT (chapter 8) so attackers cannot forge events.
- **mTLS** (mutual TLS) is recommended for high-assurance server-to-server setups to prevent client impersonation.

### Consent & Compliance

Plaid operates under financial-data regulations (e.g. open-banking rules, GLBA, GDPR/CCPA depending on region). Your obligations include:

| Obligation | What it means |
|------------|---------------|
| **Explicit consent** | The user must understand and agree to what data you access. Plaid Link presents a consent pane; for IDV set `gave_consent: true`. |
| **Purpose limitation** | Only request products you actually use for a disclosed purpose. |
| **Data minimization** | Store the least data necessary; avoid hoarding raw transactions/PII you do not need. |
| **Right to disconnect** | Let users revoke access; call `/item/remove` and delete stored data promptly. |
| **Re-consent** | Honor `PENDING_EXPIRATION` webhooks by re-prompting before consent lapses. |
| **Retention limits** | Delete data when the user disconnects or per your retention policy. |

### Connected Accounts & Revocation

Plaid provides a user-facing privacy portal (my.plaid.com) where end users can see and revoke app connections. When a user revokes access there, you receive an Item error and should treat it like a disconnection: stop using the token and clean up data.

### Pre-Launch Security Review

Before Production access to OAuth institutions, Plaid requires you to complete a **security questionnaire** plus your **company** and **application** profiles in the Dashboard. Expect questions about encryption, access controls, and data retention. Treat this as a checklist for your own readiness, not just paperwork.

### Quick Security Checklist

- [ ] Secrets in a secrets manager; nothing sensitive in client code or git
- [ ] `access_token` encrypted at rest, never logged, never sent to client
- [ ] Webhook `Plaid-Verification` JWT validated on every Production webhook
- [ ] HTTPS with valid certs on all API, webhook, and redirect endpoints
- [ ] OAuth `redirect_uri` / app identifiers registered in the Dashboard
- [ ] Consent captured; `/item/remove` wired to user disconnect
- [ ] Key rotation policy (annual + on compromise) documented

### Key Takeaways

- Keep the **secret** server-side and **access_tokens** encrypted, unlogged, and off the client.
- Many institutions require **OAuth**: register an HTTPS `redirect_uri`, persist the `link_token` across the redirect, and resume Link with `receivedRedirectUri`.
- Enforce **TLS** everywhere and **verify webhooks**; consider mTLS for server-to-server.
- Meet compliance through explicit **consent**, **data minimization**, prompt **`/item/remove`** on disconnect, and honoring re-consent.
- Production OAuth access requires passing Plaid's **security questionnaire** and completing Dashboard profiles.
