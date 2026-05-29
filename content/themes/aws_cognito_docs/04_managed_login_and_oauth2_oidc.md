# AWS Cognito
## 4. Managed Login and OAuth2 / OIDC

Instead of building your own sign-in screens and calling the `cognito-idp` API directly (document 03), you can delegate the entire user-interactive flow to Cognito's hosted sign-in experience. This document covers **managed login**, the **classic hosted UI**, and the **OAuth 2.0 / OpenID Connect** endpoints that power them.

### Managed Login vs. Classic Hosted UI

Cognito offers two generations of AWS-hosted sign-in pages, selected per user-pool domain via the **managed login version**.

| Feature | Classic Hosted UI (v1) | Managed Login (v2) |
|---------|------------------------|--------------------|
| Responsive design | Limited | Yes, mobile-first |
| Visual/no-code branding editor | No (CSS + logo only) | Yes (branding designer) |
| Passwordless (email/SMS OTP) | No | Yes |
| Passkeys (WebAuthn) | No | Yes |
| Threat protection support | Partial | Full |
| AWS WAF + CAPTCHA | Limited | Yes |
| TLS requirement | TLS 1.2 not required (prefix) | **TLS 1.2 required** |
| Social + SAML/OIDC federation | Yes | Yes |

**Managed login** is the recommended choice for new projects. Both are exposed through the same OAuth/OIDC endpoints; the version only changes the UI rendering and feature set.

### The Cognito User Pool as an OIDC Provider

A user pool acts as an **OpenID Connect Identity Provider (IdP)** and **OAuth 2.0 authorization server**. It routes requests, issues JWTs, and serves user attributes. Discovery is standards-compliant:

```
https://cognito-idp.<region>.amazonaws.com/<userPoolId>/.well-known/openid-configuration
```

This document lists the live endpoints. With a domain attached, the user-facing endpoints live under your domain:

```
https://<your-domain>.auth.<region>.amazoncognito.com/oauth2/authorize
https://<your-domain>.auth.<region>.amazoncognito.com/oauth2/token
https://<your-domain>.auth.<region>.amazoncognito.com/oauth2/userInfo
https://<your-domain>.auth.<region>.amazoncognito.com/oauth2/revoke
https://<your-domain>.auth.<region>.amazoncognito.com/logout
```

### Supported OAuth 2.0 Flows

| Flow | `allowed_oauth_flows` value | Use case |
|------|-----------------------------|----------|
| **Authorization Code** (+ PKCE) | `code` | SPAs, mobile, web apps — **recommended** |
| **Implicit** | `implicit` | Legacy; avoid (tokens in URL) |
| **Client Credentials** | `client_credentials` | Machine-to-machine, no user |

The **Authorization Code Grant with PKCE** is the secure default for any app that involves a user.

### Authorization Code Flow with PKCE (Step by Step)

1. The app generates a `code_verifier` (random string) and a `code_challenge = BASE64URL(SHA256(code_verifier))`.
2. The app redirects the browser to `/oauth2/authorize`:

```
GET https://acme-app.auth.us-east-1.amazoncognito.com/oauth2/authorize?
  response_type=code&
  client_id=1example23456789&
  redirect_uri=https://app.example.com/callback&
  scope=openid+email+profile&
  state=xyz123&
  code_challenge=E9Melhoa...&
  code_challenge_method=S256
```

3. The user authenticates via managed login. Cognito redirects back to `redirect_uri` with `?code=AUTH_CODE&state=xyz123`.
4. The app exchanges the code for tokens at `/oauth2/token`:

```bash
curl -X POST \
  https://acme-app.auth.us-east-1.amazoncognito.com/oauth2/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=authorization_code" \
  -d "client_id=1example23456789" \
  -d "code=AUTH_CODE" \
  -d "redirect_uri=https://app.example.com/callback" \
  -d "code_verifier=ORIGINAL_VERIFIER"
```

