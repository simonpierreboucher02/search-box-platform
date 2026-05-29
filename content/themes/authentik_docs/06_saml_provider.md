# Authentik
## 6. SAML Provider

**SAML 2.0** remains the dominant SSO protocol for enterprise and legacy SaaS applications (Salesforce, AWS, GitLab, Zendesk, many on-prem tools). The authentik **SAML provider** turns authentik into a SAML **Identity Provider (IdP)** that issues signed assertions to **Service Providers (SPs)**. This chapter covers the SAML model, configuration, metadata exchange, attribute mappings, and a concrete integration.

### SAML in One Picture

```
   User's       (1) access            ┌──────────────┐
   browser ───────────────────────►   │ Service       │
              ◄─── (2) SAML AuthnRequest (redirect)    │ Provider (SP) │
   ┌──────────────┐                    └──────┬───────┘
   │  authentik    │  (3) login flow          │
   │  IdP          │  (4) signed Assertion ───┘ POST to ACS URL
   └──────────────┘
```

1. User hits the SP. 2. SP redirects the browser to authentik with a **SAML AuthnRequest**. 3. authentik runs the **authorization flow** (login + MFA). 4. authentik returns a **signed SAML assertion** to the SP's **ACS URL**, logging the user in.

This is **SP-initiated** SSO. authentik also supports **IdP-initiated** SSO, where the user starts from authentik's User Library and is sent straight to the SP.

### Core SAML Concepts

| Term | Meaning |
|------|---------|
| **IdP** | Identity Provider — authentik |
| **SP** | Service Provider — the application |
| **Entity ID / Issuer** | Unique identifier for IdP or SP |
| **ACS URL** | Assertion Consumer Service — where the SP receives assertions |
| **Assertion** | Signed XML statement about the user |
| **NameID** | The subject identifier in the assertion |
| **Metadata** | XML document describing endpoints, certs, entity IDs |
| **SLO** | Single Logout (SingleLogoutService) |

### Creating a SAML Provider

In the admin UI: **Applications → Providers → Create → SAML Provider**. Key settings:

| Setting | Description |
|---------|-------------|
| **Authorization flow** | Flow run before issuing the assertion |
| **ACS URL** | The SP's Assertion Consumer Service URL |
| **Issuer** | The IdP entity ID (often `authentik`) |
| **Service Provider Binding** | `Redirect` or `Post` |
| **Audience** | Expected SP audience restriction (entity ID) |
| **Signing Certificate** | Key pair used to sign assertions |
| **Verification Certificate** | SP cert used to verify signed AuthnRequests |
| **NameID Property Mapping** | How the NameID is derived |
| **Property Mappings** | Attributes sent in the assertion |
| **Assertion validity / Session valid** | Time windows in the assertion |

### Metadata Exchange

SAML configuration is exchanged via **metadata** XML. authentik exposes its IdP metadata so the SP can import it:

```
GET /api/v3/providers/saml/<provider_pk>/metadata/?download
```

Or from the admin UI, the provider page has a **Download metadata** / **Copy download URL** action. The IdP SSO endpoint is:

```
/application/saml/<application_slug>/sso/binding/redirect/
/application/saml/<application_slug>/sso/binding/post/
```

And the SLO endpoint:

```
/application/saml/<application_slug>/slo/binding/redirect/
```

To go the other way, authentik can **import SP metadata**: when creating the provider use **"Import SAML metadata"** to auto-fill the ACS URL, audience, and verification certificate from a file the SP supplies.

### SAML Property Mappings

The assertion's attributes are built from **SAML Property Mappings**. Create them under **Customization → Property Mappings → Create → SAML Property Mapping**. Each mapping defines a **SAML Attribute Name** (often a URN or friendly name) and an **Expression** returning its value.

```python
# SAML Attribute Name: http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress
return request.user.email
```

```python
# Send the user's groups as a multi-valued attribute named "groups"
return [group.name for group in request.user.ak_groups.all()]
```

```python
# A custom attribute from the user's stored attributes
return request.user.attributes.get("employee_id", "")
```

authentik ships default SAML mappings for common claims (email, name, username, UPN, groups) so most SPs work out of the box.

### NameID Configuration

The **NameID** identifies the subject. Common formats and how to map them:

| NameID Format | Typical value |
|---------------|---------------|
| `urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress` | User email |
| `urn:oasis:names:tc:SAML:2.0:nameid-format:persistent` | Stable opaque ID |
| `urn:oasis:names:tc:SAML:2.0:nameid-format:transient` | Per-session ID |
| `urn:oasis:names:tc:SAML:1.1:nameid-format:unspecified` | Username |

Choose the format the SP expects — mismatches are the most common cause of failed logins.

### Worked Example: Integrating GitLab as an SP

1. **Create the SAML provider** in authentik:
   - ACS URL: `https://gitlab.example.com/users/auth/saml/callback`
   - Audience / Issuer: `https://gitlab.example.com`
   - Signing certificate: select or generate a key pair.
2. **Create the application**, slug `gitlab`, linked to the provider.
3. **Download authentik's metadata** (or note the SSO URL and IdP certificate fingerprint).
4. **Configure GitLab** (`gitlab.rb`):

```ruby
gitlab_rails['omniauth_providers'] = [
  {
    name: 'saml',
    args: {
      assertion_consumer_service_url: 'https://gitlab.example.com/users/auth/saml/callback',
      idp_cert_fingerprint: 'AA:BB:CC:...',          # from authentik signing cert
      idp_sso_target_url: 'https://auth.example.com/application/saml/gitlab/sso/binding/redirect/',
      issuer: 'https://gitlab.example.com',
      name_identifier_format: 'urn:oasis:names:tc:SAML:1.1:nameid-format:emailAddress'
    },
    label: 'authentik'
  }
]
```

5. **Test SP-initiated login** from GitLab's sign-in page; authentik runs the flow and posts the assertion back.

### Signing and Verification

- **Signing**: authentik signs assertions (and optionally the whole response) with the configured **Signing Certificate**. SPs verify using the IdP's public certificate from metadata.
- **Request verification**: If the SP signs its AuthnRequests, upload the SP's certificate as the **Verification Certificate** so authentik can validate incoming requests and reject forgeries.
- Choose digest/signature algorithms (e.g., SHA-256) that match the SP's requirements.

### Single Logout (SLO)

authentik supports **SAML Single Logout** via the SLO binding endpoints. When configured, logging out of authentik (or the SP) can propagate logout to participating SPs, ending sessions across applications.

### Key Takeaways

- The SAML provider makes authentik a SAML **IdP** issuing **signed assertions** to **SPs**.
- Configuration centers on **ACS URL**, **Issuer/Audience**, **NameID format**, and a **Signing Certificate**.
- Exchange **metadata** both ways: download authentik's IdP metadata; import the SP's to auto-fill settings.
- **SAML Property Mappings** shape assertion attributes (email, groups, custom values) via expressions.
- Match the **NameID format** to the SP, and upload the SP's **Verification Certificate** to validate signed requests.
