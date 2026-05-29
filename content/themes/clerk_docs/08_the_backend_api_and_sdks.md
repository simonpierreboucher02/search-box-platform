# Clerk
## 8. The Backend API and SDKs

Beyond reading the current user, your server often needs to **manage** Clerk resources directly: list users, update metadata, create organizations, send invitations, or revoke sessions. Clerk exposes this through the **Backend API**, accessed via the `@clerk/backend` SDK (re-exported by `@clerk/nextjs` as `clerkClient`). This document covers the client, common resource operations, metadata, and the underlying REST API.

### The Backend API vs the Frontend API

| API | Authenticated by | Used by |
|-----|------------------|---------|
| **Frontend API** | Publishable key + session | Clerk components, browser SDK |
| **Backend API** | **Secret key** | Your server code |

The Backend API is privileged — it can read and modify any resource in your instance. It must only be called from server code with your **secret key**, never from the browser.

### Getting a clerkClient Instance

The SDK is organized around **resources** (`users`, `organizations`, `sessions`, `invitations`, etc.). To use it you instantiate a client with `createClerkClient()`, passing your secret key.

```ts
import { createClerkClient } from '@clerk/backend'

const clerkClient = createClerkClient({
  secretKey: process.env.CLERK_SECRET_KEY,
})
```

In **Next.js**, you do not need to construct it manually — `@clerk/nextjs/server` re-exports `clerkClient` preconfigured from your environment. Note that in recent versions it is an **async factory**:

```ts
import { clerkClient } from '@clerk/nextjs/server'

export async function GET() {
  const client = await clerkClient()
  const user = await client.users.getUser('user_123')
  return Response.json(user)
}
```

`createClerkClient()` also accepts `apiUrl`, `apiVersion`, and `jwtKey` (for networkless request verification).

### Working with Users

The `users` resource covers the full user lifecycle.

```ts
import { clerkClient } from '@clerk/nextjs/server'

const client = await clerkClient()

// Read a single user
const user = await client.users.getUser('user_123')

// List / paginate users
const { data, totalCount } = await client.users.getUserList({
  limit: 20,
  offset: 0,
  orderBy: '-created_at',
})

// Create a user (server-side provisioning)
const created = await client.users.createUser({
  emailAddress: ['new.user@example.com'],
  password: 'a-strong-password',
  firstName: 'Ada',
  lastName: 'Lovelace',
})

// Update a user
await client.users.updateUser('user_123', { firstName: 'Grace' })

// Delete a user
await client.users.deleteUser('user_123')
```

Common user methods:

| Method | Purpose |
|--------|---------|
| `getUser(id)` | Fetch one user |
| `getUserList(params)` | List/paginate/filter users |
| `createUser(params)` | Provision a user |
| `updateUser(id, params)` | Update profile fields |
| `updateUserMetadata(id, params)` | Update metadata only |
| `deleteUser(id)` | Remove a user |
| `getUserOauthAccessToken(id, provider)` | Get a connected OAuth token |
| `banUser(id)` / `unbanUser(id)` | Ban controls |

### User Metadata

Clerk stores three kinds of metadata on a user. Choosing the right one is a frequent source of bugs.

| Metadata | Readable from browser? | Writable from browser? | Use for |
|----------|------------------------|------------------------|---------|
| **publicMetadata** | Yes | No (server only) | Non-sensitive data the frontend may read (e.g., plan tier, role) |
| **privateMetadata** | No | No (server only) | Sensitive server-only data (e.g., Stripe customer ID) |
| **unsafeMetadata** | Yes | Yes (from client) | Data the user may set themselves; never trust for authorization |

```ts
const client = await clerkClient()

await client.users.updateUserMetadata('user_123', {
  publicMetadata: { role: 'admin', plan: 'pro' },
  privateMetadata: { stripeCustomerId: 'cus_abc' },
})
```

> Only `publicMetadata` and `privateMetadata` are trustworthy for authorization, because they can only be written server-side. Never make access decisions based on `unsafeMetadata`.

### Working with Organizations

```ts
const client = await clerkClient()

const org = await client.organizations.createOrganization({
  name: 'Acme Inc',
  createdBy: 'user_123', // becomes the admin
})

await client.organizations.createOrganizationInvitation({
  organizationId: org.id,
  emailAddress: 'teammate@acme.com',
  role: 'org:member',
})

const { data: members } =
  await client.organizations.getOrganizationMembershipList({
    organizationId: org.id,
  })
```

### Working with Sessions

```ts
const client = await clerkClient()

const { data: sessions } = await client.sessions.getSessionList({
  userId: 'user_123',
  status: 'active',
})

// Force sign-out by revoking a session
await client.sessions.revokeSession('sess_123')
```

Revoking sessions is how you implement server-side "log out everywhere" or respond to a security event.

### Pagination

List endpoints are paginated and return `{ data, totalCount }`. Iterate with `limit` and `offset`:

```ts
const client = await clerkClient()
let offset = 0
const limit = 100
const all: unknown[] = []

while (true) {
  const { data, totalCount } = await client.users.getUserList({ limit, offset })
  all.push(...data)
  offset += limit
  if (offset >= totalCount) break
}
```

### The REST Backend API

The SDK wraps a REST API at `https://api.clerk.com/v1`. You can call it directly when an SDK is unavailable, authenticating with a Bearer secret key:

```bash
curl https://api.clerk.com/v1/users/user_123 \
  -H "Authorization: Bearer $CLERK_SECRET_KEY"
```

```json
{
  "id": "user_123",
  "first_name": "Ada",
  "last_name": "Lovelace",
  "email_addresses": [
    { "email_address": "ada@example.com", "verification": { "status": "verified" } }
  ],
  "public_metadata": { "role": "admin" }
}
```

Prefer the typed SDK where possible; use raw REST only for languages or environments without an official SDK.

### Available SDKs

| SDK | Package | Environment |
|-----|---------|-------------|
| Backend (core) | `@clerk/backend` | Any JS server |
| Next.js | `@clerk/nextjs` | App / Pages Router |
| React | `@clerk/clerk-react` | Vite / CRA |
| Express | `@clerk/express` | Node / Express |
| Fastify | `@clerk/fastify` | Fastify |
| Expo / React Native | `@clerk/clerk-expo` | Mobile |

There are also first-party and community SDKs for Go, Python, Ruby, PHP, and more.

### Key Takeaways

- The **Backend API** (via `@clerk/backend` / re-exported `clerkClient`) manages users, orgs, sessions, and invitations from the server only, using the **secret key**.
- In Next.js, `clerkClient` is an **async factory**: `const client = await clerkClient()`.
- Choose metadata carefully: **publicMetadata** (readable, server-written), **privateMetadata** (server-only), **unsafeMetadata** (client-writable, never trust for auth).
- List endpoints are paginated and return `{ data, totalCount }`.
- A REST API at `api.clerk.com/v1` backs every SDK for environments without one.
