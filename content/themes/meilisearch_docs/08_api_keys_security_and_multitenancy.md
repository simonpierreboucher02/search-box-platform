# Meilisearch
## 8. API Keys, Security & Multitenancy

Securing a Meilisearch instance has three layers: the **master key**, scoped **API keys**, and
**tenant tokens** for per-user data isolation (multitenancy). This chapter explains each and how
they fit together.

### The Master Key

The **master key** is the root of all security. It is set at startup and is required when
`MEILI_ENV=production`. Rules and guidance:

- Must be **at least 16 bytes** of valid UTF-8.
- It is **not** an API key — it cannot be used to create tenant tokens.
- Use it **only** to manage API keys, never for routine searches or document operations.
- Changing it **regenerates all API keys** and **invalidates all existing tenant tokens**.

```bash
meilisearch --master-key="aVerySecretMasterKeyAtLeast16Bytes"
```

When a master key is set, two **default API keys** are created automatically:

- **Default Admin API Key** — full access to everything except managing keys.
- **Default Search API Key** — read-only access to the search endpoints of all indexes.

```bash
# List API keys (requires the master key or a key-management key)
curl 'http://localhost:7700/keys' \
  -H 'Authorization: Bearer aVerySecretMasterKeyAtLeast16Bytes'
```

### Scoped API Keys

API keys grant specific **actions** on specific **indexes**, with an optional **expiry**. Create
keys with the principle of least privilege.

```bash
curl -X POST 'http://localhost:7700/keys' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aVerySecretMasterKeyAtLeast16Bytes' \
  --data-binary '{
    "name": "Frontend search key",
    "description": "Search-only access to the movies index",
    "actions": ["search"],
    "indexes": ["movies"],
    "expiresAt": "2026-12-31T23:59:59Z"
  }'
```

Response (the `key` value is what clients use as the Bearer token; the `uid` identifies it):

```json
{
  "uid": "74c9c733-3368-4738-bbe5-1d18a5fbe8ab",
  "key": "d0552b41536279a0ad88bd595327b96f01176a60c2243e906c52ac02375f9bc4",
  "actions": ["search"],
  "indexes": ["movies"],
  "expiresAt": "2026-12-31T23:59:59Z",
  "createdAt": "2026-05-29T10:00:00Z"
}
```

**Common actions** include `search`, `documents.add`, `documents.get`, `documents.delete`,
`indexes.create`, `settings.update`, `tasks.get`, and the wildcard `*`. The `indexes` array
accepts specific UIDs or `*` for all, and supports **index-pattern prefixes** like `prod-*`.

Manage keys with `GET /keys/{uid}`, `PATCH /keys/{uid}` (only `name`/`description`), and
`DELETE /keys/{uid}`.

### Using Keys in Requests

Every request to a secured instance must carry the key in the `Authorization` header:

```bash
curl 'http://localhost:7700/indexes/movies/search' \
  -H 'Authorization: Bearer <YOUR_API_KEY>' \
  -H 'Content-Type: application/json' \
  --data-binary '{ "q": "carol" }'
```

### Multitenancy with Tenant Tokens

In a **multi-tenant** application many users share the same index but must each see **only their own
data**. Tenant tokens solve this without creating one index per user.

A **tenant token** is a **JWT** that:

- Is **derived from (signed with) an API key** — never the master key.
- Embeds **search rules** that restrict which documents the bearer can see (a filter applied to every
  search automatically).
- Can carry an **expiry**, recommended to be short.
- Is **not stored** by Meilisearch — it is verified cryptographically on each request.

The token inherits the **permissions and index scope** of the API key it was signed with, then
**further restricts** results via its search rules.

### Generating a Tenant Token

Generate tokens on your **backend** (never expose the parent API key to the client). Most SDKs
provide a helper. JavaScript example:

```javascript
import { MeiliSearch } from 'meilisearch'

const client = new MeiliSearch({
  host: 'http://localhost:7700',
  apiKey: 'aSampleMasterKey',
})

// The API key UID that the token is derived from
const apiKeyUid = '74c9c733-3368-4738-bbe5-1d18a5fbe8ab'

const searchRules = {
  // For the "patient_records" index, only return docs owned by this user
  patient_records: {
    filter: 'owner_id = 12345',
  },
}

const expiresAt = new Date('2026-06-30T00:00:00Z')

const tenantToken = client.generateTenantToken(apiKeyUid, searchRules, {
  apiKey: 'd0552b41536279a0ad88bd595327b96f01176a60c2243e906c52ac02375f9bc4',
  expiresAt,
})
// Send tenantToken to the frontend; the frontend uses it as the Bearer token.
```

Python equivalent:

```python
import datetime, meilisearch

client = meilisearch.Client('http://localhost:7700', 'aSampleMasterKey')

search_rules = { 'patient_records': { 'filter': 'owner_id = 12345' } }
expires_at = datetime.datetime(2026, 6, 30)

token = client.generate_tenant_token(
    api_key_uid='74c9c733-3368-4738-bbe5-1d18a5fbe8ab',
    search_rules=search_rules,
    api_key='d0552b41536279a0ad88bd595327b96f01176a60c2243e906c52ac02375f9bc4',
    expires_at=expires_at,
)
```

The client then searches with the tenant token; Meilisearch transparently appends
`owner_id = 12345` to every query:

```bash
curl 'http://localhost:7700/indexes/patient_records/search' \
  -H 'Authorization: Bearer <TENANT_TOKEN>' \
  -H 'Content-Type: application/json' \
  --data-binary '{ "q": "blood test" }'
```

> Note: any field used in a tenant token's `filter` must be in the index's `filterableAttributes`.

### Enterprise Identity (2026)

Meilisearch Cloud now offers **Enterprise Identity & Access** features: **SAML-based SSO** so teams
log in with Okta, Azure AD, or Google Workspace, keeping your **identity provider as the single
source of truth** for dashboard/project access (distinct from runtime API keys above).

### Security Best Practices

- **Never expose** the master key or admin API keys to client-side code.
- Use **search-only keys** in frontends and **tenant tokens** for per-user isolation.
- **Generate tenant tokens on the backend** and give them **short expiries**.
- Apply **least privilege**: scope keys to the minimum actions and indexes.
- Always run production behind **TLS** (reverse proxy) and rotate keys periodically.

### Key Takeaways

- The **master key** secures the instance and manages API keys — never use it for searches or to
  sign tenant tokens.
- **API keys** are scoped by **actions**, **indexes**, and **expiry**; default admin and search keys
  are auto-created.
- **Tenant tokens** are JWTs derived from an API key that embed **search rules** for per-user data
  isolation — generate them server-side with short lifetimes.
- Rotating the master key **invalidates all keys and tokens**; use TLS and least privilege throughout.
