# FusionAuth
## 7. Lambdas and Customization (Themes)

FusionAuth offers two primary extension mechanisms that run **inside** the platform:
**lambdas** (JavaScript that hooks into token and identity flows) and **themes** (FreeMarker
templates and CSS that control the hosted login look and feel). Together they let you shape
behavior and presentation without forking the product.

### Lambdas: In-Process JavaScript Hooks

A **lambda** is a JavaScript function FusionAuth runs at a specific point in a flow. Each
lambda **type** defines the function name and parameters you must implement. Common types:

| Lambda type | Function | Runs when |
|-------------|----------|-----------|
| **JWT Populate** | `populate(jwt, user, registration)` | Before an access/ID token is signed. |
| **Client Credentials JWT Populate** | `populate(jwt, entity, ...)` | Before a client-credentials token is signed. |
| **UserInfo Populate** | `populate(userInfo, user, registration, ...)` | When `/oauth2/userinfo` is called. |
| **External JWT Reconcile** | `reconcile(user, registration, jwt)` | Mapping a third-party JWT to a FusionAuth user. |
| **OpenID Connect Reconcile** | `reconcile(user, registration, jwt, ...)` | After OIDC login from another IdP. |
| **SAML Reconcile** | `reconcile(...)` | After SAML login. |
| **MFA** | (challenge logic) | Granular control over when MFA is required (recent versions). |

#### JWT Populate lambda

Add custom claims to a token before it is signed:

```javascript
// Type: JWT Populate
function populate(jwt, user, registration) {
  jwt.favoriteColor = user.data.favoriteColor;
  jwt.dept = registration.data.departmentName;
  jwt.tier = user.data.plan || 'free';
  console.debug('Added custom claims to the JSON web token');
}
```

`jwt` is the claims object that becomes the signed payload. `user` and `registration` give you
access to profile and app-specific data. Avoid putting secrets or very large data in tokens.

#### External JWT / OIDC Reconcile lambda

When a user logs in via an external IdP, copy incoming claims onto the FusionAuth user:

```javascript
// Type: External JWT Reconcile
function reconcile(user, registration, jwt) {
  user.firstName = jwt.first_name;
  user.lastName  = jwt.last_name;
  user.birthDate = jwt.birth_date;
  user.imageUrl  = jwt.image_url;

  user.data = user.data || {};
  user.data.email = jwt.email;

  registration.data = registration.data || {};
  registration.data.iss = jwt.iss;
}
```

For debugging what an IdP returns, dump the object to the event log:

```javascript
console.info(JSON.stringify(jwt, null, 2));
```

`console.debug/info/error` output appears in the FusionAuth **event log**, and you can enable
lambda debug per lambda.

#### Lambda Secrets

Recent versions add **Lambda Secrets**: secure storage for highly sensitive values (API keys,
app passwords) that a lambda can read at runtime without hardcoding them in the lambda source.
Reference them from within your lambda instead of embedding plaintext.

#### Managing lambdas via the API

```bash
curl -X POST http://localhost:9011/api/lambda \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "lambda": {
      "name": "Add custom claims",
      "type": "JWTPopulate",
      "engineType": "GraalJS",
      "debug": true,
      "body": "function populate(jwt, user, registration) { jwt.tier = user.data.plan || \"free\"; }"
    }
  }'
```

Then attach the lambda's `id` to the application's JWT configuration
(`jwtConfiguration.accessTokenPopulateLambda` / `idTokenPopulateLambda`).

### Themes: Customizing Hosted Login

A **theme** controls the appearance of all **hosted login pages** — login, registration, MFA,
password reset, email verification, device flow, and more. Themes combine:

- **FreeMarker templates** (`.ftl`) — the page markup and logic.
- **Stylesheet** — CSS for branding.
- **Messages** — localized text bundles.
- **Localized variants** for additional languages.

The main login template renders at `/oauth2/authorize` and drives all interactive OAuth2/OIDC
flows.

#### Simple vs Advanced themes

| Theme kind | Use it when |
|------------|-------------|
| **Simple theme** | You only need logo, colors, and basic CSS tweaks. Configured largely through the UI. |
| **Advanced theme** | You need full control over markup/structure via FreeMarker templates. |

#### Editing templates

Each page is a FreeMarker template with access to model variables. A minimal customization adds
your brand to the login page macro section. Example snippet inside a template:

```html
<#-- oauthAuthorize.ftl (excerpt) -->
<div class="brand">
  <img src="https://app.acme.com/logo.svg" alt="Acme" />
  <h1>Sign in to Acme Dashboard</h1>
</div>

<form action="${request.contextPath}/oauth2/authorize" method="POST">
  <input type="hidden" name="client_id" value="${client_id!''}"/>
  <#-- FusionAuth-provided fields and helpers render here -->
</form>
```

#### Themes via the API

```bash
curl -X POST http://localhost:9011/api/theme \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{
    "theme": {
      "name": "Acme Brand",
      "stylesheet": ".page-header { background:#0a3d62; }"
    }
  }'
```

Assign a theme to a **tenant** so its applications inherit it:

```bash
curl -X PATCH http://localhost:9011/api/tenant/${TENANT_ID} \
  -H "Authorization: ${FUSIONAUTH_API_KEY}" \
  -H "Content-Type: application/json" \
  -d '{ "tenant": { "themeId": "'"${THEME_ID}"'" } }'
```

#### Iframe and origins

Remember (chapter 4) that hosted pages send `X-Frame-Options: DENY`. If your theme is embedded,
register the embedding origin in the application's authorized origins.

### Best Practices for Extensions

- Keep lambdas **small and fast** — they run in the hot path of token issuance.
- Never hardcode secrets in lambda bodies; use **Lambda Secrets**.
- Store reusable themes and lambdas in version control and apply them with **Kickstart** or the
  API for reproducibility.
- Test theme changes across every page type (MFA, reset, error states), not just the login
  page.

### Key Takeaways

- **Lambdas** are typed JavaScript hooks; each type fixes the function name/parameters (e.g.
  `populate` for JWT Populate, `reconcile` for IdP reconcile).
- Use JWT Populate to add custom claims; use Reconcile lambdas to map external IdP claims onto
  FusionAuth users; the **MFA Lambda** gives granular challenge control.
- **Lambda Secrets** securely supply sensitive values to lambdas without hardcoding.
- **Themes** customize all hosted login pages via FreeMarker templates, CSS, and message
  bundles; the main page renders at `/oauth2/authorize`.
- Assign themes at the **tenant** level; manage both themes and lambdas through the API and
  version-control them.
- Keep lambdas lean (they run during token issuance) and test themes across every page type.
