# Clerk
## 3. Prebuilt Components

Clerk's prebuilt **UI components** are the fastest way to add complete, secure auth flows. They render fully functional sign-in, sign-up, profile management, and session controls — already accessible, responsive, localized, and themeable. This document covers the components you will use most and how to wire them into a Next.js App Router app.

### The Component Families

Clerk components fall into a few groups.

| Group | Components | Purpose |
|-------|-----------|---------|
| **Authentication** | `<SignIn />`, `<SignUp />` | Full sign-in / sign-up flows |
| **Control** | `<SignedIn>`, `<SignedOut>`, `<Protect>` | Conditionally render by auth state |
| **Unstyled triggers** | `<SignInButton>`, `<SignUpButton>`, `<SignOutButton>`, `<SignUpButton>` | Buttons that open or link to flows |
| **User** | `<UserButton />`, `<UserProfile />` | Avatar menu and profile management |
| **Organization** | `<OrganizationSwitcher />`, `<OrganizationProfile />`, `<CreateOrganization />` | Team management (see doc 07) |

### SignIn and SignUp

`<SignIn />` and `<SignUp />` render the complete flows: identifier entry, password, OAuth buttons, MFA, email/phone verification, and error handling. They are typically mounted on dedicated **catch-all routes** so Clerk can manage internal sub-steps (such as verification screens) via the trailing path segments.

```tsx
// app/sign-in/[[...sign-in]]/page.tsx
import { SignIn } from '@clerk/nextjs'

export default function SignInPage() {
  return <SignIn />
}
```

```tsx
// app/sign-up/[[...sign-up]]/page.tsx
import { SignUp } from '@clerk/nextjs'

export default function SignUpPage() {
  return <SignUp />
}
```

The `[[...sign-in]]` **optional catch-all** segment is required — it lets Clerk render `/sign-in`, `/sign-in/factor-one`, `/sign-in/sso-callback`, and so on, all from the same page.

Point your environment variables at these routes so Clerk components know where to redirect:

```bash
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
```

### Control Components

Control components render their children based on the current auth state, with **no UI of their own**. They work in both Server and Client Components.

```tsx
import { SignedIn, SignedOut } from '@clerk/nextjs'

export default function Page() {
  return (
    <>
      <SignedIn>
        <p>Welcome back — you are signed in.</p>
      </SignedIn>
      <SignedOut>
        <p>Please sign in to continue.</p>
      </SignedOut>
    </>
  )
}
```

`<Protect>` extends this idea with authorization. It renders its children only when the user satisfies a role or permission condition, optionally showing a fallback:

```tsx
import { Protect } from '@clerk/nextjs'

export default function AdminPanel() {
  return (
    <Protect
      role="org:admin"
      fallback={<p>You do not have access to this panel.</p>}
    >
      <DangerousSettings />
    </Protect>
  )
}
```

You can also check a permission instead of a role: `<Protect permission="org:billing:manage">`.

### Trigger Buttons

The button components are **unstyled by default** and wrap whatever child you pass, so you can supply your own design system buttons. They control flow without you writing navigation logic.

```tsx
import {
  SignInButton,
  SignUpButton,
  SignOutButton,
} from '@clerk/nextjs'

export function AuthButtons() {
  return (
    <div className="flex gap-2">
      <SignInButton mode="modal">
        <button className="btn">Sign in</button>
      </SignInButton>

      <SignUpButton mode="redirect">
        <button className="btn btn-primary">Create account</button>
      </SignUpButton>

      <SignOutButton>
        <button className="btn">Log out</button>
      </SignOutButton>
    </div>
  )
}
```

The `mode` prop accepts `"redirect"` (navigate to the full page) or `"modal"` (open the flow in an overlay without leaving the page).

### UserButton

`<UserButton />` shows the signed-in user's avatar; clicking it opens a dropdown with account management, the option to manage the profile, switch sessions, and sign out. It is the standard control for an app header.

```tsx
import { UserButton } from '@clerk/nextjs'

export function Header() {
  return (
    <header className="flex justify-end p-4">
      <UserButton
        showName
        afterSignOutUrl="/"
      />
    </header>
  )
}
```

You can extend the menu with custom items and pages using `<UserButton.MenuItems>` and `<UserButton.UserProfilePage>`:

```tsx
<UserButton>
  <UserButton.MenuItems>
    <UserButton.Action
      label="Open billing"
      labelIcon={<BillingIcon />}
      onClick={() => router.push('/billing')}
    />
  </UserButton.MenuItems>
</UserButton>
```

### UserProfile

`<UserProfile />` is a full self-service account management page — emails, phone numbers, connected accounts, passwords, passkeys, MFA, and active devices. Mount it on its own catch-all route:

```tsx
// app/user-profile/[[...user-profile]]/page.tsx
import { UserProfile } from '@clerk/nextjs'

export default function UserProfilePage() {
  return <UserProfile />
}
```

### Theming and Appearance

Every component accepts an `appearance` prop. You can also set a global appearance on `<ClerkProvider>`. Clerk ships base themes (e.g., a dark theme) and exposes granular element-level overrides.

```tsx
import { ClerkProvider } from '@clerk/nextjs'
import { dark } from '@clerk/themes'

export default function RootLayout({ children }) {
  return (
    <ClerkProvider
      appearance={{
        baseTheme: dark,
        variables: { colorPrimary: '#6c47ff' },
        elements: {
          formButtonPrimary: 'bg-violet-600 hover:bg-violet-700',
          card: 'shadow-xl',
        },
      }}
    >
      {children}
    </ClerkProvider>
  )
}
```

`variables` set design tokens globally; `elements` target specific internal nodes by their stable class keys.

### Component Reference Summary

| Component | Renders UI? | Typical location |
|-----------|-------------|------------------|
| `<SignIn />` | Yes | `app/sign-in/[[...sign-in]]/page.tsx` |
| `<SignUp />` | Yes | `app/sign-up/[[...sign-up]]/page.tsx` |
| `<UserButton />` | Yes | App header |
| `<UserProfile />` | Yes | `app/user-profile/[[...user-profile]]/page.tsx` |
| `<SignedIn>` / `<SignedOut>` | No | Anywhere |
| `<Protect>` | No (gates children) | Anywhere |
| `<SignInButton>` etc. | Minimal | Header / CTAs |

### Key Takeaways

- Prebuilt components deliver complete, accessible auth flows with almost no code.
- Mount `<SignIn />`, `<SignUp />`, and `<UserProfile />` on **optional catch-all routes** (`[[...slug]]`) so Clerk can manage internal steps.
- `<SignedIn>` / `<SignedOut>` switch UI by auth state; `<Protect>` gates by **role or permission**.
- Trigger buttons are unstyled wrappers supporting `mode="redirect"` or `mode="modal"`.
- Use the `appearance` prop (with `variables` and `elements`) on `<ClerkProvider>` or any component to match your brand.
