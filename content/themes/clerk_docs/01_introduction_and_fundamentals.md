# Clerk
## 1. Introduction and Fundamentals

Clerk is a complete **authentication and user management** platform built for modern web and mobile applications. It is especially popular in the **React** and **Next.js** ecosystems, where it provides drop-in UI components, hooks, and server helpers that handle the entire identity lifecycle: sign-up, sign-in, multi-factor authentication, session management, organizations, and user profiles.

Instead of assembling your own auth stack from a database table, password hashing, email verification, OAuth flows, and session cookies, Clerk gives you a managed service with a generous developer experience. You keep control of your application logic; Clerk owns the hard, security-sensitive parts of identity.

### What Clerk Provides

Clerk is more than a login form. The platform spans the full identity surface area of an application.

- **Prebuilt UI components** — `<SignIn />`, `<SignUp />`, `<UserButton />`, `<UserProfile />`, and `<OrganizationSwitcher />` render fully functional, accessible, themeable flows.
- **Hooks and helpers** — `useUser()`, `useAuth()`, `useOrganization()` on the client; `auth()` and `currentUser()` on the server.
- **Session management** — short-lived **JWT session tokens** stored in cookies, refreshed automatically by the Clerk frontend.
- **Multi-tenancy** — first-class **Organizations** with roles and permissions for building B2B apps.
- **Backend API and SDKs** — server-side access to users, organizations, sessions, and invitations.
- **Webhooks** — event notifications (via **Svix**) so you can sync Clerk data into your own database.

### Core Concepts

A handful of nouns appear throughout the rest of this documentation. Understanding them early makes everything else click.

| Concept | Description |
|---------|-------------|
| **Instance** | A deployment of your Clerk application. You get a separate **development** and **production** instance. |
| **User** | A person with an identity in your application. Has emails, phone numbers, OAuth connections, and metadata. |
| **Session** | An authenticated period for a user on a device. Backed by a session token. |
| **Session token** | A short-lived JWT (default ~60s lifetime) presented on each request to prove who the user is. |
| **Organization** | A group of users (a team, workspace, or tenant) with roles and permissions. |
| **JWT template** | A configurable map of claims that shape the tokens Clerk issues. |
| **Publishable key** | A public, frontend-safe key (`pk_test_...` / `pk_live_...`). |
| **Secret key** | A private, backend-only key (`sk_test_...` / `sk_live_...`). Never ship to the client. |

### How Authentication Flows

The end-to-end flow is intentionally simple from your perspective.

1. The user interacts with a Clerk component (e.g., `<SignIn />`) which talks directly to Clerk's **Frontend API**.
2. On success, Clerk sets a session cookie in the browser containing a signed **JWT session token**.
3. The frontend automatically refreshes that token before it expires.
4. On each request to your backend, the token is sent and your server **verifies** it — either through Clerk middleware or by calling a verification helper.
5. Your application reads the authenticated user's ID and claims, then runs its own authorization logic.

The key security property is that the session token is a **signed JWT**. Your backend can verify it using Clerk's public key without a network round trip (networkless verification), which keeps latency low at the edge.

### Why Teams Choose Clerk

```text
Build it yourself                  Clerk
------------------                 -----
Password hashing + storage    ->   Managed
Email/SMS verification        ->   Built in
OAuth (Google, GitHub, ...)   ->   Toggle in dashboard
MFA / passkeys                ->   Built in
Session cookies + refresh     ->   Automatic
Org/team management           ->   First-class feature
SOC 2 / compliance burden     ->   Handled by Clerk
```

The trade-off is a dependency on a third-party service and its pricing model. For most product teams, the time saved and the reduced security risk are worth it. Clerk also supports a **bring-your-own UI** mode using hooks, so you are not locked into the prebuilt components.

### Identity Building Blocks

Clerk models identity with a small set of objects that you will reference constantly. They build on one another from the individual person up to multi-tenant teams.

```text
Instance (your Clerk app)
  └── User (a person)
        ├── Email / Phone / OAuth connections
        ├── publicMetadata / privateMetadata / unsafeMetadata
        └── Sessions (one per device)
              └── Session token (signed JWT)
  └── Organization (a team / tenant)
        ├── Memberships  ──> User + Role
        ├── Roles ──> Permissions
        └── Invitations
```

A **User** can have many **Sessions** (one per device) and belong to many **Organizations**. Each session is proven on the wire by a **session token**. Authorization data — roles and permissions — flows from the user's **membership** in the active organization.

### Authentication vs Authorization

It helps to keep two distinct questions separate from the very start.

| Question | Term | Clerk answers it with |
|----------|------|------------------------|
| Who are you? | **Authentication** | Session token, `auth().userId`, `useUser()` |
| What may you do? | **Authorization** | Roles, permissions, `has()`, `<Protect>` |

Clerk handles authentication end to end. Authorization is a shared responsibility: Clerk gives you the roles, permissions, and helpers, but **your application decides** what each role is allowed to do and must enforce it.

### A Minimal Mental Model

If you remember only one diagram, make it this request flow:

```text
Browser (Clerk frontend)
   │  signs in, holds session cookie (JWT), auto-refreshes
   ▼
Your server / middleware
   │  verifies the signed JWT (locally, networkless)
   │  reads userId, orgId, claims
   ▼
Your app logic
   │  runs YOUR authorization rules, scopes data by userId/orgId
   ▼
Response
```

Everything in the later documents is an elaboration of this loop: components produce the token, middleware and helpers verify it, and your code acts on the verified identity.

### Supported Frameworks

While this guide focuses on **Next.js (App Router)** and **React**, Clerk ships official SDKs for many environments:

- `@clerk/nextjs` — Next.js App Router and Pages Router.
- `@clerk/clerk-react` — plain React / Vite.
- `@clerk/clerk-js` — vanilla JavaScript.
- `@clerk/express`, `@clerk/fastify` — Node backends.
- `@clerk/backend` — framework-agnostic server SDK (the foundation the others build on).
- Mobile SDKs for **React Native / Expo**, plus community and first-party SDKs for other stacks.

### The Learning Path

This knowledge base is ordered as a **fundamentals to production** path:

1. Introduction and fundamentals (this document)
2. Setup and API keys
3. Prebuilt components
4. Next.js App Router integration and middleware
5. Sessions, JWT, and reading auth state
6. Protecting routes and backend verification
7. Organizations and multi-tenancy
8. The Backend API and SDKs
9. Webhooks, customization, and security
10. Production best practices

### Key Takeaways

- Clerk is a managed **authentication and user management** platform, strongest in the React/Next.js ecosystem.
- The central runtime artifact is a short-lived, signed **JWT session token** stored in a cookie and verified by your backend.
- Two keys matter: the **publishable key** (public, frontend) and the **secret key** (private, backend).
- Core nouns — **User**, **Session**, **Organization**, **JWT template** — recur throughout every later topic.
- Clerk supports both **prebuilt components** and a **headless / hooks-only** approach, so you keep design control.
