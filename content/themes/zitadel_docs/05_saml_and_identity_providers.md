# Zitadel
## 5. SAML & Identity Providers (Federation)

Zitadel plays two federation roles: it can act as a **SAML 2.0 / OIDC provider** to your applications, and it can act as a **service provider / relying party** that delegates login to **external identity providers (IdPs)** such as Google, GitHub, Okta, Microsoft Entra, or any generic OIDC/SAML/LDAP source. This chapter covers both directions.

### 5.1 Zitadel as a SAML 2.0 Identity Provider

When an application speaks SAML 2.0 (common with legacy enterprise software), create a **SAML application** in your project. Zitadel exposes a SAML metadata endpoint:

```bash
curl https://my-instance.zitadel.cloud/saml/v2/metadata
```

Create a SAML app by supplying the service provider's metadata (XML or URL):

```bash
curl -X POST \
  "https://my-instance.zitadel.cloud/management/v1/projects/$PROJECT_ID/apps/saml" \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-zitadel-orgid: $ORG_ID" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Legacy ERP",
    "metadataUrl": "https://erp.example.com/saml/metadata"
  }'
```

Zitadel handles the SAML **SSO** and **SLO** endpoints; the application (SP) consumes the assertion at its **ACS** URL. Key SAML endpoints:

| Endpoint | Path |
|----------|------|
| IdP metadata | `/saml/v2/metadata` |
| SSO (SP-initiated) | `/saml/v2/SSO` |
| Single Logout | `/saml/v2/SLO` |
| Certificate | `/saml/v2/certificate` |

### 5.2 External Identity Providers (Zitadel as Relying Party)

To let users **log in with a preferred provider**, configure an external IdP. Zitadel integrates IdPs via **OpenID Connect**, **OAuth 2.0**, **SAML 2.0**, **JWT**, and **LDAP**, plus convenience templates for popular social/enterprise providers.

| Template | Protocol |
|----------|----------|
| Google | OIDC |
| GitHub / GitHub Enterprise | OAuth 2.0 |
| GitLab | OIDC |
| Microsoft / Entra ID | OIDC |
| Apple | OIDC |
| Generic OIDC | OIDC |
| Generic OAuth 2.0 | OAuth 2.0 |
| Generic SAML 2.0 | SAML |
| LDAP | LDAP bind |

IdPs can be configured at the **instance** level (available to all orgs) or the **organization** level (tenant-specific) — a key feature for B2B, where each customer brings their own IdP.

### 5.3 Adding a Google IdP (OIDC)

```bash
curl -X POST https://my-instance.zitadel.cloud/v2/idps/google \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Google",
    "clientId": "xxxx.apps.googleusercontent.com",
    "clientSecret": "GOCSPX-xxxxxxxx",
    "scopes": ["openid", "profile", "email"],
    "isLinkingAllowed": true,
    "isCreationAllowed": true,
    "isAutoCreation": true,
    "isAutoUpdate": true
  }'
```

The provider's redirect/callback URL to register on Google's side follows the pattern:

```
https://my-instance.zitadel.cloud/ui/login/login/externalidp/callback
```

### 5.4 Adding a Generic SAML IdP (e.g. Okta)

```bash
curl -X POST https://my-instance.zitadel.cloud/v2/idps/saml \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Okta SAML",
    "metadataXml": "BASE64_ENCODED_IDP_METADATA",
    "binding": "SAML_BINDING_POST",
    "withSignedRequest": true,
    "isLinkingAllowed": true,
    "isAutoCreation": true
  }'
```

For SAML federation you exchange metadata both ways: register Zitadel's SP metadata with the external IdP (Okta/Auth0/Entra), and import the IdP's metadata into Zitadel as above.

### 5.5 Provisioning Behavior — JIT and Linking

External IdP configs control what happens after a successful external login:

| Flag | Meaning |
|------|---------|
| `isCreationAllowed` | A new Zitadel user may be created from the IdP |
| `isAutoCreation` | **Just-in-time (JIT)** create the user automatically |
| `isLinkingAllowed` | Allow linking the external identity to an existing user |
| `isAutoUpdate` | Sync profile attributes from the IdP on each login |

With JIT enabled, the first external login transparently creates a corresponding Zitadel user, so you do not pre-provision accounts.

### 5.6 Attribute Mapping & Actions

Map external claims/attributes to Zitadel user fields, and use **Actions** (chapter 9) to enrich or transform identities at login — for example, derive roles from a SAML group attribute or restrict sign-up to a verified email domain.

### 5.7 Login Policy & IdP Availability

The **login policy** (instance or org scoped) decides which authentication methods and IdPs are offered:

```bash
# Enable an instance-level IdP on the default login policy
curl -X POST \
  "https://my-instance.zitadel.cloud/admin/v1/policies/login/idps" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "idpId": "311222333444555666", "ownerType": "IDP_OWNER_TYPE_SYSTEM" }'
```

Org-scoped IdPs let each tenant offer its own corporate login while sharing the same Zitadel instance.

### 5.8 Choosing OIDC vs. SAML for Federation

- Prefer **OIDC/OAuth 2.0** for new integrations — simpler, JSON-based, mobile-friendly.
- Use **SAML 2.0** when the partner IdP only supports SAML, or for established enterprise SSO.
- Use **LDAP** to authenticate against an existing directory without a web SSO protocol.

### Key Takeaways

- Zitadel acts both as a **SAML/OIDC provider** to apps and as a **relying party** to external IdPs.
- External IdPs support **OIDC, OAuth 2.0, SAML 2.0, JWT, and LDAP**, configurable at **instance or org** level.
- **Org-level IdPs** let each B2B tenant bring its own corporate login under one instance.
- **JIT provisioning** (`isAutoCreation`) creates users on first external login; linking attaches identities to existing users.
- SAML federation requires a **two-way metadata exchange**; Zitadel exposes SP/IdP metadata endpoints.
- Use **Actions** for attribute mapping and login-time enrichment; the **login policy** controls which IdPs appear.
