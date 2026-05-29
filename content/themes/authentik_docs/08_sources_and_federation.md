# Authentik
## 8. Sources and Federation (Social and LDAP)

Where **providers** let applications trust authentik, **sources** let authentik trust *upstream* identity systems. Sources bring users **into** authentik: from social logins (Google, GitHub), enterprise directories (Active Directory via LDAP), and other identity providers (OAuth/SAML/SCIM/Kerberos). This chapter covers the source model, social federation, LDAP directory sync, and how sources plug into flows.

### What a Source Does

A **Source** connects authentik to an external user directory or identity provider. Depending on the type, a source can:

- Let users **log in with an upstream account** (social/federated login).
- **Synchronize users and groups** from a directory into authentik (LDAP/SCIM).
- **Map upstream attributes** into authentik user fields via property mappings.
- **Link** an upstream identity to an existing authentik user, or **enroll** a new one.

### Source Categories

authentik groups sources by protocol and purpose:

| Category | Examples | Direction |
|----------|----------|-----------|
| **Protocols** | OAuth, SAML, LDAP, SCIM, Kerberos | Inbound login / sync |
| **Directory sync** | Active Directory, FreeIPA (over LDAP) | Inbound sync |
| **Social logins** | Google, GitHub, Apple, Discord, Twitch, Microsoft, GitLab, and many more | Inbound login |

### Social and Federated Login (OAuth/SAML Sources)

A **social login** is an OAuth source pointed at a well-known provider. authentik ships presets for dozens of providers; you supply the **Consumer Key (Client ID)** and **Consumer Secret (Client Secret)** from the provider's developer console.

#### Creating a Google OAuth source

1. In Google Cloud Console, create an **OAuth 2.0 Client ID** and add the callback URL:
   `https://auth.example.com/source/oauth/callback/google/`
   (the trailing `google` is the source **slug**).
2. In authentik: **Directory → Federation & Social login → Create → Google OAuth Source**.
3. Fill in **Consumer key/secret**, choose the **enrollment** and **authentication** flows, and attach **property mappings**.
4. The source now appears as a button on the **Identification stage** of your login flow.

| Setting | Purpose |
|---------|---------|
| **Slug** | Used in the callback URL |
| **Consumer key/secret** | Provider OAuth credentials |
| **Authentication flow** | Flow used when a known user logs in |
| **Enrollment flow** | Flow used to create a new user on first login |
| **User matching mode** | How upstream identities map to local users |

#### User matching modes

When a user returns from a source, authentik decides how to link them:

| Mode | Behavior |
|------|----------|
| **Link on identifier** | Match an existing source connection |
| **Link on email** | Match a local user by email (convenient, but trust the source's email) |
| **Link on username** | Match by username |
| **Deny** | Never auto-link; require manual linking |

> **Security note:** "Link on email" should only be used with sources whose email verification you trust, to avoid account-takeover via unverified addresses.

### Exposing Sources in the Login Flow

Sources surface to users through the **Identification stage**. In the stage's settings, add the sources you want shown; they render as login buttons ("Sign in with Google"). The **Source stage** can also be embedded directly in a flow to force authentication through a specific source.

### LDAP Source (Directory Synchronization)

An **LDAP source** connects authentik to a directory such as **Active Directory** or **FreeIPA**, periodically **importing users and groups**. Unlike a social source (which links on login), an LDAP source runs a **background sync task** (executed by the worker).

#### Creating an LDAP source

**Directory → Federation & Social login → Create → LDAP Source**:

| Setting | Example |
|---------|---------|
| **Server URI** | `ldaps://dc01.corp.example.com` |
| **Bind CN** | `cn=svc-authentik,ou=ServiceAccounts,dc=corp,dc=example,dc=com` |
| **Bind Password** | (service account password) |
| **Base DN** | `dc=corp,dc=example,dc=com` |
| **User object filter** | `(objectClass=user)` (AD) / `(objectClass=person)` |
| **Group object filter** | `(objectClass=group)` |
| **User/Group property mappings** | Map directory attributes to authentik fields |
| **Sync users / groups** | Toggle each |
| **Sync parent group** | Place imported groups under a parent |

authentik provides **default LDAP property mappings** for Active Directory and OpenLDAP (mapping `sAMAccountName`, `mail`, `memberOf`, etc.). The sync runs on a schedule; you can also trigger it manually from the source page and watch the **sync status / log**.

#### Authentication against LDAP

After sync, users authenticate with their **directory password** because authentik binds to the LDAP server to verify credentials at login time (it does not store the directory password). Disabled accounts in the directory are deactivated in authentik on the next sync.

### SCIM Source (Inbound Provisioning)

A **SCIM source** lets an external system **push** users and groups into authentik using the SCIM 2.0 standard — the inverse of the SCIM *provider* (which pushes from authentik outward). Useful when an upstream IdP or HR system is the authoritative source of identities.

### Kerberos Source

The **Kerberos source** enables authentication against a Kerberos realm (e.g., MIT Kerberos, AD) and supports **SPNEGO** for seamless desktop SSO on domain-joined machines, plus syncing principals as users.

### Source Property Mappings

All source types support **property mappings** that transform incoming data into authentik user/group fields. Create them under **Customization → Property Mappings**.

```python
# OAuth Source property mapping: derive username from upstream profile
return {
    "username": info.get("preferred_username") or info.get("email"),
    "name": info.get("name", ""),
    "email": info.get("email", ""),
    "attributes": {
        "upstream_sub": info.get("sub"),
    },
}
```

```python
# LDAP source mapping: copy the department attribute
return ldap.get("department", [b""])[0].decode("utf-8")
```

LDAP and SCIM sources additionally have **built-in mechanisms to import groups**, keeping authentik group membership in sync with the directory.

### Federation Patterns

| Pattern | Source type | Notes |
|---------|-------------|-------|
| "Sign in with Google/GitHub" | OAuth source | Quick social onboarding |
| Corporate AD login + sync | LDAP source | Authoritative directory |
| Federate another IdP (Okta, Entra) | OAuth/SAML source | authentik as a broker |
| HR system pushes employees | SCIM source | Inbound provisioning |
| Desktop SSO on domain machines | Kerberos source | SPNEGO |

A common advanced setup uses authentik as an **identity broker**: upstream IdPs feed in via sources, while downstream apps consume via providers — centralizing policy and MFA in one place.

### Key Takeaways

- **Sources** bring users **into** authentik; **providers** let apps **trust** authentik.
- **OAuth/SAML sources** power social and federated login; configure the **callback URL with the source slug** and pick **enrollment/authentication** flows.
- Set **user matching mode** carefully — "link on email" requires a trusted, verified email source.
- **LDAP sources** sync users/groups from **AD/FreeIPA** on a schedule via the worker and authenticate against the directory at login.
- **SCIM** (inbound) and **Kerberos** sources extend federation to provisioning systems and domain-joined desktops; **property mappings** shape all imported data.