Response:

```json
{
  "id_token": "eyJraWQiOi...",
  "access_token": "eyJraWQiOi...",
  "refresh_token": "eyJjdHkiOi...",
  "expires_in": 3600,
  "token_type": "Bearer"
}
```

> For **confidential clients** with a secret, send the client credentials via HTTP Basic auth (`Authorization: Basic base64(client_id:client_secret)`) instead of relying on PKCE alone.

### Client Credentials Flow (Machine-to-Machine)

For service-to-service auth with no human, define a **resource server** with custom scopes, then request a token with no user involved:

```bash
# Define a resource server with scopes
aws cognito-idp create-resource-server \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --identifier "https://api.acme.com" \
  --name "Acme API" \
  --scopes ScopeName=read,ScopeDescription="Read access" \
           ScopeName=write,ScopeDescription="Write access"
```

```bash
curl -X POST \
  https://acme-app.auth.us-east-1.amazoncognito.com/oauth2/token \
  -H "Authorization: Basic $(printf '%s' 'CLIENT_ID:CLIENT_SECRET' | base64)" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials" \
  -d "scope=https://api.acme.com/read"
```

This returns only an **access token** (no ID or refresh token — there is no user).

### Federation: Social and Enterprise IdPs

Managed login can show "Sign in with Google / Apple / SAML" buttons. Configure each provider, then list it on the app client.

```bash
# Add Google as a social IdP
aws cognito-idp create-identity-provider \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --provider-name Google \
  --provider-type Google \
  --provider-details client_id=GOOGLE_CLIENT_ID,client_secret=GOOGLE_SECRET,authorize_scopes="openid email profile" \
  --attribute-mapping email=email,name=name
```

```bash
# Allow the app client to use both Cognito and Google
aws cognito-idp update-user-pool-client \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --client-id 1example23456789 \
  --supported-identity-providers COGNITO Google
```

You can also pre-select a provider with `&identity_provider=Google` on the authorize URL to skip the chooser. **SAML 2.0** and generic **OIDC** providers are configured the same way with `--provider-type SAML` or `OIDC`.

### Single Sign-On (SSO)

Managed login supports **SSO across multiple app clients on the same domain** using a browser **session cookie**. Once a user signs in to one app, other apps redirecting to `/oauth2/authorize` on the same Cognito domain get a code without re-prompting.

### Sign-Out

Use the `/logout` endpoint to clear the Cognito session cookie:

```
GET https://acme-app.auth.us-east-1.amazoncognito.com/logout?
  client_id=1example23456789&
  logout_uri=https://app.example.com/signed-out
```

The `logout_uri` (or `redirect_uri` + `response_type`) must be in the app client's configured **sign-out URLs**.

### Customizing Managed Login Branding (CLI)

```bash
aws cognito-idp create-managed-login-branding \
  --user-pool-id us-east-1_aB3cD4eF5 \
  --client-id 1example23456789 \
  --use-cognito-provided-values
```

You then refine colors, logos, and components in the console's visual **branding designer**, or via `settings`/`assets` parameters.

### Key Takeaways

- **Managed login (v2)** is the modern hosted experience; the **classic hosted UI (v1)** is still supported but lacks passkeys, passwordless, and full threat protection.
- A user pool is a full **OIDC provider / OAuth 2.0 authorization server** with standard discovery, `/oauth2/authorize`, `/oauth2/token`, `/oauth2/userInfo`, and `/logout` endpoints.
- Use **Authorization Code + PKCE** for user-facing apps; **client credentials** with a resource server for machine-to-machine; avoid the **implicit** flow.
- **Federation** with Google/Apple/SAML/OIDC is added with `create-identity-provider` and listed on the app client.
- Managed login enables **SSO** across app clients on the same domain via a session cookie.
- Managed login requires **TLS 1.2** and unlocks **WAF**, **CAPTCHA**, and **threat protection**.
