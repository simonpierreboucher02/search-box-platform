# Zitadel
## 7. Roles, Authorizations & Multi-Tenancy

This chapter covers how Zitadel expresses **what users can do** — through **roles** and **authorizations (grants)** — and how its **multi-tenancy** model (instances, organizations, project grants) supports B2B, B2C, and SaaS scenarios with delegated administration.

### 7.1 Roles vs. Authorizations

The model has two distinct steps:

1. **Define a role** on a **project** (a key, display name, optional group). Roles are reusable across all of the project's applications.
2. **Authorize (grant)** that role to a **user**. Only after authorization does the role take effect and appear in tokens.

```
Project ──defines──► Role "admin"
User    ──authorized with──► Role "admin"  (within an org context)
Token   ──carries──► urn:zitadel:iam:org:project:roles { "admin": {...} }
```

### 7.2 Granting a Role to a User (User Grant)

A **user grant** (a.k.a. authorization) ties a user to one or more project roles:

```bash
curl -X POST \
  "https://my-instance.zitadel.cloud/management/v1/users/$USER_ID/grants" \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-zitadel-orgid: $ORG_ID" \
  -H "Content-Type: application/json" \
  -d '{
    "projectId": "299999999999999999",
    "roleKeys": ["admin", "member"]
  }'
```

The roles then surface in the user's tokens when the project is configured to **assert roles** or the request includes `urn:zitadel:iam:org:project:roles`.

### 7.3 The Three Forms of Multi-Tenancy

Zitadel offers multi-tenancy at multiple levels — choose based on isolation needs:

| Mechanism | Isolation | Typical use |
|-----------|-----------|-------------|
| **Instances** | Strongest — completely separate virtual installations | Separate environments or fully isolated tenants |
| **Organizations** | Logical tenant inside one instance | SaaS: one org per customer |
| **Project Grants** | Delegated access to a shared project | B2B partners using your app |

Most SaaS uses **organizations** — multiple orgs in one instance, each self-managing its own users and roles, sharing your central projects via grants.

### 7.4 Organizations as Tenants

Each organization is a self-contained tenant with its own users, domains, IdPs, and policies. Within a target org, requests are scoped using the `x-zitadel-orgid` header (or the org-scoped token claim). Org-level roles control administration:

| Org role | Capability |
|----------|-----------|
| `ORG_OWNER` | Full control of the organization |
| `ORG_USER_MANAGER` | Manage users in the org |
| `ORG_OWNER_VIEWER` | Read-only org administration |

### 7.5 Project Grants — Delegated Administration

A **project grant** lets you give **another organization** access to **your** project, with a chosen subset of roles. The granted org's owners then assign those roles to **their own users** without your involvement. This is the core of Zitadel's **delegated access management** for B2B.

```bash
# 1) Owner org grants its project (with a role subset) to a customer org
curl -X POST \
  "https://my-instance.zitadel.cloud/management/v1/projects/$PROJECT_ID/grants" \
  -H "Authorization: Bearer $TOKEN" \
  -H "x-zitadel-orgid: $OWNER_ORG_ID" \
  -H "Content-Type: application/json" \
  -d '{ "grantedOrgId": "311111111111111111", "roleKeys": ["reader", "writer"] }'
```

```bash
# 2) Customer org assigns a granted role to one of its users
curl -X POST \
  "https://my-instance.zitadel.cloud/management/v1/users/$CUSTOMER_USER_ID/grants" \
  -H "Authorization: Bearer $CUSTOMER_TOKEN" \
  -H "x-zitadel-orgid: 311111111111111111" \
  -H "Content-Type: application/json" \
  -d '{ "projectId": "299999999999999999", "projectGrantId": "GRANT_ID", "roleKeys": ["writer"] }'
```

### 7.6 Instance-Level Administration

The outermost scope is the **instance**. Instance owners (e.g. `IAM_OWNER`) manage system-wide settings, default policies, instance-level IdPs, and the default org. Managing *multiple* instances is done with the **System API** (chapter 8).

| Instance role | Capability |
|---------------|-----------|
| `IAM_OWNER` | Full instance administration |
| `IAM_OWNER_VIEWER` | Read-only instance administration |
| `IAM_ORG_MANAGER` | Manage organizations within the instance |

### 7.7 Reading Roles in Your Application

Your app enforces authorization from token claims rather than calling Zitadel per request:

```json
{
  "sub": "271000000000000123",
  "urn:zitadel:iam:org:project:roles": {
    "writer": { "311111111111111111": "customer-a.example.com" }
  }
}
```

The claim maps `roleKey → { orgId : orgDomain }`, so your code knows both the role and the tenant it applies to — enabling per-tenant authorization in a single multi-tenant API.

### 7.8 Designing a Multi-Tenant Model — Guidance

- **One org per customer** is the default for SaaS; it gives each tenant self-service and isolation.
- Keep **projects/roles centralized** in your own org and **grant** them to customer orgs — avoid duplicating role definitions.
- Use **instances** only when you need hard isolation (e.g. separate data regions or compliance boundaries), since cross-instance management is heavier.
- Enforce authorization from **token claims** (`...:project:roles`), and check the **org/tenant** dimension in the claim, not just the role name.

### Key Takeaways

- Authorization is two steps: **define a role on a project**, then **authorize (grant)** it to a user.
- Zitadel offers three multi-tenancy mechanisms: **instances** (strongest), **organizations** (per-tenant), and **project grants** (delegated).
- **Organizations** are the standard SaaS tenant; **project grants** enable **B2B delegated administration**.
- Org/instance admin roles (`ORG_OWNER`, `IAM_OWNER`, …) bound who can manage each scope.
- Apps should enforce roles from the **`urn:zitadel:iam:org:project:roles`** claim, which is keyed by role and tenant.
- Centralize role definitions and grant them out; reserve separate **instances** for hard isolation needs.
