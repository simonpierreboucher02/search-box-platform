# Lemon Squeezy
## 7. License Key Management & the License API

For desktop apps, mobile apps, plugins, and any software distributed outside a browser session, Lemon Squeezy provides **license keys**. This chapter covers enabling licensing on a variant, the **management endpoints** (part of the main JSON:API), and the **License API** — a separate, unauthenticated, form-encoded API your client app calls to **activate**, **validate**, and **deactivate** keys.

### Two Distinct APIs

| API | Base / shape | Auth | Purpose |
|-----|--------------|------|---------|
| License **management** | `/v1/license-keys`, JSON:API | Bearer API key (server-side) | List, retrieve, update keys; manage instances |
| **License API** | `/v1/licenses/*`, JSON + form-encoded | **No API key** | Your app activates/validates/deactivates keys |

This split is intentional: the License API is meant to be called from your distributed client (where you can't safely embed a secret key), so it uses the license key itself as the credential.

### Enabling License Keys

License keys are configured per **variant**. In the dashboard, enable "License keys" on the variant and set:

- **Activation limit** — How many instances (devices/installs) a single key may activate (or unlimited).
- **Key length / expiration** — Optional expiry, and whether the key inherits the subscription's lifecycle.

When a customer buys that variant, a **license key** is issued and delivered (email + order confirmation + `license_key_created` webhook). Variants where `has_license_keys = true` (chapter 3) drive this.

### The License Key Object (Management API)

```bash
curl "https://api.lemonsqueezy.com/v1/license-keys?filter[store_id]=1" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

```json
{
  "data": {
    "type": "license-keys",
    "id": "6001",
    "attributes": {
      "store_id": 1,
      "customer_id": 333,
      "order_id": 777,
      "order_item_id": 901,
      "product_id": 10,
      "user_name": "Jane Doe",
      "user_email": "jane@example.com",
      "key": "38B1460A-5104-4067-A91D-77B872934D51",
      "key_short": "38B1...4D51",
      "activation_limit": 3,
      "instances_count": 1,
      "disabled": 0,
      "status": "active",
      "status_formatted": "Active",
      "expires_at": null,
      "created_at": "2026-05-20T14:05:00.000000Z"
    }
  }
}
```

Key fields: **`key`** (the full license string), **`activation_limit`**, **`instances_count`** (how many activations are in use), **`status`** (`active`, `inactive`, `expired`, `disabled`), and **`expires_at`**.

### Managing Keys & Instances (Server-Side)

Update a key — for example to disable it or change its activation limit:

```bash
curl -X PATCH "https://api.lemonsqueezy.com/v1/license-keys/6001" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY" \
  -d '{
    "data": {
      "type": "license-keys",
      "id": "6001",
      "attributes": { "activation_limit": 5, "disabled": false }
    }
  }'
```

List the **instances** (activations) of a key:

```bash
curl "https://api.lemonsqueezy.com/v1/license-key-instances?filter[license_key_id]=6001" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

Each instance has an **`id`**, a **`name`** (the `instance_name` chosen at activation), and timestamps. Each activation consumes one slot against the `activation_limit`.

### The License API: Activate / Validate / Deactivate

These three endpoints are what your **client application** calls. All requests:

- Go to `https://api.lemonsqueezy.com/v1/licenses/...`
- Send `Accept: application/json`
- Use `Content-Type: application/x-www-form-urlencoded` for the POST body
- **Do not** require the Bearer API key — the license key is the credential
- Work in test mode if the key was issued in test mode

#### 1. Activate

Call this once per device/install. It creates an **instance** and returns its `id`, which you must persist locally for later validate/deactivate calls.

```bash
curl -X POST "https://api.lemonsqueezy.com/v1/licenses/activate" \
  -H "Accept: application/json" \
  -d "license_key=38B1460A-5104-4067-A91D-77B872934D51" \
  -d "instance_name=Jane's MacBook Pro"
```

```json
{
  "activated": true,
  "error": null,
  "license_key": {
    "id": 6001,
    "status": "active",
    "key": "38B1460A-5104-4067-A91D-77B872934D51",
    "activation_limit": 3,
    "activation_usage": 1,
    "expires_at": null
  },
  "instance": {
    "id": "f6a8...c3",
    "name": "Jane's MacBook Pro",
    "created_at": "2026-05-20T14:10:00.000000Z"
  },
  "meta": {
    "store_id": 1,
    "product_id": 10,
    "variant_id": 100,
    "customer_id": 333,
    "customer_name": "Jane Doe",
    "customer_email": "jane@example.com"
  }
}
```

