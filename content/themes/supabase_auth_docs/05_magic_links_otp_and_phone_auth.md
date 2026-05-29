# Supabase Auth
## 5. Magic Links, OTP & Phone Auth

Passwordless authentication removes the burden of remembering a password. Supabase supports three closely related passwordless methods: **magic links** (a clickable email link), **email OTP** (a one-time numeric code), and **phone OTP** (a code delivered by SMS or WhatsApp). All three are built on the same `signInWithOtp` / `verifyOtp` pair. This chapter explains how each works and when to use it.

### One Method, Two Presentations

The `signInWithOtp` method is the entry point for passwordless email sign-in. Despite the "OTP" name, **it sends a magic link by default**. Magic links and email OTPs share the same backend implementation — the only difference is the content of the email template:

- To send a **magic link**, the template includes `{{ .ConfirmationURL }}`.
- To send a **numeric code**, edit the template (in **Authentication → Email Templates → Magic Link**) to include `{{ .Token }}` instead.

### Email Magic Link

```ts
const { error } = await supabase.auth.signInWithOtp({
  email: 'jane@example.com',
  options: {
    emailRedirectTo: 'https://example.com/auth/callback',
    // shouldCreateUser: false  // set false to block sign-ups via this flow
  },
})
// User receives an email; clicking the link returns them to emailRedirectTo
```

By default, `signInWithOtp` **creates the user** if they do not already exist. Set `shouldCreateUser: false` to restrict the flow to existing accounts (useful for invite-only apps).

When the user clicks the link, they land on `emailRedirectTo` carrying a `code` (PKCE) which you exchange for a session:

```ts
// on /auth/callback
await supabase.auth.exchangeCodeForSession(window.location.href)
```

### Email OTP (numeric code)

After editing the email template to send `{{ .Token }}`, the same `signInWithOtp` call delivers a 6-digit code. Verify it with `verifyOtp`:

```ts
// Step 1: request the code
await supabase.auth.signInWithOtp({ email: 'jane@example.com' })

// Step 2: user types the code; verify it
const { data, error } = await supabase.auth.verifyOtp({
  email: 'jane@example.com',
  token: '123456',
  type: 'email',   // for email sign-in/sign-up codes
})
if (!error) console.log('Signed in:', data.session?.user.id)
```

### Email `verifyOtp` Types

`verifyOtp` is shared across several email flows. Choose the right `type`:

| `type` | When to use |
|--------|-------------|
| `email` | Sign-up / sign-in OTP sent to the user's email |
| `recovery` | Code from a password-reset request |
| `invite` | Code from an invitation email |
| `email_change` | Verifying a new email during an email update |

> The older `signup` and `magiclink` types are **deprecated** — use `email` instead.

### Phone (SMS) OTP

Phone auth requires an SMS provider. Configure one (Twilio, MessageBird, Vonage, Textlocal, or Twilio Verify) under **Authentication → Providers → Phone**, then enable the phone provider.

```ts
// Step 1: send the SMS code
await supabase.auth.signInWithOtp({
  phone: '+15551234567',   // E.164 format
})

// Step 2: verify within ~60 seconds
const { data, error } = await supabase.auth.verifyOtp({
  phone: '+15551234567',
  token: '123456',
  type: 'sms',
})
```

The user receives an SMS containing a 6-digit PIN that must be verified within the configured window (default 60 seconds).

### Phone `verifyOtp` Types

| `type` | When to use |
|--------|-------------|
| `sms` | Sign-up / sign-in OTP sent via SMS |
| `phone_change` | Verifying a new phone number during a phone update |

### WhatsApp Delivery

When using **Twilio** as the provider you can deliver codes over WhatsApp instead of SMS by setting the message channel in the provider configuration. The client code is identical — only the delivery channel changes.

### Anonymous Sign-in

For "try before you sign up" experiences, create a temporary anonymous user with no email or phone. The user gets a real session and id, and you can later "upgrade" them to a permanent account by adding an email/password or OAuth identity.

```ts
// Enable Anonymous sign-ins in the dashboard first
const { data, error } = await supabase.auth.signInAnonymously()
console.log('Anonymous user id:', data.user?.id)

// Later, convert to a permanent account:
await supabase.auth.updateUser({ email: 'jane@example.com' })
// (a confirmation email links the anonymous account to the new identity)
```

Anonymous users carry the `is_anonymous` claim in their JWT, which you can branch on inside RLS policies.

### A Passwordless Email Flow (React)

```tsx
import { useState } from 'react'
import { supabase } from './supabaseClient'

export function MagicLinkForm() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  async function send(e: React.FormEvent) {
    e.preventDefault()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    if (!error) setSent(true)
  }

  if (sent) return <p>Check your email for a sign-in link.</p>
  return (
    <form onSubmit={send}>
      <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
      <button type="submit">Send magic link</button>
    </form>
  )
}
```

### Rate Limits & Abuse Protection

Passwordless flows are sensitive to abuse (email/SMS bombing, toll fraud). Supabase enforces configurable rate limits per project:

- **Email send rate** — limits how many sign-in emails go out per hour.
- **SMS send rate** — protects against costly SMS toll fraud; cap it aggressively.
- **OTP expiry** — keep email OTP lifetimes short (the recommended maximum is **one hour**, ideally far less).
- **OTP length** — increase from the default for higher entropy on sensitive apps.

Configure these under **Authentication → Rate Limits** and **Authentication → Providers**. Always enable a **CAPTCHA** (hCaptcha or Cloudflare Turnstile) on passwordless forms to deter automated abuse.

### Choosing the Right Method

| Method | Best for | Trade-off |
|--------|----------|-----------|
| Magic link | Desktop web, low friction | Requires switching to the inbox; links can break across devices |
| Email OTP | Mobile web, cross-device | User must copy a code |
| Phone OTP | High-trust, mobile-first apps | SMS cost and toll-fraud risk |
| Anonymous | Onboarding / trials | Must be upgraded before data is durable |

### Key Takeaways

- `signInWithOtp` powers magic links **and** OTP; the email template (`{{ .ConfirmationURL }}` vs `{{ .Token }}`) decides which is sent.
- Verify codes with **`verifyOtp`**, choosing the correct `type` (`email`, `sms`, `recovery`, `invite`, `email_change`, `phone_change`).
- Set `shouldCreateUser: false` to make passwordless flows **sign-in only**.
- **Phone OTP** needs a configured SMS provider and is vulnerable to toll fraud — cap SMS rate limits and require CAPTCHA.
- **Anonymous sign-in** enables friction-free onboarding and can be upgraded to a permanent identity later.
