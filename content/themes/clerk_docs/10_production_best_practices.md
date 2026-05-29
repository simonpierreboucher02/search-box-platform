# Clerk
## 10. Production Best Practices

Shipping Clerk to production is more than swapping keys. You need a verified domain, live keys, correct redirect configuration, performance tuning for the edge, and operational discipline around secrets and monitoring. This document is a consolidated checklist and set of practices for taking a Clerk-powered app live.

### Development vs Production Instances

Clerk gives every application a **development** instance and a separate **production** instance. They have different keys, behaviors, and protections.

| Aspect | Development | Production |
|--------|-------------|------------|
| Keys | `pk_test_`, `sk_test_` | `pk_live_`, `sk_live_` |
| Domain | Clerk-shared dev domain | Your verified custom domain |
| Email / SMS | Test mode / templates | Real delivery |
| Bot & abuse protection | Relaxed | Enforced |
| OAuth credentials | Clerk's shared dev creds | Your own OAuth app credentials |

Never deploy with `_test_` keys. Treat development data as disposable; production data is real.

### Going-Live Checklist

```text
[ ] Create / configure the production instance in the Dashboard
[ ] Add and verify your production domain (DNS records)
[ ] Set NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY = pk_live_... in host env
[ ] Set CLERK_SECRET_KEY = sk_live_... in host env (secret store)
[ ] Provide your OWN OAuth credentials for each social provider
[ ] Configure production redirect URLs (sign-in / sign-up / fallbacks)
[ ] Add the production webhook endpoint + signing secret
[ ] Set CLERK_JWT_KEY (PEM) for networkless verification at the edge
[ ] Configure session token claims / JWT templates as needed
[ ] Verify middleware matcher excludes static assets and _next
[ ] Confirm webhook route is in the public allowlist
[ ] Test the full sign-in/up, org switch, and sign-out flows on prod
```

### Environment Variables in Production

Store production secrets in your host's secret manager (Vercel/Netlify/AWS environment variables), never in the repository.

```bash
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_xxxxxxxx
CLERK_SECRET_KEY=sk_live_REPLACE_WITH_YOUR_KEY
CLERK_WEBHOOK_SIGNING_SECRET=whsec_REPLACE_WITH_YOUR_SECRET
CLERK_JWT_KEY="-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----"

NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL=/dashboard
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL=/onboarding
```

### Performance: Networkless Verification

For low-latency auth on serverless and edge runtimes, enable **networkless token verification** by supplying the instance's PEM public key as `CLERK_JWT_KEY`. The backend then verifies session JWTs locally with no round trip to Clerk.

```ts
import { verifyToken } from '@clerk/backend'

const payload = await verifyToken(token, {
  jwtKey: process.env.CLERK_JWT_KEY,        // no network call
  authorizedParties: ['https://app.example.com'],
})
```

Trade-off to document for your team: locally verified JWTs cannot be **instantly revoked** — they stay valid until expiry. The short (~60s) lifetime keeps the exposure window small. If you require immediate revocation, verify against the Backend API or check session status for sensitive actions.

### Defense in Depth

Reaffirm the security model from earlier documents: **middleware is a fast first check, not the boundary**.

```ts
// Fast reject in middleware
export default clerkMiddleware(async (auth, req) => {
  if (createRouteMatcher(['/dashboard(.*)'])(req)) await auth.protect()
})
```

```ts
// Authoritative re-check in the handler that does the work
export async function POST(req: Request) {
  const { userId, orgId } = await auth()
  if (!userId) return new Response('Unauthorized', { status: 401 })
  // scope every mutation by userId / orgId
}
```

### Minimize Server Round Trips

| Need | Prefer | Avoid |
|------|--------|-------|
| Authorization decision | `auth()` (reads verified token) | `currentUser()` |
| Custom data on the user | **session claims** / `publicMetadata` in the token | extra Backend API calls per request |
| Edge verification | `jwtKey` networkless | JWKS fetch per request |

Put small, frequently needed data (role, plan, org) into **session claims** so it travels in the token and you avoid per-request lookups. Stay within the ~1.2 KB custom-claim budget.

### Session and Token Configuration

- Keep the default short **session token lifetime** unless you have a specific reason to change it.
- Configure **inactivity** and **maximum session lifetime** to match your security posture in the Dashboard.
- Upgrade to **session token v2** for the structured organization claim format.
- Use **JWT templates** only for third-party integrations, not for normal app auth.

### Operational Practices

| Practice | Detail |
|----------|--------|
| **Secret hygiene** | Secrets only in secret managers; rotate on suspected exposure |
| **Webhook reliability** | Idempotent handlers; respond `2xx` fast; let Svix retry |
| **Monitoring** | Watch failed verifications, webhook failures, and sign-in error rates |
| **Multi-tenant isolation** | Always filter queries by verified `orgId`; never trust client-supplied ids |
| **OAuth** | Use your own provider credentials in production, not Clerk's shared dev ones |
| **Localization & a11y** | Verify translated and accessible flows for your audience |
| **Testing** | E2E test sign-in/up, org switching, protected routes, and sign-out on the prod instance |

### Common Production Mistakes

| Mistake | Consequence | Fix |
|---------|-------------|-----|
| Shipping `_test_` keys | Auth broken / insecure on prod | Use `_live_` keys |
| Webhook route protected | Clerk deliveries 404 | Public allowlist |
| Auth only in middleware | Bypassable boundary | Re-verify in handlers |
| Authorizing on `unsafeMetadata` | Privilege escalation | Use `publicMetadata` (server-written) |
| Missing `authorizedParties` | Token replay risk | Set allowed origins |
| Oversized custom claims | Token/cookie errors | Stay under ~1.2 KB |
| Secrets in repo | Credential leak | Use a secret manager; rotate |

### Key Takeaways

- Production requires a **verified domain**, **`_live_` keys**, your **own OAuth credentials**, and configured redirect/webhook settings.
- Enable **networkless verification** with `CLERK_JWT_KEY` for edge/serverless performance, accepting the no-instant-revocation trade-off.
- Apply **defense in depth**: middleware fast-rejects, handlers authoritatively re-verify and scope data by `userId`/`orgId`.
- Put small, hot data into **session claims** (within ~1.2 KB) to avoid per-request Backend API calls.
- Practice **secret hygiene**, **idempotent webhooks**, **monitoring**, and full **E2E testing** on the production instance before launch.
