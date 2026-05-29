# Keycloak
## 6. SAML & Identity Brokering (Social Login)

Keycloak acts both as an **Identity Provider (IdP)** for applications and as a **broker** that delegates authentication to external IdPs. This chapter covers using Keycloak as a **SAML 2.0** IdP, brokering external **SAML** and **OIDC** providers, and enabling **social login**.

### SAML 2.0 Overview

**SAML (Security Assertion Markup Language) 2.0** is an XML-based SSO standard still prevalent in enterprise and government applications. The actors are:

- **Service Provider (SP)**: the application requesting authentication.
- **Identity Provider (IdP)**: the authority that authenticates users and issues assertions.
- **Assertion**: a signed XML document carrying authentication and attribute statements.

Keycloak can be the IdP for SAML SPs, or an SP that brokers an external SAML IdP.

### Keycloak as a SAML Identity Provider

To let a SAML application use Keycloak, create a client with the `saml` protocol.

```bash
bin/kcadm.sh create clients -r acme \
  -s clientId=https://saml-app.example.com/sp \
  -s protocol=saml \
  -s 'redirectUris=["https://saml-app.example.com/saml/acs"]' \
  -s 'attributes."saml.assertion.signature"=true' \
  -s 'attributes."saml.client.signature"=false' \
  -s 'attributes."saml_name_id_format"=username' \
  -s 'attributes."saml_signature_algorithm"=RSA_SHA256'
```

The realm's SAML IdP metadata, which the SP imports, is published at:

```text
https://auth.example.com/realms/acme/protocol/saml/descriptor
```

#### SAML protocol mappers

SAML applications expect attributes in assertions. Add SAML protocol mappers to emit user attributes, roles, or group memberships. For example, a **role list mapper** emits the user's roles as a multi-valued SAML attribute, and a **user attribute mapper** maps a Keycloak attribute to a SAML attribute name.

### Identity Brokering

**Identity brokering** makes Keycloak an intermediary: the application trusts only Keycloak, while Keycloak delegates the actual authentication to one or more external IdPs. This decouples applications from the details (and churn) of upstream identity sources.

```text
App  --OIDC-->  Keycloak (broker)  --SAML/OIDC-->  External IdP (Okta, Azure AD, ...)
```

When a brokered login succeeds, Keycloak creates or links a local user (a **federated identity**) and issues its own tokens to the application, so downstream apps always see a consistent token format.

### Brokering an External SAML IdP

```bash
bin/kcadm.sh create identity-provider/instances -r acme \
  -s alias=corp-saml \
  -s providerId=saml \
  -s enabled=true \
  -s 'config.singleSignOnServiceUrl=https://idp.partner.com/sso' \
  -s 'config.entityId=https://auth.example.com/realms/acme' \
  -s 'config.nameIDPolicyFormat=urn:oasis:names:tc:SAML:2.0:nameid-format:persistent' \
  -s 'config.signatureAlgorithm=RSA_SHA256' \
  -s 'config.wantAssertionsSigned=true' \
  -s 'config.validateSignature=true'
```

Most external SAML IdPs publish a metadata XML descriptor; the Admin Console can **import** it from a URL or file to auto-populate the endpoints, entity ID, and signing certificate, which is far less error-prone than entering values by hand.

### Brokering an External OIDC IdP

```bash
bin/kcadm.sh create identity-provider/instances -r acme \
  -s alias=partner-oidc \
  -s providerId=oidc \
  -s enabled=true \
  -s 'config.clientId=keycloak-broker' \
  -s 'config.clientSecret=BROKER_SECRET' \
  -s 'config.authorizationUrl=https://idp.partner.com/oauth2/authorize' \
  -s 'config.tokenUrl=https://idp.partner.com/oauth2/token' \
  -s 'config.userInfoUrl=https://idp.partner.com/oauth2/userinfo' \
  -s 'config.defaultScope=openid profile email'
```

### Social Login

**Social providers** are pre-built brokered IdPs for consumer identity sources. Built-in providers include **Google, GitHub, GitLab, Microsoft, Facebook, LinkedIn, Bitbucket, Instagram, PayPal, Stack Overflow**, and more. You register an OAuth application with the provider, then supply the client ID and secret to Keycloak.

```bash
# Add Google as a social identity provider
bin/kcadm.sh create identity-provider/instances -r acme \
  -s alias=google \
  -s providerId=google \
  -s enabled=true \
  -s 'config.clientId=1234567890-abc.apps.googleusercontent.com' \
  -s 'config.clientSecret=GOOGLE_OAUTH_SECRET' \
  -s 'config.defaultScope=openid profile email'
```

The redirect/callback URL you register with the provider follows this pattern:

```text
https://auth.example.com/realms/acme/broker/google/endpoint
```

### Identity Provider Mappers

**IdP mappers** transform incoming external claims/assertions into the Keycloak user: importing attributes, assigning roles or groups, or setting the username/email. Common mapper types:

| Mapper | Purpose |
|--------|---------|
| **Attribute Importer** | Copy an external claim/attribute to a Keycloak attribute |
| **Hardcoded Role** | Grant a fixed role to all users from this IdP |
| **Username Template Importer** | Build the local username from external claims |
| **Advanced Claim to Role** | Assign roles based on claim values |

```bash
# Assign realm role "partner" to everyone arriving via corp-saml
bin/kcadm.sh create identity-provider/instances/corp-saml/mappers -r acme \
  -s name=partner-role \
  -s identityProviderAlias=corp-saml \
  -s identityProviderMapper=saml-role-idp-mapper \
  -s 'config.role=partner'
```

### Account Linking and First Login Flow

When a user authenticates through a broker for the first time, Keycloak runs the **First Login Flow** (by default `first broker login`). It can auto-create the local account, prompt to **link** to an existing account with the same email, or require profile review. Users with multiple linked providers can sign in to the same account through any of them.

### Key Takeaways

- Keycloak is both a **SAML 2.0 IdP** for applications and a **broker** for external SAML/OIDC providers.
- Expose realm SAML IdP metadata at `/realms/{realm}/protocol/saml/descriptor`; import external metadata to avoid manual errors.
- **Identity brokering** decouples apps from upstream IdPs — apps always receive Keycloak's own consistent tokens.
- **Social login** uses built-in brokered providers (Google, GitHub, Microsoft, etc.) configured with an OAuth client ID/secret.
- **IdP mappers** translate external claims into Keycloak attributes, roles, and groups.
- The **first broker login flow** governs auto-creation and **account linking** by email.
