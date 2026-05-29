# Clerk
## 7. Organizations and Multi-Tenancy

**Organizations** are Clerk's first-class primitive for building multi-tenant, B2B applications — products like Slack (workspaces), Linear (teams), or Vercel (projects), where users belong to one or more groups and switch between them. This document covers enabling organizations, the components and hooks, roles and permissions, and how the active organization flows through your app.

### What an Organization Is

An **Organization** is a named group of users (members) with **roles** and **permissions**. A single user can belong to multiple organizations and has an **active organization** at any given time — the tenant context their current session operates in.

| Concept | Description |
|---------|-------------|
| **Organization** | A team / workspace / tenant |
| **Membership** | The link between a user and an organization, carrying their role |
| **Role** | A named bundle of permissions (e.g., `org:admin`, `org:member`) |
| **Permission** | A fine-grained capability (e.g., `org:billing:manage`) |
| **Active organization** | The org context for the current session (`orgId` in `auth()`) |
| **Invitation** | A pending request for someone to join an org |

### Enabling Organizations

Organizations are enabled per instance in the Clerk Dashboard. There you configure:

- whether users can **create** organizations,
- default roles assigned when **creating** vs **joining**,
- membership limits,
- verified-domain auto-join behavior.

### Roles and Permissions

Roles and permissions are defined **once at the application level** and apply across all organizations in that app. Clerk ships two system roles, `org:admin` and `org:member`, and you can define custom roles and permissions.

Permissions follow the convention `org:<resource>:<action>`, for example:

```text
org:billing:manage
org:members:invite
org:invoices:read
org:settings:update
```

A role is a collection of these permissions. When checking access you can check the **role** directly or, preferably, the **permission** — checking permissions decouples your code from how roles are composed.

### The OrganizationSwitcher Component

`<OrganizationSwitcher />` lets users view, switch, create, and manage organizations. Dropping it into your header gives users a complete tenant switcher.

```tsx
import { OrganizationSwitcher } from '@clerk/nextjs'

export function Header() {
  return (
    <header className="flex justify-between p-4">
      <Logo />
      <OrganizationSwitcher
        afterCreateOrganizationUrl="/dashboard"
        afterSelectOrganizationUrl="/dashboard"
        hidePersonal={false}
      />
    </header>
  )
}
```

Related components:

- `<OrganizationProfile />` — full management page for members, roles, invitations, and settings.
- `<CreateOrganization />` — a standalone create-organization flow.

### Reading the Active Organization

On the **client**, use `useOrganization()` and `useOrganizationList()`.

```tsx
'use client'
import { useOrganization, useOrganizationList } from '@clerk/nextjs'

export function OrgInfo() {
  const { organization, membership } = useOrganization()
  const { userMemberships, setActive } = useOrganizationList({
    userMemberships: true,
  })

  if (!organization) return <p>No active organization</p>

  return (
    <div>
      <h2>{organization.name}</h2>
      <p>Your role: {membership?.role}</p>
      <button onClick={() => setActive({ organization: null })}>
        Switch to personal account
      </button>
    </div>
  )
}
```

On the **server**, the active org is part of `auth()`:

```tsx
import { auth } from '@clerk/nextjs/server'

export default async function OrgDashboard() {
  const { userId, orgId, orgRole, orgSlug, has } = await auth()

  if (!orgId) return <p>Select an organization to continue.</p>

  const canManageBilling = has({ permission: 'org:billing:manage' })

  return (
    <div>
      <h1>Org: {orgSlug}</h1>
      <p>Your role: {orgRole}</p>
      {canManageBilling && <BillingPanel />}
    </div>
  )
}
```

### Checking Access with has()

`has()` evaluates against the **active organization**. Prefer permission checks over role checks for forward compatibility.

```ts
const { has } = await auth()

has({ role: 'org:admin' })                  // role check
has({ permission: 'org:members:invite' })   // permission check (preferred)
```

In the UI, the `<Protect>` component gates rendering by the same conditions:

```tsx
<Protect permission="org:members:invite" fallback={<NoAccess />}>
  <InviteMembersButton />
</Protect>
```

### Enforcing Org Context in Middleware

A common multi-tenant requirement is "you must have an active organization to use the app." Enforce it centrally:

```ts
// middleware.ts
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isOrgRoute = createRouteMatcher(['/dashboard(.*)', '/team(.*)'])

export default clerkMiddleware(async (auth, req) => {
  const { userId, orgId } = await auth()

  if (isOrgRoute(req)) {
    await auth.protect()
    if (!orgId) {
      return Response.redirect(new URL('/select-organization', req.url))
    }
  }
})
```

### Scoping Data by Organization

In a multi-tenant database, every tenant-owned row should carry the `orgId`, and every query must filter by the active `orgId`. This is the core isolation guarantee.

```ts
import { auth } from '@clerk/nextjs/server'

export async function GET() {
  const { orgId } = await auth()
  if (!orgId) return new Response('No active org', { status: 400 })

  // Only ever return rows belonging to the active organization
  const projects = await db.projects.findMany({ where: { orgId } })
  return Response.json(projects)
}
```

Never trust an `orgId` supplied by the client; always derive it from the verified session via `auth()`.

### Invitations and Membership Management

You can manage memberships through the prebuilt `<OrganizationProfile />` UI, or programmatically via the Backend API (doc 08):

```ts
import { clerkClient } from '@clerk/nextjs/server'

const client = await clerkClient()
await client.organizations.createOrganizationInvitation({
  organizationId: 'org_123',
  emailAddress: 'new.member@example.com',
  role: 'org:member',
})
```

### Key Takeaways

- **Organizations** are Clerk's built-in multi-tenancy primitive; a user can belong to many and has one **active** org per session.
- Define **roles** and **permissions** once at the app level; prefer checking `org:<resource>:<action>` **permissions** over roles.
- Use `<OrganizationSwitcher />` and `<OrganizationProfile />` for UI; `useOrganization()` / `auth()` to read the active org.
- The active org is exposed server-side as `orgId`, `orgRole`, `orgSlug`, and via `has()`.
- Enforce org context in middleware and **scope every query by the verified `orgId`** for tenant isolation.
