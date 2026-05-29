# Paddle
## 2. Setup, API Keys & the Sandbox

Before you write a line of integration code, you need accounts, credentials, and a clear understanding of how Paddle separates **server-side** access from **client-side** access. Getting this right is the foundation for a secure integration.

### Step 1: Create Your Accounts

Paddle gives you two completely independent environments, each with its own login:

| Environment | Dashboard URL                  | Purpose                          |
|-------------|--------------------------------|----------------------------------|
| Sandbox     | `sandbox-vendors.paddle.com`   | Build and test with fake money.  |
| Live        | `vendors.paddle.com`           | Real customers, real money.      |

Create the **sandbox account first**. It is free, instant, and never touches real payments. The live account requires a **website/seller verification review** by Paddle before you can take real money, so start that process early but develop against sandbox in the meantime.

### Step 2: Understand the Two Credential Types

Paddle deliberately splits access into two kinds of credential. Confusing them is the most common security mistake new integrators make.

| Credential          | Where it lives   | Format            | Can it read your data? |
|---------------------|------------------|-------------------|------------------------|
| **API key**         | Backend only     | `pdl_..._apikey_` | Yes — full access      |
| **Client-side token** | Frontend (public) | `..._client_token_` | No — checkout only   |

- An **API key** is a **secret**. It authorizes server-to-server calls to the Paddle API and can read and write everything. Treat it like a database password.
- A **client-side token** is **publishable**. It is designed to be embedded in browser/mobile code. It can open checkouts and read public catalog data, but it cannot list customers or transactions. It is safe to ship to the client.

Both are created and managed under **Paddle > Developer Tools > Authentication**.

### Key Format and Prefixes

Keys created after May 6, 2025 follow a standard format that always begins with `pdl_`:

- **Sandbox API key** contains `sdbx_` (e.g. `pdl_sdbx_apikey_...`).
- **Live API key** contains `live_` (e.g. `pdl_live_apikey_...`).
- **Sandbox client-side token** starts with `test_`.
- **Live client-side token** starts with `live_`.

The markers let you tell at a glance which environment a credential belongs to — useful for catching the classic "wrong environment" bug.

### Step 3: Store Credentials Securely

Never hardcode an API key or commit it to version control. Use environment variables or a secrets manager.

```bash
# .env (never commit this file)
PADDLE_API_KEY=pdl_sdbx_apikey_xxxxxxxxxxxxxxxxxxxxxxxxxx
PADDLE_CLIENT_TOKEN=test_xxxxxxxxxxxxxxxxxxxxxxxxxx
PADDLE_WEBHOOK_SECRET=pdl_ntfset_xxxxxxxxxxxxxxxxxxxx
PADDLE_ENV=sandbox
```

The **client-side token** is the only credential that intentionally ends up in browser code. The API key and webhook secret must stay server-side.

### Step 4: Make Your First API Call

The API uses standard REST over HTTPS with Bearer authentication. Confirm your key works by listing products:

```bash
curl https://sandbox-api.paddle.com/products \
  -H "Authorization: Bearer $PADDLE_API_KEY"
```

A successful response wraps results in a `data` array and includes a `meta` object:

```json
{
  "data": [],
  "meta": {
    "request_id": "f3e9...c2",
    "pagination": {
      "per_page": 50,
      "next": "https://sandbox-api.paddle.com/products?after=pro_01h...",
      "has_more": false,
      "estimated_total": 0
    }
  }
}
```

### The Base URL Pattern

Every endpoint shares the same base URL per environment. Switching to production is a one-line change.

```bash
# Sandbox
https://sandbox-api.paddle.com/{resource}

# Live
https://api.paddle.com/{resource}
```

A common pattern is to derive the base URL from an environment variable:

```js
const BASE_URL =
  process.env.PADDLE_ENV === "live"
    ? "https://api.paddle.com"
    : "https://sandbox-api.paddle.com";
```

### Step 5: Initialize Paddle.js on the Frontend

Client-side, you load Paddle.js and initialize it with your client-side token. In sandbox, you must also call `Paddle.Environment.set("sandbox")` **before** initializing.

```html
<script src="https://cdn.paddle.com/paddle/v2/paddle.js"></script>
<script>
  // Only for sandbox — omit in production
  Paddle.Environment.set("sandbox");

  Paddle.Initialize({
    token: "test_xxxxxxxxxxxxxxxxxxxxxxxxxx" // client-side token
  });
</script>
```

### API Conventions You Should Know

- **Versioning** — Pass `Paddle-Version: 1` as a header to pin the API version and avoid surprises from changes.
- **Content type** — Send `Content-Type: application/json` on write requests.
- **Idempotency** — Pass an `Idempotency-Key` header on `POST` requests to safely retry without creating duplicates.
- **Pagination** — Use the cursor in `meta.pagination.next` (the `after` parameter) rather than page numbers.
- **Errors** — Errors return a structured `error` object with a `type`, `code`, and human-readable `detail`.

A more complete request looks like:

```bash
curl https://sandbox-api.paddle.com/products \
  -H "Authorization: Bearer $PADDLE_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Paddle-Version: 1" \
  -H "Idempotency-Key: $(uuidgen)"
```

### Sandbox Testing Tips

- Use Paddle's **test card numbers** (provided in the sandbox docs) to simulate successful and failed payments.
- Sandbox issues **no real charges** and sends real webhooks, so it is ideal for end-to-end testing.
- Sandbox and live data are fully isolated — products you create in sandbox do not appear in live.

### Key Takeaways

- Create the **sandbox account first** (`sandbox-vendors.paddle.com`); live requires a verification review.
- **API keys are secrets** (full access, server-side only); **client-side tokens are publishable** (checkout only).
- Key prefixes (`pdl_`, `sdbx_`, `live_`, `test_`) tell you the credential type and environment at a glance.
- Authenticate server calls with `Authorization: Bearer {API_KEY}` against `sandbox-api.paddle.com` or `api.paddle.com`.
- Pin the API version with `Paddle-Version: 1` and use `Idempotency-Key` on writes.
- Initialize Paddle.js with the **client-side token**, and call `Paddle.Environment.set("sandbox")` while testing.
