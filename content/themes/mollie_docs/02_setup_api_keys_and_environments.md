# Mollie
## 2. Setup, API Keys & Environments

Before you can create a payment you need a Mollie account, an activated
website **profile**, and the right **API key** for the right environment. This
chapter covers account setup, the test/live model, key types, and how to
authenticate every request.

### Creating an account and a profile

1. Sign up at mollie.com and complete onboarding (business details, bank
   account, identity verification).
2. In the Dashboard, create a **website profile**. A profile represents one
   storefront/website and is identified by a `profileId` (format `pfl_...`).
3. Activate the **payment methods** you want (iDEAL, cards, PayPal, etc.). New
   accounts can use **Test mode** immediately while full activation is pending.

> A single Mollie account can hold **multiple profiles** (one per website). The
> profile determines branding on the hosted checkout and which methods apply.

### Test mode vs Live mode

Mollie has two fully separate environments that share the same API endpoints
but use different keys:

| Environment | API key prefix | Money moves? | Purpose |
|-------------|---------------|--------------|---------|
| **Test** | `test_...` | No real money | Development & QA |
| **Live** | `live_...` | Real money | Production |

The environment is determined entirely by **which key you use**. The base URL
(`https://api.mollie.com/v2/`) is identical for both. Test payments never touch
a real bank, and on the test checkout you can choose the resulting status
(paid, failed, expired, etc.) to exercise every code path.

### Finding your API keys

In the Dashboard, go to **Developers -> API keys**. You will see a **Test API
key** and (once your account is live) a **Live API key**. These are
organization-level keys tied to all of your profiles.

```bash
# Test
test_dHar4XY7LxsDOtmnkVtjNVWXLSlXsM

# Live
live_AbCdEf1234567890qrstuvwxyz98765
```

> **Never** commit keys to source control or expose them in client-side code.
> Treat them like passwords. If a key leaks, **revoke and roll it** from the
> Dashboard immediately.

### Types of API access

Mollie offers three ways to authenticate, used in different scenarios:

| Access type | Token format | Use case |
|-------------|-------------|----------|
| **API key** | `test_...` / `live_...` | Standard single-organization integrations |
| **Organization access token (OAT)** | `access_...` | Account-wide automation across profiles |
| **OAuth access token** | `access_...` | Acting on behalf of *other* organizations (Mollie Connect) |

For a normal merchant integration, the **API key** is all you need. When you
use an OAT or OAuth token, you must additionally specify `profileId` and a
`testmode` flag on requests, because those tokens are not tied to a single
profile or environment.

### Authenticating requests

Every request sends the key as a **Bearer token**:

```bash
curl -X GET https://api.mollie.com/v2/methods \
  -H "Authorization: Bearer test_dHar4XY7LxsDOtmnkVtjNVWXLSlXsM"
```

A 401 means the key is missing, malformed, or revoked. A 403 means the key is
valid but not allowed to perform that action (for example a test key trying a
live-only operation).

### Configuring the SDKs

Initialize the official client once and reuse it.

**Node.js / TypeScript**

```javascript
import { createMollieClient } from '@mollie/api-client';

const mollie = createMollieClient({
  apiKey: process.env.MOLLIE_API_KEY, // test_... or live_...
});
```

**PHP**

```php
<?php
use Mollie\Api\MollieApiClient;

$mollie = new MollieApiClient();
$mollie->setApiKey(getenv('MOLLIE_API_KEY'));
```

**Python**

```python
from mollie.api.client import Client

mollie = Client()
mollie.set_api_key(os.environ["MOLLIE_API_KEY"])
```

### Managing keys with environment variables

Keep keys out of code. Use environment variables and a per-environment config:

```bash
# .env.development
MOLLIE_API_KEY=test_dHar4XY7LxsDOtmnkVtjNVWXLSlXsM
APP_BASE_URL=https://abc123.ngrok.io

# .env.production
MOLLIE_API_KEY=live_AbCdEf1234567890qrstuvwxyz98765
APP_BASE_URL=https://shop.example.com
```

Switching environments should be a config change only, never a code change.

### Local development & webhooks

Webhooks require Mollie to reach a **publicly accessible HTTPS URL**. On
`localhost` that is impossible, so during development use a tunnel such as
**ngrok** or **Cloudflare Tunnel**:

```bash
ngrok http 3000
# -> https://abc123.ngrok.io  (use as your webhookUrl base)
```

You cannot use `localhost`, `127.0.0.1`, or non-HTTPS URLs as a `webhookUrl`.

### Verifying your setup

A quick smoke test that confirms authentication and connectivity:

```bash
curl -X GET https://api.mollie.com/v2/methods \
  -H "Authorization: Bearer $MOLLIE_API_KEY" | jq '._embedded.methods[].id'
```

This lists the active payment methods for the key's environment and profile.

### Key Takeaways

- A **profile** (`pfl_...`) represents one website; an account can have several.
- The environment is chosen by the **key prefix**: `test_` vs `live_`. Same
  base URL for both.
- Authenticate with a **Bearer** token on every request.
- Use **API keys** for normal integrations; OAT/OAuth (with `profileId` and
  `testmode`) for cross-organization or account-wide automation.
- Keep keys in **environment variables**, never in code; roll leaked keys.
- Use **ngrok / a tunnel** locally because webhooks need a public HTTPS URL.
