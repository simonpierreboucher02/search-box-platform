# Supabase Auth
## 9. MFA, User Management & Security

This chapter covers the hardening layer: **Multi-Factor Authentication (MFA)** for stronger sign-in, the **Admin API** for server-side user management, and the security controls (CAPTCHA, re-authentication, enumeration protection) that defend an auth system in the wild.

### Multi-Factor Authentication (TOTP)

Supabase MFA adds a second factor on top of the primary sign-in. The **TOTP** (authenticator-app) API is free and enabled on all projects by default. The flow has three APIs: **enroll**, **challenge**, and **verify**, organised around the **Authenticator Assurance Level (AAL)**:

- **`aal1`** — the user authenticated with a single factor.
- **`aal2`** — the user additionally verified a second factor (TOTP, phone, or WebAuthn).

#### 1. Enroll a Factor

`enroll()` starts adding a new factor and returns a QR code (SVG) and a secret. Display the QR for the user to scan into their authenticator app.

```ts
const { data, error } = await supabase.auth.mfa.enroll({
  factorType: 'totp',
  friendlyName: 'My Authenticator',
})
// Render the QR for scanning
// data.id is the factorId; data.totp.qr_code is an SVG data URL
const factorId = data!.id
const qrSvg = data!.totp.qr_code   // <img src={qrSvg} />
```

#### 2. Challenge & Verify

After the user scans the code, create a **challenge** and **verify** the code they read from their app. The convenience method `challengeAndVerify()` does both in one call.

```ts
// Two-step
const { data: challenge } = await supabase.auth.mfa.challenge({ factorId })
const { error } = await supabase.auth.mfa.verify({
  factorId,
  challengeId: challenge!.id,
  code: '123456', // from the authenticator app
})

// Or combined
const { error: err } = await supabase.auth.mfa.challengeAndVerify({
  factorId,
  code: '123456',
})
```

A successful verify upgrades the session to **`aal2`** and confirms the factor.

#### 3. Enforce MFA at Sign-in

After password sign-in, check whether the user needs to step up to `aal2`:

```ts
const { data } =
  await supabase.auth.mfa.getAuthenticatorAssuranceLevel()

if (data?.nextLevel === 'aal2' && data.nextLevel !== data.currentLevel) {
  // User has an MFA factor but hasn't verified it this session.
  // Prompt for the TOTP code, then challengeAndVerify().
}
```

| `currentLevel` | `nextLevel` | Meaning |
|----------------|-------------|---------|
| `aal1` | `aal1` | No MFA enrolled |
| `aal1` | `aal2` | MFA enrolled, **must verify** to proceed |
| `aal2` | `aal2` | Fully authenticated with MFA |

#### 4. List and Unenroll Factors

```ts
const { data } = await supabase.auth.mfa.listFactors()
console.log(data?.totp)   // array of enrolled TOTP factors

await supabase.auth.mfa.unenroll({ factorId })
```

#### Phone MFA

Beyond TOTP, MFA also supports **phone** (`factorType: 'phone'`, code via SMS/WhatsApp) and **WebAuthn**. The enroll/challenge/verify shape is the same.

#### Enforcing MFA in the Database

Pair the app-level check with an RLS policy so MFA cannot be bypassed by API:

```sql
create policy "Require aal2 for sensitive data"
on public.secrets for all
to authenticated
using ( (select auth.jwt() ->> 'aal') = 'aal2' );
```

### The Admin API (Server-Side User Management)

The Admin API performs privileged operations and **requires the `service_role` key** — use it only from trusted server environments (Edge Functions, API routes). Access it via `supabase.auth.admin` on a client created with the service role key.

```ts
import { createClient } from '@supabase/supabase-js'

const admin = createClient(URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
})
```

#### Create a User

`createUser()` does **not** send a confirmation email. Set `email_confirm: true` only when you are certain the address is legitimate.

```ts
const { data, error } = await admin.auth.admin.createUser({
  email: 'jane@example.com',
  password: 'temp-password',
  email_confirm: true,
  user_metadata: { full_name: 'Jane Doe' },
  app_metadata: { role: 'editor' },   // server-controlled, trusted in RLS
})
```

#### Invite a User

`inviteUserByEmail()` sends an invitation link and creates the user record. It requires the service role key.

```ts
await admin.auth.admin.inviteUserByEmail('newuser@example.com', {
  data: { invited_by: 'admin' },
  redirectTo: 'https://example.com/welcome',
})
```

#### List, Fetch, Update, Delete

```ts
// Paginated list
const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 50 })

// Fetch one
const { data: u } = await admin.auth.admin.getUserById(userId)

// Update (e.g. ban, confirm, change role)
await admin.auth.admin.updateUserById(userId, {
  app_metadata: { role: 'admin' },
  ban_duration: '24h',   // temporary ban; 'none' to lift
})

// Delete
await admin.auth.admin.deleteUser(userId)

// Generate a link without sending email (e.g. custom email provider)
const { data: link } = await admin.auth.admin.generateLink({
  type: 'magiclink',
  email: 'jane@example.com',
})
```

### Security Controls

#### Re-authentication for Sensitive Actions

Require a freshly verified identity before high-risk changes (password change, deleting account):

```ts
await supabase.auth.reauthenticate() // emails/SMSes a nonce
await supabase.auth.updateUser({ password: 'new-pw', nonce: '123456' })
```

#### CAPTCHA

Enable **hCaptcha** or **Cloudflare Turnstile** under **Authentication → Settings** to protect sign-up, sign-in, and OTP endpoints from bots. Pass the token client-side:

```ts
await supabase.auth.signInWithPassword({
  email, password,
  options: { captchaToken },
})
```

#### Rate Limits

Tune per-endpoint limits under **Authentication → Rate Limits**:

| Limit | Protects against |
|-------|------------------|
| Email send rate | Email bombing, spam |
| SMS send rate | SMS toll fraud |
| Token verification rate | OTP brute force |
| Sign-up rate | Mass fake-account creation |

#### Leaked-Password & Enumeration Protection

- **Leaked password protection** rejects passwords found in HaveIBeenPwned.
- **User enumeration protection** returns identical responses whether or not an account exists, so attackers cannot probe for valid emails.

### Auditing

`auth.users` exposes `last_sign_in_at`, `created_at`, and identity metadata. For richer audit trails, log auth events (via the dashboard's auth logs or by reacting to `onAuthStateChange` / Auth Hooks) into your own append-only table.

### Key Takeaways

- MFA uses **enroll → challenge → verify**; a verified factor upgrades the session to **`aal2`**. TOTP is free and on by default.
- Enforce MFA both in the app (`getAuthenticatorAssuranceLevel`) **and** in RLS (`auth.jwt() ->> 'aal' = 'aal2'`).
- The **Admin API** (`supabase.auth.admin.*`) needs the **service_role key** and must stay server-side; set trusted roles in **`app_metadata`**.
- Require **re-authentication** for sensitive actions and enable **CAPTCHA** on auth forms.
- Turn on **leaked-password protection**, **enumeration protection**, and tight **rate limits**, especially for SMS.
