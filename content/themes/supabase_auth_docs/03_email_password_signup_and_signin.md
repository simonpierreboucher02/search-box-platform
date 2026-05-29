# Supabase Auth
## 3. Email/Password Sign-up & Sign-in

Email and password is the most familiar authentication method and a good way to understand the full Supabase Auth lifecycle: account creation, email confirmation, sign-in, password reset, and email change. This chapter walks through each step with real `supabase-js` v2 code and the relevant dashboard settings.

### Enabling Email Auth

In the dashboard, **Authentication → Providers → Email** controls this method. The two settings you will adjust most:

- **Enable Email provider** — turns email/password on.
- **Confirm email** — when on (recommended for production), new sign-ups must click a confirmation link before a session is issued.

### Signing Up a New User

Call `signUp()` with an email and password. The shape of the response depends on whether email confirmation is enabled.

```ts
const { data, error } = await supabase.auth.signUp({
  email: 'jane@example.com',
  password: 'a-strong-password',
  options: {
    // Custom claims stored on the user (visible to the user — never trust for authz)
    data: { full_name: 'Jane Doe', plan: 'free' },
    // Where the confirmation link redirects after the user clicks it
    emailRedirectTo: 'https://example.com/welcome',
  },
})

if (error) {
  console.error('Sign-up failed:', error.message)
}
```

**Confirmation behaviour:**

| "Confirm email" setting | `data.user` | `data.session` | Next step |
|-------------------------|-------------|----------------|-----------|
| Enabled (default) | populated | `null` | User clicks the emailed link |
| Disabled | populated | populated | User is signed in immediately |

> **Security note:** when confirmation is enabled and the email already exists, Supabase returns an obfuscated user object (with no identities) instead of an error, to prevent **user enumeration**. Check `data.user?.identities?.length === 0` to detect "already registered".

### Signing In an Existing User

```ts
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'jane@example.com',
  password: 'a-strong-password',
})

if (error) {
  // e.g. "Invalid login credentials" or "Email not confirmed"
  console.error(error.message)
} else {
  console.log('Signed in:', data.user.id)
  console.log('Access token:', data.session.access_token)
}
```

`signInWithPassword` returns both a `user` and a `session` on success. The deprecated v1 `signIn()` method has been replaced by explicit, type-safe methods like this one.

### Signing Out

```ts
// Default: revoke the session globally on the server and clear local storage
await supabase.auth.signOut()

// Scope options
await supabase.auth.signOut({ scope: 'local' })  // this device only
await supabase.auth.signOut({ scope: 'global' }) // all devices (default)
await supabase.auth.signOut({ scope: 'others' }) // all OTHER sessions
```

### Resending the Confirmation Email

If a user never received (or lost) the confirmation email:

```ts
const { error } = await supabase.auth.resend({
  type: 'signup',
  email: 'jane@example.com',
  options: { emailRedirectTo: 'https://example.com/welcome' },
})
```

### Password Reset Flow

Resetting a forgotten password is a two-step flow: request a recovery email, then update the password once the user returns.

**Step 1 — request the recovery email:**

```ts
const { error } = await supabase.auth.resetPasswordForEmail(
  'jane@example.com',
  { redirectTo: 'https://example.com/account/update-password' }
)
```

**Step 2 — on the redirect page, the user is in a `PASSWORD_RECOVERY` state.** Update their password:

```ts
supabase.auth.onAuthStateChange(async (event) => {
  if (event === 'PASSWORD_RECOVERY') {
    const newPassword = prompt('Enter your new password')
    const { error } = await supabase.auth.updateUser({ password: newPassword! })
    if (!error) console.log('Password updated')
  }
})
```

With the **PKCE flow**, the recovery link contains a `code`; exchange it for a session before calling `updateUser`:

```ts
await supabase.auth.exchangeCodeForSession(window.location.href)
await supabase.auth.updateUser({ password: newPassword })
```

### Changing Email or Password While Signed In

```ts
// Change password (requires an active session)
await supabase.auth.updateUser({ password: 'new-strong-password' })

// Change email — sends confirmation to BOTH old and new addresses by default
await supabase.auth.updateUser({ email: 'new-jane@example.com' })

// Update user metadata
await supabase.auth.updateUser({ data: { full_name: 'Jane A. Doe' } })
```

For extra security you can require recent re-authentication before a password change via `supabase.auth.reauthenticate()`, which emails a nonce the user must supply.

### Enforcing Password Strength

Configure password policy under **Authentication → Providers → Email**:

- **Minimum password length** (default 6; raise to at least 8–12).
- **Password requirements** — require lowercase, uppercase, digits, and symbols.
- **Leaked password protection** — rejects passwords found in the HaveIBeenPwned database.

Client-side validation should mirror these rules for good UX, but the server is the source of truth.

### A Complete Sign-up Form (React)

```tsx
import { useState } from 'react'
import { supabase } from './supabaseClient'

export function SignUpForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) return setMessage(error.message)
    if (data.user?.identities?.length === 0) {
      setMessage('This email is already registered.')
    } else {
      setMessage('Check your inbox to confirm your account.')
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
      <input type="password" value={password} onChange={e => setPassword(e.target.value)} required />
      <button type="submit">Sign up</button>
      <p>{message}</p>
    </form>
  )
}
```

### Common Errors

| Message | Cause | Fix |
|---------|-------|-----|
| `Invalid login credentials` | Wrong email/password, or account not confirmed | Verify input; check confirmation status |
| `Email not confirmed` | Confirmation required but not completed | Use `resend()` |
| `User already registered` | Duplicate sign-up (when enumeration protection is off) | Direct user to sign-in |
| `Password should be at least N characters` | Below the configured minimum | Enforce client-side too |

### Key Takeaways

- `signUp()` creates the account; whether a session is returned depends on the **Confirm email** setting.
- Detect "already registered" via an **empty `identities` array**, not an error (enumeration protection).
- `signInWithPassword()` returns both `user` and `session`; the legacy `signIn()` is deprecated.
- Password reset is **two steps**: `resetPasswordForEmail()` then `updateUser({ password })` in the recovery state.
- Harden accounts with **minimum length, complexity rules, and leaked-password protection** in the dashboard.
