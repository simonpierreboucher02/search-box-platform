# Supabase Auth
## 1. Introduction & Fundamentals

Supabase Auth is the authentication and user-management layer of the **Supabase** platform. It is built on top of **GoTrue** (the open-source server published as `supabase/auth`), a JWT-based API for managing users and issuing tokens. Auth is tightly integrated with the rest of the Supabase stack — most importantly with **PostgreSQL Row Level Security (RLS)** — so the same identity that signs a user in also governs what rows they can read and write.

This document establishes the mental model you need before writing any code. Later chapters cover the practical APIs.

### What Supabase Auth Provides

- **User accounts** stored in a managed `auth.users` table inside your Postgres database.
- **Multiple sign-in methods**: email/password, magic links, email/phone OTP, OAuth social providers, SSO (SAML), and anonymous sign-ins.
- **Sessions** represented by a short-lived **access token** (a signed JWT) and a long-lived **refresh token**.
- **Multi-Factor Authentication (MFA)** via TOTP authenticator apps and phone.
- **Authorization** through deep integration with Postgres RLS using helper functions such as `auth.uid()` and `auth.jwt()`.
- **Admin APIs** for server-side user management using the service role key.

### The Core Architecture

```
┌─────────────┐     signInWith*()     ┌──────────────────┐
│   Client    │ ───────────────────►  │  Supabase Auth   │
│ (supabase-  │                       │   (GoTrue)       │
│   js)       │ ◄─────────────────── │                  │
└─────┬───────┘   access + refresh    └────────┬─────────┘
      │              tokens (JWT)               │
      │                                         │ writes
      │  REST / Realtime calls                  ▼
      │  with Authorization: Bearer <JWT>  ┌──────────────┐
      └──────────────────────────────────►│  PostgreSQL  │
                                           │  + RLS using │
                                           │  auth.uid()  │
                                           └──────────────┘
```

Every request to the **PostgREST** data API, **Storage**, **Realtime**, and **Edge Functions** carries the access token in the `Authorization` header. Postgres decodes the JWT, exposes its claims to RLS policies, and enforces row-level access automatically.

### Key Concepts and Terminology

| Term | Meaning |
|------|---------|
| **JWT** | JSON Web Token — a signed, base64-encoded token carrying user claims (`sub`, `email`, `role`, `aud`, `exp`). |
| **Access token** | A short-lived JWT (default ~1 hour) sent with every API request. |
| **Refresh token** | A long-lived, single-use opaque string used to obtain a new token pair. |
| **Session** | The combination of an access token + refresh token + user metadata. |
| **`anon` key** | Public API key embedded in client apps; grants the `anon` Postgres role. |
| **`service_role` key** | Secret key that bypasses RLS; server-side only. |
| **`auth.uid()`** | SQL function returning the current user's UUID inside RLS policies. |
| **AAL** | Authenticator Assurance Level — `aal1` (one factor) or `aal2` (MFA verified). |

### The Two API Keys

Supabase projects expose API keys that map to Postgres roles. Understanding the distinction is the single most important security concept in the platform.

- The **`anon` (publishable) key** is safe to ship in browser and mobile clients. It assumes the `anon` role until a user signs in, at which point the user's JWT promotes requests to the `authenticated` role. **RLS is what protects your data** — the anon key alone grants nothing unless policies allow it.
- The **`service_role` (secret) key** bypasses RLS entirely. It must **never** appear in client-side code, public repositories, or browser bundles. Use it only in trusted server environments (Edge Functions, API routes, backend servers).

```js
// Client-side: ALWAYS the anon/publishable key
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Server-side ONLY: the service role key (bypasses RLS)
const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
```

### The User Lifecycle

A typical user moves through these states:

1. **Sign-up** — a row is created in `auth.users`. If email confirmation is enabled, `email_confirmed_at` is `null` and no session is issued yet.
2. **Confirmation** — the user clicks a link or enters an OTP; the account is confirmed.
3. **Sign-in** — credentials or OTP are validated, and a session (token pair) is issued.
4. **Authenticated activity** — tokens are auto-refreshed by the client library.
5. **Sign-out** — tokens are revoked locally (and optionally globally).

### Where User Data Lives

Auth-managed data lives in the protected `auth` schema, which is not directly writable through the data API. The two most relevant tables:

- `auth.users` — one row per account (id, email, phone, metadata, timestamps).
- `auth.sessions` — active sessions and refresh-token lineage.

A common pattern is to mirror public-facing profile data into a `public.profiles` table keyed by the user's id, kept in sync with a database trigger:

```sql
-- Create a profile row automatically when a new auth user signs up
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique,
  full_name text,
  updated_at timestamptz default now()
);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
```

### Hosted vs. Self-Hosted

Supabase Auth runs identically whether you use the **hosted platform** (`https://<project-ref>.supabase.co`) or a **self-hosted** deployment via Docker / the CLI. The hosted dashboard surfaces provider configuration, email templates, rate limits, and security settings; self-hosting configures the same options through environment variables on the GoTrue container.

### What You Will Build Across This Guide

This knowledge base is a fundamentals-to-production path:

1. Introduction & fundamentals (this chapter)
2. Setup and the `supabase-js` client
3. Email/password sign-up & sign-in
4. OAuth social providers
5. Magic links, OTP & phone auth
6. Sessions, JWT & access/refresh tokens
7. RLS & `auth.uid()` integration
8. Server-side auth & SSR (Next.js)
9. MFA, user management & security
10. Production best practices

### Key Takeaways

- **Supabase Auth is GoTrue** — a JWT-based user-management server fully integrated with Postgres.
- A **session = access token (JWT) + refresh token**; access tokens are short-lived, refresh tokens are long-lived and single-use.
- **Two keys**: the public `anon` key for clients and the secret `service_role` key for trusted servers only.
- **RLS, not the key, protects your data** — every exposed table needs RLS policies.
- User records live in `auth.users`; mirror public profile data into your own `public` table via triggers.
