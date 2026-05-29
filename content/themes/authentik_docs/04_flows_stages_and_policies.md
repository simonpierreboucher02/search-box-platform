# Authentik
## 4. Flows, Stages, and Policies: The Authentication Engine

Flows, stages, and policies are the heart of authentik. Together they form a **programmable authentication engine** that lets you describe exactly how a user logs in, enrolls, recovers an account, or logs out — without touching any application code. Mastering this trio is what separates a basic deployment from a tailored identity platform.

### The Three Primitives

| Primitive | Role | Analogy |
|-----------|------|---------|
| **Flow** | An ordered sequence of steps for a user journey | A recipe |
| **Stage** | A single verification or logic step | One recipe instruction |
| **Policy** | A yes/no gate evaluated dynamically | A condition checked before a step |

A **flow** binds **stages** in order. **Policies** are bound to flows or stages (and to bindings themselves) to decide, at runtime, whether a step is shown.

### Flows

A **flow** describes a complete user journey. authentik ships with sensible default flows you can clone and customize.

#### Flow designations

Each flow has a **designation** declaring its purpose so authentik knows when to use it:

| Designation | Purpose |
|-------------|---------|
| **Authentication** | Logging a user in |
| **Authorization** | Granting an app access after login (consent) |
| **Enrollment** | Self-service sign-up |
| **Recovery** | Forgotten-password / account recovery |
| **Unenrollment** | Account deletion |
| **Invalidation** | Logout / session invalidation |
| **Stage configuration** | Configuring an authenticator (e.g., enroll TOTP) |

#### Authentication flow behavior

A flow also has an **Authentication** requirement controlling who may run it:

- `none` — anyone (e.g., the login flow itself).
- `require_authenticated` — only logged-in users.
- `require_unauthenticated` — only anonymous users.
- `require_superuser` — admins only.

### Stages

A **stage** is one step. Bindings connect stages to a flow with an explicit **order** integer; lower numbers run first. Key stage types:

| Stage | What it does |
|-------|--------------|
| **Identification** | Asks for username/email; can offer sources & enrollment links |
| **Password** | Validates the user's password against a backend |
| **Authenticator Validation** | Prompts for MFA (TOTP, WebAuthn, SMS, email, static) |
| **Authenticator * (TOTP/WebAuthn/SMS/Static/Duo)** | Enrolls a new authenticator |
| **Prompt** | Renders custom form fields |
| **User Login** | Creates the actual session (the "you are now logged in" step) |
| **User Logout** | Ends the session |
| **User Write** | Persists user attributes (used in enrollment) |
| **Email** | Sends an email (recovery links, verification) |
| **Consent** | Shows the app authorization consent screen |
| **Deny** | Hard-stops the flow |
| **Captcha** | Bot protection |
| **Redirect** | Sends the user to another flow or URL |

#### Example: building a login flow

A typical interactive login flow binds stages like this:

| Order | Stage | Notes |
|-------|-------|-------|
| 10 | Identification | Collects username/email, links to recovery/enrollment |
| 20 | Password | Validates the password |
| 30 | Authenticator Validation | Requires MFA if a device exists |
| 100 | User Login | Establishes the session |

In 2026.5, the **Authenticator Validation stage** can now **throttle repeated failed attempts** for email and SMS OTP devices, hardening against brute force.

### Policies

A **policy** is, at its core, a yes/no gate. When bound to a stage or flow, a `True` result lets that step run; `False` skips or blocks it. Policies are **evaluated dynamically, right before** the gated object is presented — so the journey can branch in real time.

#### Policy types

| Policy type | Description |
|-------------|-------------|
| **Expression** | Run a Python snippet; `return True/False` |
| **Password** | Enforce complexity, length, HaveIBeenPwned checks |
| **Reputation** | Score by IP/username; block bad actors |
| **Event Matcher** | Match against audit events |
| **GeoIP / ASN** | Decide based on location or network |
| **Unique Password** | Prevent password reuse history |

#### Expression policy example: require MFA for admins

```python
# Bound BEFORE the Authenticator Validation stage.
# If user is an admin, force MFA; otherwise skip the stage.
if ak_is_group_member(request.user, name="admins"):
    return True   # show the MFA stage
return False      # skip MFA for non-admins
```

#### Expression policy example: block by reputation and geography

```python
# Deny if reputation score is too low OR connecting from outside allowed countries.
allowed = {"US", "CA", "DE"}
score = request.context.get("pb_reputation", 0)
country = request.context.get("geoip", {}).get("country", "")

if score <= -5:
    ak_message("Access temporarily blocked.")
    return False
return country in allowed
```

### Bindings: How Everything Connects

**Bindings** are first-class objects. There are two kinds:

1. **Flow-Stage Bindings** — attach a stage to a flow at a given `order`.
2. **Policy Bindings** — attach a policy to a flow, a stage, or even a stage binding.

Policy bindings carry useful options:

- **Negate** — invert the policy result.
- **Enabled** — toggle without deleting.
- **Order** — evaluation order among multiple policies.
- **Timeout** — max seconds before the policy is treated as failed.

### The Flow Context

As a flow runs, authentik maintains a **flow context** dictionary (`context` / `request.context`). Stages read and write it, and policies inspect it to make decisions. Common keys include `pending_user`, `prompt_data`, `geoip`, `auth_method`, and `application`. A **Prompt** stage writes user input into `prompt_data`; a **User Write** stage reads it back to save the user.

```python
# Expression policy reading prompt data captured earlier in the flow
email = context.get("prompt_data", {}).get("email", "")
return email.endswith("@example.com")
```

### Stage flow_set: Stages Triggering Sub-Flows

A powerful pattern: configuration stages (like enrolling an authenticator) can be reached from a validation stage. If the **Authenticator Validation** stage finds the user has no MFA device, it can launch a bound **configuration flow** so the user sets one up — all within the same journey.

### Default Flows and Brands

authentik ships defaults such as `default-authentication-flow`, `default-invalidation-flow`, and `default-provider-authorization-implicit-consent`. The active **Brand** maps these defaults to domains, so different domains can present different login experiences. Clone a default flow before editing so you can always fall back.

### Key Takeaways

- The engine is three primitives: **Flows** (ordered journeys), **Stages** (steps), and **Policies** (dynamic yes/no gates).
- A flow's **designation** tells authentik when to use it (authentication, enrollment, recovery, etc.).
- **Bindings** connect stages to flows (with `order`) and policies to flows/stages (with negate/order/timeout).
- **Expression policies** branch the journey in real time using the **flow context**.
- Clone the **default flows** before customizing, and let **Brands** map defaults to domains.
