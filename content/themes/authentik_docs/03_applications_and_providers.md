# Authentik
## 3. Core Concepts: Applications and Providers

In authentik, **Applications** and **Providers** are the pair of objects that connect a real-world service to the identity platform. Almost every integration starts here. This chapter explains the distinction, how they relate to flows and policies, and how to model access control around them.

### The Provider / Application Distinction

The single most important concept to internalize:

- A **Provider** is the *protocol-level* object. It answers **"how does this service authenticate against authentik?"** — OAuth2/OIDC, SAML, Proxy, LDAP, RADIUS, or SCIM. The provider holds protocol settings: client IDs, redirect URIs, signing keys, scope mappings, ACS URLs, and so on.
- An **Application** is the *user-facing* object. It answers **"who can use this service, and how is it presented?"** — the name, icon, launch URL shown in the **User Library**, the **authorization flow**, and the **access policies**.

```
   Application  ───────────►  Provider  ───────────►  External service
   (name, icon,              (OAuth2 / SAML /         (Grafana, GitLab,
    policies, slug)           Proxy / LDAP / ...)      Nextcloud, ...)
```

The relationship is **one application to one provider**. You generally create the provider first, then create the application that wraps it.

### Why Two Objects Instead of One

Separating the two lets authentik keep **access control uniform** across every protocol. Whether a service speaks OAuth2 or SAML, you attach the same kind of **policy bindings** to its Application. The Provider stays focused purely on protocol mechanics. This means you can change protocols (e.g., migrate an app from SAML to OIDC) without rewriting your access rules.

### Provider Types Overview

| Provider | Protocol | Typical use | Needs outpost? |
|----------|----------|-------------|----------------|
| **OAuth2/OIDC** | OAuth 2.0 / OpenID Connect | Modern web/mobile apps, APIs | No |
| **SAML** | SAML 2.0 | Enterprise/legacy SaaS | No |
| **Proxy** | Forward auth / HTTP | Apps with no native SSO | Yes |
| **LDAP** | LDAP | Apps that only speak LDAP | Yes |
| **RADIUS** | RADIUS | VPNs, network gear | Yes |
| **SCIM** | SCIM 2.0 | Outbound user provisioning | No |

Chapters 5–8 cover each provider in depth. This chapter focuses on the **application object** itself.

### Creating an Application

In the admin interface, go to **Applications → Applications → Create**, or use the **Create with provider** wizard which creates both objects together.

Key fields on an Application:

| Field | Purpose |
|-------|---------|
| **Name** | Display name in the User Library |
| **Slug** | URL-safe identifier used in provider endpoints |
| **Provider** | The single linked provider |
| **Backchannel providers** | Additional providers (e.g., SCIM, RAC) for the same app |
| **Launch URL** | Where the "open" tile links to (use `blank://blank` to hide) |
| **Icon** | Displayed tile image |
| **Publisher / Description** | Metadata shown to users |
| **Policy engine mode** | `any` (one policy passes) or `all` (every policy passes) |

#### Backchannel providers

A single application can have one primary provider plus **backchannel providers**. This is how, for example, an app authenticated via SAML can also be **provisioned** via a SCIM provider, or granted **Remote Access Control (RAC)** — all under one application object with one set of access policies.

### Access Control with Policy Bindings

Access to an application is controlled by **policy bindings** on the application's **Policy / Group / User Bindings** tab. You can bind:

- A **Policy** (an expression or built-in rule),
- A **Group** (only members may access), or
- A **User** (a specific individual).

The **policy engine mode** determines combination logic:

- `any` — access is granted if **at least one** binding passes (logical OR).
- `all` — access requires **every** binding to pass (logical AND).

#### Example: restrict to a group

1. Create a group `grafana-users`.
2. Open the Grafana application → **Bindings** → **Bind existing Group**.
3. Select `grafana-users`.

Now only members of `grafana-users` see Grafana in their library and can authenticate to it. Users without access receive an "access denied" response from the flow.

#### Example: an expression policy binding

Bind a **policy** with an expression to enforce conditions like office IP ranges:

```python
# Expression policy bound to the application
from ipaddress import ip_address, ip_network

client_ip = ip_address(request.context["asn"]["ip"]) \
    if False else ip_address(context["http_request"].META["REMOTE_ADDR"])

return client_ip in ip_network("203.0.113.0/24")
```

If this returns `False`, the user is denied access to the application.

### The User Library

End users see their authorized applications at `/if/user/`. Each tile reflects the application's name, icon, and launch URL. Applications a user cannot access (per the bindings above) are **hidden** from their library. This is the single dashboard your users will bookmark.

### Application Entitlements

Beyond simple allow/deny, authentik supports **Application Entitlements** — named, per-application grants you assign to users or groups. Entitlements can be surfaced to the app as claims (for example, in the `entitlements` OAuth2 scope or via property mappings), letting the downstream service apply fine-grained roles without authentik knowing the app's internal permission model.

```python
# Property mapping exposing entitlements as a claim
return {
    "roles": [ent.name for ent in request.user.app_entitlements(provider.application)]
}
```

### Putting It Together: a Mental Checklist

When onboarding any new app, work through:

1. **Which protocol** does the app support? → choose the **Provider** type.
2. **Create the Provider** with the protocol settings (chapters 5–8).
3. **Create the Application** wrapping it; set slug, launch URL, icon.
4. **Choose an authorization flow** (default `default-provider-authorization-implicit-consent` or explicit-consent).
5. **Bind access policies/groups/users** and pick `any`/`all` engine mode.
6. **Test** by logging in as a member and a non-member.

### Key Takeaways

- A **Provider** defines the **protocol**; an **Application** defines the **identity, presentation, and access policy**. They pair **one-to-one**.
- **Backchannel providers** let one application combine, e.g., SAML login with SCIM provisioning.
- Access is governed by **policy/group/user bindings** plus a **policy engine mode** of `any` or `all`.
- The **User Library** (`/if/user/`) shows each user only the applications they are entitled to.
- **Application Entitlements** add fine-grained, per-app grants surfaced as claims.
