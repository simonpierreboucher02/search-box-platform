# Lemon Squeezy
## 2. Setup, API Keys & the JSON:API Model

This chapter gets you from a fresh account to your first authenticated API call, and explains the **JSON:API** conventions that every Lemon Squeezy endpoint follows. Internalizing the request/response shape here will save you confusion in every later chapter.

### Account & Store Setup

1. Sign up at the Lemon Squeezy dashboard and verify your email.
2. Create a **store**. The store holds branding, default currency, and selling settings. You need at least one store before you can create products or generate API keys with meaningful scope.
3. Complete store onboarding (name, logo, support email). Payouts require connecting a payout method and completing identity/business verification before live mode is fully enabled.

### Creating API Keys

Navigate to **Settings » API** in the dashboard to create keys.

- **Test mode key** — Use in development and staging. Operates entirely against test data.
- **Live mode key** — Use only in production.

Both key types are long secret strings. Treat them like passwords: store them in environment variables or a secret manager, never in client-side code, never in a public repo.

```bash
# .env (server-side only)
LEMONSQUEEZY_API_KEY=eyJ0eXAiOiJKV1QiLCJhbGciOiJ...   # test or live
```

> **Security note:** The API key grants full account access. It must live only on your backend. The browser-facing parts of an integration (Lemon.js, checkout URLs) never use it.

### The API Endpoint and Versioning

The base URL is:

```
https://api.lemonsqueezy.com/v1/
```

The major version (`v1`) is part of the path. All resource endpoints hang off this base, e.g. `/v1/stores`, `/v1/products`, `/v1/checkouts`, `/v1/subscriptions`.

### Required Headers (JSON:API)

The API conforms to the **JSON:API** specification. Every request to the main REST API must include:

| Header | Value |
|--------|-------|
| `Accept` | `application/vnd.api+json` |
| `Content-Type` | `application/vnd.api+json` (on POST/PATCH) |
| `Authorization` | `Bearer {API_KEY}` |

> Note: the **License API** endpoints (`/v1/licenses/*`, chapter 7) are an exception — they use plain `application/json` and form-encoded bodies, and do **not** require the Bearer key. The main REST API is what uses JSON:API.

### Your First Request

Fetch the authenticated user to confirm your key works:

```bash
curl "https://api.lemonsqueezy.com/v1/users/me" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

### Understanding the JSON:API Response Shape

JSON:API standardizes how resources are represented. A single resource is wrapped in a top-level `data` object:

```json
{
  "jsonapi": { "version": "1.0" },
  "links": {
    "self": "https://api.lemonsqueezy.com/v1/stores/1"
  },
  "data": {
    "type": "stores",
    "id": "1",
    "attributes": {
      "name": "My Store",
      "slug": "my-store",
      "currency": "USD",
      "total_sales": 1240,
      "created_at": "2024-01-10T09:00:00.000000Z",
      "updated_at": "2025-12-01T12:30:00.000000Z"
    },
    "relationships": {
      "products": {
        "links": {
          "related": "https://api.lemonsqueezy.com/v1/stores/1/products"
        }
      }
    },
    "links": {
      "self": "https://api.lemonsqueezy.com/v1/stores/1"
    }
  }
}
```

Key fields:

- **`type`** — The resource type (always plural, e.g. `stores`, `products`, `variants`).
- **`id`** — The string ID of the resource.
- **`attributes`** — The actual data fields.
- **`relationships`** — Links to related resources (and IDs of related records).
- **`links`** — Self and related URLs.

### List Responses, Pagination & Meta

A collection endpoint returns `data` as an array plus `links` and `meta` for paging:

```json
{
  "meta": {
    "page": {
      "currentPage": 1,
      "from": 1,
      "lastPage": 4,
      "perPage": 10,
      "to": 10,
      "total": 37
    }
  },
  "links": {
    "first": "https://api.lemonsqueezy.com/v1/products?page%5Bnumber%5D=1",
    "last":  "https://api.lemonsqueezy.com/v1/products?page%5Bnumber%5D=4",
    "next":  "https://api.lemonsqueezy.com/v1/products?page%5Bnumber%5D=2"
  },
  "data": [ /* ...resource objects... */ ]
}
```

Control pagination with bracketed query params (URL-encode the brackets):

```bash
curl "https://api.lemonsqueezy.com/v1/products?page[number]=2&page[size]=20" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

