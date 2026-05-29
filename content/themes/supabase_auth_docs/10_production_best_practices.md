# Supabase Auth
## 10. Production Best Practices

Shipping Supabase Auth to production means more than wiring up sign-in. It means defending your data with correct RLS, managing keys and secrets, configuring rate limits and email deliverability, planning for token rotation, and monitoring for abuse. This final chapter is a consolidated, opinionated checklist drawn from the preceding nine chapters.

### 1. RLS Is the Foundation

Because the `anon` key ships in your client, **RLS is the only barrier protecting your data**. The most damaging production incidents stem from missing or misconfigured policies.

- **Enable RLS on every table** in exposed schemas (`public`, plus any custom ones the API serves) — pair the `enable row level security` with at least one policy in the same migration.
- Turn on **"Enable RLS on new tables"** in the dashboard so future tables start locked down.
- **Never trust `user_metadata`** in policies; it is user-editable. Use server-controlled **`app_metadata`** or dedicated tables.
- **Optimise**: wrap helpers as `(select auth.uid())` and **index every column** referenced in a policy.
- **Test through the client SDK**, not the SQL Editor (which bypasses RLS as superuser).

```sql
-- Production-ready policy: scoped to role, optimised, indexed column
create policy "owner read" on public.orders for select
to authenticated using ( (select auth.uid()) = user_id );
create index on public.orders (user_id);
```

### 2. Key & Secret Hygiene

| Key | Exposure | Rule |
|-----|----------|------|
| Project URL | Public | Safe in client |
| `anon` / publishable | Public | Safe in client; relies on RLS |
| `service_role` / secret | **Secret** | Server-only; never in client bundles or git |

- Store the service role key in server-side env vars / secret managers only. Audit your client bundle to confirm it never leaks.
- **Rotate keys** if a leak is suspected; the dashboard supports key rotation.
- Adopt **asymmetric JWT signing keys** (RS256/ECC) — the default for new projects — to enable local, network-free token verification via the JWKS endpoint, and to rotate signing keys without invalidating in-flight sessions.

### 3. Always Verify on the Server

- Use **`getUser()`** (or `getClaims()`), never `getSession()`, anywhere a trust decision is made (middleware, Route Handlers, Server Components, Edge Functions).
- `getSession()` reads unverified storage/cookies; `getUser()` revalidates against Auth (or JWKS). A forged cookie passes the former and fails the latter.

```ts
// Server-side gate
const { data: { user } } = await supabase.auth.getUser()
if (!user) return new Response('Unauthorized', { status: 401 })
```

### 4. Session & Token Strategy

- Keep **access-token lifetime short** (the ~1 hour default is reasonable; shorten for high-security apps).
- Rely on **refresh-token rotation** and **reuse detection** to limit the blast radius of a stolen token.
- In browsers, let `autoRefreshToken` handle renewal; in long-running non-browser processes, call `startAutoRefresh()`.
- For SSR, store sessions in **HTTP-only cookies** via `@supabase/ssr` and refresh them in **middleware**.
- Provide a real **sign-out** that uses `scope: 'global'` for sensitive apps so all devices are logged out.

### 5. Email Deliverability

The built-in email service is rate-limited and intended for development. For production:

- Configure a **custom SMTP provider** (Resend, SendGrid, AWS SES, Postmark) under **Authentication → Emails → SMTP Settings**. This raises send limits and improves inbox placement.
- Set up **SPF, DKIM, and DMARC** on your sending domain.
- Customise **email templates** and confirm OTP/magic-link expiry is short (≤ 1 hour, ideally minutes).
- Use your own **domain** in links and the **redirect URL allow-list** to prevent open redirects.

### 6. Rate Limiting & Abuse Protection

| Control | Why |
|---------|-----|
| Email send rate | Prevent spam / bombing |
| **SMS send rate** | Prevent toll fraud (can be very costly) |
| Token verification rate | Prevent OTP brute force |
| Sign-up rate | Prevent mass fake accounts |
| **CAPTCHA** (hCaptcha / Turnstile) | Block bots on auth forms |

Cap SMS aggressively — toll fraud on phone OTP is a real and expensive attack. Enable CAPTCHA on sign-up, sign-in, and passwordless endpoints.

### 7. Account Security Defaults

- Enforce a **minimum password length** (≥ 8–12) and complexity requirements.
- Enable **leaked-password protection** (HaveIBeenPwned check).
- Keep **user enumeration protection** on so responses don't reveal whether an email exists.
- Offer **MFA** (TOTP) and consider requiring **`aal2`** for sensitive operations via RLS.
- Require **re-authentication** before password changes and account deletion.

### 8. URL & Redirect Configuration

- Set the correct **Site URL** and a tight **Redirect URL allow-list** (use wildcards sparingly).
- Ensure callback routes handle the **PKCE `code`** exchange (`exchangeCodeForSession`).
- Validate that production, staging, and preview environments each have their allowed URLs registered.

### 9. Monitoring & Auditing

- Watch the dashboard **Auth logs** and Postgres logs for spikes in failed sign-ins, OTP requests, and 4xx/5xx auth errors.
- Use **Auth Hooks** (custom access-token hook, send-email/SMS hooks, password-verification hook) to inject custom logic and audit events.
- Track `last_sign_in_at` and identity changes; mirror critical auth events into an append-only audit table.
- Set alerts on unusual SMS/email volume to catch fraud early.

### 10. Pre-Launch Checklist

```
[ ] RLS enabled + policies on EVERY exposed table
[ ] Policies scoped with `TO authenticated/anon`, helpers wrapped in (select ...)
[ ] Indexes on all RLS-referenced columns
[ ] service_role key absent from client bundle & git history
[ ] Asymmetric JWT signing keys in use
[ ] Server code uses getUser()/getClaims(), never getSession()
[ ] @supabase/ssr cookie auth + middleware token refresh (if SSR)
[ ] Custom SMTP configured; SPF/DKIM/DMARC set
[ ] Redirect URL allow-list locked down; PKCE flow
[ ] CAPTCHA enabled on auth forms
[ ] Rate limits tuned (especially SMS)
[ ] Leaked-password + enumeration protection on
[ ] Minimum password policy enforced
[ ] MFA available; aal2 required for sensitive data
[ ] Auth logs / hooks monitoring + alerts in place
[ ] Profiles trigger / data model tested end-to-end
```

### Migration Note

If you are on the deprecated `@supabase/auth-helpers-*` packages, **migrate to `@supabase/ssr`** — that is where all bug fixes and features now land. Likewise, prefer the explicit v2 auth methods (`signInWithPassword`, `signInWithOtp`, `signInWithOAuth`) over any deprecated v1 `signIn()` usage.

### Key Takeaways

- **RLS correctness is the #1 production concern** — enable it everywhere, scope and index policies, and never trust `user_metadata`.
- **Protect the service_role key**, adopt **asymmetric JWTs**, and **verify server-side with `getUser()`**.
- Use a **custom SMTP** provider with SPF/DKIM/DMARC, short OTP lifetimes, and a strict redirect allow-list.
- **Rate-limit aggressively** (especially SMS), enable **CAPTCHA**, leaked-password and enumeration protection, and offer **MFA**.
- Migrate off deprecated **auth-helpers** to **`@supabase/ssr`**, monitor auth logs, and run the pre-launch checklist before going live.
