# Firebase Authentication
## 10. Production Best Practices

You've learned every Firebase Auth flow. This final chapter is the operational checklist for running authentication **in production**: security hardening, session and token strategy, error handling, monitoring, cost control, testing, and compliance. Treat it as the gate you pass before going live.

### The Production Security Checklist

| Area | Requirement |
| --- | --- |
| Token verification | All backends verify ID tokens with the Admin SDK; never trust client `uid`s |
| Authorized domains | Only your real domains are in the allowlist |
| Service-account keys | Stored in a secret manager, rotated, never in git |
| App Check | Enabled and **enforced** on Auth, Firestore, Storage, Functions |
| Email enumeration protection | Left enabled |
| Password policy | Configured (length + character classes) |
| SMS region policy | Allowlist limited to served regions |
| MFA | Available, required for privileged roles |
| Security Rules | Deny-by-default, tested, no `allow ... if true` on writes |
| Token revocation | Wired to password-change / compromise events |

### Defense in Depth

No single control is sufficient. Layer them:

```
Client (App Check) ─> Firebase Auth (enumeration protection, password policy, MFA)
        │
        ├─> Security Rules (deny-by-default, claim checks)   [direct DB/Storage]
        │
        └─> Your backend (verifyIdToken + checkRevoked + RBAC) [API access]
```

The client is **never** a trust boundary. Every privileged action is re-checked on the server or in Security Rules.

### Token & Session Strategy

- **ID tokens expire after ~1 hour** and refresh automatically; design clients to call `getIdToken()` (which returns a cached, auto-refreshed token) per request rather than caching the raw string indefinitely.
- For **SPAs/APIs**, send `Authorization: Bearer <idToken>` and verify per request.
- For **SSR apps**, prefer **session cookies** (`createSessionCookie` / `verifySessionCookie`) with `HttpOnly`, `Secure`, `SameSite` set, and `checkRevoked: true` on sensitive routes.
- **Revoke refresh tokens** on password change, role downgrade, or reported compromise; check revocation where it matters.

```js
// Robust per-request verification with revocation on sensitive routes
const decoded = await getAuth().verifyIdToken(idToken, /* checkRevoked */ true);
```

### Robust Client Error Handling

Map error codes to user-friendly, non-leaky messages and add retry/backoff for transient failures:

```js
function authErrorMessage(code) {
  const map = {
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/too-many-requests": "Too many attempts. Please wait and retry.",
    "auth/network-request-failed": "Network problem. Check your connection.",
    "auth/user-disabled": "This account has been disabled.",
    "auth/requires-recent-login": "Please sign in again to continue.",
  };
  return map[code] || "Something went wrong. Please try again.";
}
```

Never echo raw provider errors to users (information leakage) or to logs without scrubbing PII.

### Monitoring & Observability

- Enable **Firebase / Google Cloud audit logging** for auth admin actions.
- Track **sign-in success/failure rates**, MFA challenge rates, and **token verification errors** in your backend metrics.
- Alert on spikes in `auth/too-many-requests`, failed verifications, or SMS volume (possible fraud).
- Use **blocking functions** (Identity Platform) to log or reject anomalous sign-ups in real time.

### Cost Control

| Cost driver | Control |
| --- | --- |
| **SMS (phone/MFA)** | SMS region allowlist, App Check, prefer TOTP over SMS, test phone numbers in dev |
| **Identity Platform MAU** | Monitor monthly active users; understand free-tier thresholds |
| **Abuse traffic** | App Check + reCAPTCHA Enterprise to block bots before they cost you |

SMS toll fraud (SMS pumping) is the most common surprise bill — lock down regions and require App Check on phone flows.

### Testing Strategy

- Use the **Auth Emulator** for local and CI tests; it sends no real email/SMS and resets between runs.
- Point client and Admin SDK at the emulator (`connectAuthEmulator`, `FIREBASE_AUTH_EMULATOR_HOST`).
- Test the **unhappy paths**: expired tokens, revoked tokens, MFA-required, account-linking collisions, disabled users.
- Test **Security Rules** with the emulator's rules-testing library to assert both allowed and denied access.

```js
// Example: jest test against the Auth emulator
import { connectAuthEmulator, getAuth, signInAnonymously } from "firebase/auth";

beforeAll(() => connectAuthEmulator(getAuth(), "http://127.0.0.1:9099"));

test("anonymous sign-in works", async () => {
  const cred = await signInAnonymously(getAuth());
  expect(cred.user.isAnonymous).toBe(true);
});
```

### Account Lifecycle & Compliance

- **Account deletion**: support self-service deletion (`deleteUser`) and server-side deletion for GDPR/CCPA "right to erasure" requests; cascade-delete related data.
- **Data export**: provide user data export where required; the Admin SDK can export account records.
- **Consent & ToS**: surface `tosUrl` / `privacyPolicyUrl` (e.g., in FirebaseUI) and record consent.
- **Audit trail**: keep an auditable log of role/claim changes and admin actions.
- **Data residency**: for regulated workloads, review Identity Platform terms and regional options.

### Deployment & Operations

- Use **separate Firebase projects** per environment (dev / staging / prod) — never share auth state across them.
- Manage Security Rules and configuration **as code** and deploy via CI (`firebase deploy`).
- **Rotate** service-account keys and OAuth client secrets periodically.
- Keep SDKs **current** — security fixes and new features (MFA, App Check) ship in updates; check the JS SDK release notes.
- Document an **incident runbook**: how to revoke tokens, disable accounts, and rotate secrets under pressure.

### Pre-Launch Go-Live Checklist

1. All backends verify ID tokens; Security Rules are deny-by-default and tested.
2. App Check enforced; authorized domains correct; secrets in a vault.
3. MFA available; password policy and enumeration protection on.
4. SMS region policy locked; test numbers removed from prod.
5. Error handling, monitoring, and alerting in place.
6. Separate prod project; rules/config deployed via CI; SDKs current.
7. Account deletion, data export, and consent flows implemented.

### Key Takeaways

- Production auth is **defense in depth**: App Check + Auth protections + Security Rules + backend verification — the client is never trusted.
- Choose a deliberate **token/session strategy** (Bearer ID tokens for APIs, HttpOnly session cookies for SSR) and wire **revocation** to sensitive events.
- Control costs by curbing **SMS** (region allowlist, App Check, prefer TOTP) and blocking bots before they bill you.
- Test against the **Auth Emulator** including unhappy paths and Security Rules; use **separate projects per environment**.
- Address **compliance**: self-service deletion, data export, consent, audit trails, and data residency.
- Keep **SDKs current**, **rotate secrets**, and maintain an **incident runbook** before go-live.