`page[size]` defaults to a moderate value and has a maximum (commonly 100). Always page through `links.next` rather than assuming you got everything.

### Filtering

Filters use the `filter[...]` syntax and vary per endpoint:

```bash
# Products belonging to store 1
curl "https://api.lemonsqueezy.com/v1/products?filter[store_id]=1" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

### Including Related Resources

JSON:API lets you embed related records in one call with `include`, avoiding N+1 requests. Related resources appear in a top-level `included` array:

```bash
# Fetch a product and embed its variants + store
curl "https://api.lemonsqueezy.com/v1/products/1?include=variants,store" \
  -H "Accept: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY"
```

### Creating Resources (POST)

When creating, you send a JSON:API document. Note `type` is required, and relationships are expressed as `{ data: { type, id } }`:

```bash
curl -X POST "https://api.lemonsqueezy.com/v1/checkouts" \
  -H "Accept: application/vnd.api+json" \
  -H "Content-Type: application/vnd.api+json" \
  -H "Authorization: Bearer $LEMONSQUEEZY_API_KEY" \
  -d '{
    "data": {
      "type": "checkouts",
      "relationships": {
        "store":   { "data": { "type": "stores",   "id": "1" } },
        "variant": { "data": { "type": "variants", "id": "100" } }
      }
    }
  }'
```

### Errors and Status Codes

The API uses standard HTTP codes. Errors come back as a JSON:API `errors` array:

```json
{
  "errors": [
    {
      "status": "404",
      "title": "Not Found",
      "detail": "No query results for model [Variant] 999999"
    }
  ]
}
```

| Code | Meaning |
|------|---------|
| `200` / `201` | Success / created |
| `400` | Malformed request |
| `401` | Missing or invalid API key |
| `404` | Resource not found |
| `422` | Validation failed |
| `429` | Rate limit exceeded |
| `5xx` | Server error — retry with backoff |

### Rate Limits

The API enforces a per-minute request limit. When you exceed it you receive `429 Too Many Requests`. Build exponential backoff and respect any retry hints. For bulk operations, prefer `include` and batching over tight loops of single-record calls.

### A Minimal Node.js Client

```js
const BASE = "https://api.lemonsqueezy.com/v1";

async function ls(path, { method = "GET", body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Accept": "application/vnd.api+json",
      "Content-Type": "application/vnd.api+json",
      "Authorization": `Bearer ${process.env.LEMONSQUEEZY_API_KEY}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(`LS ${res.status}: ${JSON.stringify(err.errors ?? err)}`);
  }
  return res.json();
}

// Usage
const me = await ls("/users/me");
console.log(me.data.attributes.name);
```

### Official SDK

Lemon Squeezy publishes an official JavaScript/TypeScript SDK (`@lemonsqueezy/lemonsqueezy.js`) that wraps these endpoints with typed helpers and handles JSON:API headers for you. It is the recommended path for Node/TS projects; the raw curl examples in this series show what the SDK does under the hood.

```bash
npm install @lemonsqueezy/lemonsqueezy.js
```

```js
import { lemonSqueezySetup, getAuthenticatedUser } from "@lemonsqueezy/lemonsqueezy.js";

lemonSqueezySetup({ apiKey: process.env.LEMONSQUEEZY_API_KEY });
const { data } = await getAuthenticatedUser();
```

### Key Takeaways

- The API base is **`https://api.lemonsqueezy.com/v1/`** and uses **Bearer API-key auth**.
- The main REST API follows **JSON:API**: send `Accept`/`Content-Type: application/vnd.api+json`, and read data from `data`, `attributes`, `relationships`, and `included`.
- Create separate **test** and **live** keys; keep them server-side only.
- Use **`page[number]`/`page[size]`** for pagination, **`filter[...]`** for filtering, and **`include`** to embed related records in one call.
- Handle **`429`** with backoff and inspect the JSON:API **`errors`** array on failures.
- The **License API is the exception** — it uses plain JSON/form encoding (chapter 7).
- The official **`@lemonsqueezy/lemonsqueezy.js` SDK** wraps all of this with typed helpers.