> Save **`instance.id`** in your app's local config — it is required to validate and deactivate this specific activation. If `activated` is `false`, inspect `error` (e.g., activation limit reached, key disabled/expired).

#### 2. Validate

Call on app launch (and periodically) to confirm the key — and optionally a specific instance — is still good:

```bash
# Validate the key alone
curl -X POST "https://api.lemonsqueezy.com/v1/licenses/validate" \
  -H "Accept: application/json" \
  -d "license_key=38B1460A-5104-4067-A91D-77B872934D51"

# Validate a specific activation
curl -X POST "https://api.lemonsqueezy.com/v1/licenses/validate" \
  -H "Accept: application/json" \
  -d "license_key=38B1460A-5104-4067-A91D-77B872934D51" \
  -d "instance_id=f6a8...c3"
```

```json
{
  "valid": true,
  "error": null,
  "license_key": { "id": 6001, "status": "active", "activation_usage": 1, "expires_at": null },
  "instance": { "id": "f6a8...c3", "name": "Jane's MacBook Pro" },
  "meta": { "store_id": 1, "product_id": 10, "variant_id": 100, "customer_email": "jane@example.com" }
}
```

#### 3. Deactivate

Free a slot (e.g., the user moves to a new machine) by deactivating an instance. This decrements `activation_usage`:

```bash
curl -X POST "https://api.lemonsqueezy.com/v1/licenses/deactivate" \
  -H "Accept: application/json" \
  -d "license_key=38B1460A-5104-4067-A91D-77B872934D51" \
  -d "instance_id=f6a8...c3"
```

```json
{ "deactivated": true, "error": null,
  "license_key": { "id": 6001, "status": "active", "activation_usage": 0 } }
```

### A Client Validation Flow (JavaScript)

```js
const LICENSE_API = "https://api.lemonsqueezy.com/v1/licenses";

async function lic(endpoint, params) {
  const res = await fetch(`${LICENSE_API}/${endpoint}`, {
    method: "POST",
    headers: { "Accept": "application/json" },
    body: new URLSearchParams(params),
  });
  return res.json();
}

// First run on a new device
async function activate(key) {
  const r = await lic("activate", { license_key: key, instance_name: deviceName() });
  if (!r.activated) throw new Error(r.error);
  saveLocally({ key, instanceId: r.instance.id });
  return r;
}

// Every launch
async function checkLicense() {
  const { key, instanceId } = loadLocally();
  const r = await lic("validate", { license_key: key, instance_id: instanceId });
  if (!r.valid) lockApp(r.error);     // expired, disabled, or instance removed
}
```

### Subscription-Linked Licenses

When a license-enabled variant is also a subscription, the key's status follows the subscription lifecycle. If the subscription is cancelled/expires, the key's `status` reflects that, and a subsequent `validate` call returns `valid: false`. This lets you enforce active-subscription licensing without your own billing logic.

### Security Considerations

- **Never embed your Bearer API key in distributed software** — that key controls your whole account. The License API exists precisely so clients authenticate with the license key only.
- License keys deter casual sharing but are not unbreakable DRM. Combine activation limits, periodic online validation, and server-side feature gating for higher-value products.
- Validate on launch and on a sensible interval; cache the last-good result to tolerate brief offline periods, but re-check before the cache expires.

### Key Takeaways

- License keys are enabled **per variant**; purchase issues a key plus a `license_key_created` webhook.
- There are **two APIs**: a server-side **management API** (`/v1/license-keys`, Bearer, JSON:API) and a client-facing **License API** (`/v1/licenses/*`, no key, form-encoded JSON).
- The License API has three actions: **activate** (creates an instance — save `instance.id`), **validate**, and **deactivate** (frees a slot).
- Respect **`activation_limit`** vs. **`activation_usage`**; each activation is an instance.
- For subscription-linked keys, **validation follows the subscription lifecycle** automatically.
- **Never ship your Bearer API key** in client software — authenticate clients with the license key alone.
