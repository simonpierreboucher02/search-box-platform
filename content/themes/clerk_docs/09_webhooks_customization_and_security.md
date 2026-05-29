# Clerk
## 9. Webhooks, Customization, and Security

To keep your own database in sync with Clerk and to react to identity events, you use **webhooks**. To make Clerk feel native to your product, you use **customization**. And throughout, you must follow **security** practices. This document covers all three, with webhooks first since they are the most common integration need.

### Why Webhooks

The Backend API lets you *pull* data; webhooks let Clerk *push* events to you in real time. The canonical use case is **syncing users into your own database**: when `user.created` fires, you insert a row keyed by the Clerk user ID. This gives you a local copy for joins, foreign keys, and offline processing without re-fetching from Clerk.

Clerk delivers webhooks through **Svix**, an external webhook infrastructure provider. Every request is signed so you can verify authenticity.

### Common Event Types

| Event | Fires when |
|-------|-----------|
| `user.created` | A new user signs up or is created |
| `user.updated` | A user's profile changes |
| `user.deleted` | A user is deleted |
| `session.created` | A user signs in |
| `session.ended` / `session.revoked` | A session ends |
| `organization.created` | An organization is created |
| `organizationMembership.created` | A user joins an org |
| `organizationInvitation.accepted` | An invitation is accepted |

### Configuring an Endpoint

1. In the Clerk Dashboard, open the **Webhooks** page and add an endpoint URL (e.g., `https://yourapp.com/api/webhooks/clerk`).
2. Subscribe to the event types you care about.
3. Copy the endpoint's **signing secret** (`whsec_...`) into your environment as `CLERK_WEBHOOK_SIGNING_SECRET`.

```bash
# .env.local
CLERK_WEBHOOK_SIGNING_SECRET=whsec_REPLACE_WITH_YOUR_SECRET
```

### The Webhook Endpoint Must Be Public

Webhook requests carry **no Clerk session**, so they must be excluded from middleware protection. Add the path to your public allowlist:

```ts
// middleware.ts
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isPublicRoute = createRouteMatcher([
  '/api/webhooks(.*)', // keep webhooks public
  '/sign-in(.*)',
  '/sign-up(.*)',
])

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) await auth.protect()
})
```

Security comes from **signature verification**, not from a session.

### Verifying with verifyWebhook()

Clerk's framework packages export `verifyWebhook()`, which reads the Svix headers (`svix-id`, `svix-timestamp`, `svix-signature`), validates the signature against `CLERK_WEBHOOK_SIGNING_SECRET`, and returns the parsed, verified event. It **throws** if the signature is invalid.

```ts
// app/api/webhooks/clerk/route.ts
import { verifyWebhook } from '@clerk/nextjs/webhooks'
import { NextRequest } from 'next/server'

export async function POST(req: NextRequest) {
  let evt
  try {
    evt = await verifyWebhook(req)
  } catch (err) {
    console.error('Webhook verification failed', err)
    return new Response('Invalid signature', { status: 400 })
  }

  switch (evt.type) {
    case 'user.created': {
      const { id, email_addresses, first_name, last_name } = evt.data
      await db.users.create({
        data: {
          clerkId: id,
          email: email_addresses[0]?.email_address,
          firstName: first_name,
          lastName: last_name,
        },
      })
      break
    }
    case 'user.updated': {
      await db.users.update({
        where: { clerkId: evt.data.id },
        data: { firstName: evt.data.first_name },
      })
      break
    }
    case 'user.deleted': {
      await db.users.delete({ where: { clerkId: evt.data.id! } })
      break
    }
  }

  return new Response('', { status: 200 })
}
```

Return a `2xx` quickly. If you respond with an error or time out, Svix **retries** delivery with backoff.

### Idempotency and Ordering

Because webhooks can be retried and may arrive out of order, design handlers to be **idempotent**:

- Use the Clerk resource ID as a stable key (upsert rather than insert).
- Treat duplicate deliveries as no-ops.
- Do not assume `user.created` always arrives before `user.updated`.

```ts
await db.users.upsert({
  where: { clerkId: evt.data.id },
  create: { clerkId: evt.data.id, /* ... */ },
  update: { /* ... */ },
})
```

### Customization

Clerk is designed to feel like part of your product, not a bolt-on.

**Appearance** — themes and element overrides on `<ClerkProvider>` or per component (covered in doc 03):

```tsx
<ClerkProvider
  appearance={{
    variables: { colorPrimary: '#0F766E', borderRadius: '0.5rem' },
    elements: { formButtonPrimary: 'uppercase tracking-wide' },
  }}
>
```

**Localization** — pass a localization bundle to translate all component strings:

```tsx
import { frFR } from '@clerk/localizations'

<ClerkProvider localization={frFR}>{children}</ClerkProvider>
```

**Custom flows (headless)** — when prebuilt components are not enough, build your own UI with the hooks (`useSignIn()`, `useSignUp()`, `useClerk()`). You keep full design control while Clerk handles the protocol.

**Custom pages** — extend `<UserButton />` and `<UserProfile />` with your own menu items and profile tabs via the `*.Page` and `*.MenuItems` sub-components.

### Security Practices

| Practice | Why |
|----------|-----|
| Keep **secret key** and **webhook secret** server-only | They grant full control; leaking is catastrophic |
| **Verify every webhook** signature | Prevents forged events from poisoning your DB |
| Set **authorizedParties** on token verification | Blocks cross-origin token replay |
| Use **publicMetadata**, not **unsafeMetadata**, for authorization | `unsafe` is client-writable |
| Re-verify auth in handlers (defense in depth) | Middleware alone is not the boundary |
| Rely on **short token lifetimes** + revocation | Limits damage from leaked tokens |
| Enable **bot/abuse protection** in production | Clerk enforces this on live instances |
| Rotate keys if exposed | Dashboard supports key rotation |

> Clerk handles password hashing, MFA, breach detection, and compliance for you, but **application-level authorization is your responsibility** — always scope data by the verified `userId`/`orgId`.

### Key Takeaways

- Webhooks (delivered via **Svix**) push identity events so you can **sync Clerk data into your own database**.
- The endpoint must be **public** in middleware; security comes from **signature verification** via `verifyWebhook()`.
- Respond `2xx` fast and make handlers **idempotent** — deliveries can retry and arrive out of order.
- Customize via `appearance`, `localization`, headless **hooks**, and custom `UserButton`/`UserProfile` pages.
- Core security: protect secrets, verify webhooks, set `authorizedParties`, trust only server-written metadata, and apply defense in depth.
