# Typesense
## 9. API Keys, Security, Scoped Keys & Scaling

Production search must be **secure** (correct least-privilege access, safe client-side search) and **scalable** (enough RAM, the right number of nodes, healthy ingestion). This chapter covers the API-key model, scoped multi-tenant keys, transport security, and scaling strategy.

### The API-Key Model

Every request authenticates with `X-TYPESENSE-API-KEY`. A key grants specific **actions** on specific **collections**.

- The **bootstrap/admin key** (set via `--api-key`) has unrestricted access. **Never use it in production apps and never ship it to a browser.**
- Generate **scoped, least-privilege keys** for each use case (e.g. a search-only key for the frontend, a write key for your ingestion service).

### Creating Keys

```bash
# Search-only key for one collection
curl -X POST http://localhost:8108/keys \
  -H "X-TYPESENSE-API-KEY: ${ADMIN_KEY}" \
  -H 'Content-Type: application/json' \
  -d '{
    "description": "Search-only key (frontend)",
    "actions": ["documents:search"],
    "collections": ["companies"]
  }'
```

Response — **the full `value` is shown only once**, at creation. Store it immediately.

```json
{
  "id": 1,
  "description": "Search-only key (frontend)",
  "actions": ["documents:search"],
  "collections": ["companies"],
  "value": "xyz_full_api_key_only_shown_here"
}
```

Retrieving the key later returns only a `value_prefix`, not the secret:

```json
{ "id": 1, "actions": ["documents:search"], "collections": ["companies"], "value_prefix": "xyz" }
```

### Common Actions

| Action | Grants |
|--------|--------|
| `documents:search` | Search documents (safe for frontends) |
| `documents:get` | Retrieve documents by id |
| `documents:create` / `documents:upsert` / `documents:update` / `documents:delete` | Write operations |
| `documents:import` | Bulk import |
| `collections:create` / `collections:delete` / `collections:get` | Manage collections |
| `collections:*` | All collection operations |
| `*` | Everything (admin) |

`collections` supports **regex**, e.g. `["org_.*"]` to scope a key to all org-prefixed collections.

```bash
# Write key for an ingestion service, limited to product collections
curl -X POST http://localhost:8108/keys \
  -H "X-TYPESENSE-API-KEY: ${ADMIN_KEY}" \
  -d '{
    "description": "Ingestion writer",
    "actions": ["documents:import","documents:upsert","documents:delete"],
    "collections": ["products_.*"],
    "expires_at": 1798761600
  }'
```

`expires_at` (Unix timestamp) gives keys a short lifetime; `autodelete: true` purges expired keys hourly.

### Scoped Search Keys (Multi-Tenancy)

The standout security feature. A **scoped key** is derived client-/server-side from a **parent search-only key** by HMAC-signing a set of embedded search parameters (commonly a `filter_by`). The user **cannot override** those embedded parameters — perfect for per-tenant or per-user data isolation in a shared collection.

```javascript
const crypto = require('crypto');

function generateScopedSearchKey(parentApiKey, parameters) {
  const paramsStr = JSON.stringify(parameters);
  const digest = crypto
    .createHmac('sha256', parentApiKey)
    .update(paramsStr)
    .digest('base64');
  // scoped key = base64( base64(digest) + paramsStr + last4(parentKey) )
  const keyValue = `${digest}${parentApiKey.substr(0, 4)}${paramsStr}`;
  return Buffer.from(keyValue).toString('base64');
}

// Generate a key locked to one user's records
const scopedKey = generateScopedSearchKey('PARENT_SEARCH_ONLY_KEY', {
  filter_by: 'accessible_to_user_ids:=42',
  exclude_fields: 'accessible_to_user_ids',
  expires_at: Math.floor(Date.now() / 1000) + 3600, // 1 hour
});
```

Most official SDKs expose a helper, e.g. JS: `client.keys().generateScopedSearchKey(parentKey, params)`.

**Rules & guarantees:**

- The **parent key must have only `documents:search`**. Never derive scoped keys from an admin key.
- Embedded params (like `filter_by`) **cannot be overridden** by the client — isolation is enforced server-side.
- A scoped key's `expires_at` must be **≤** the parent key's expiry.
- **Revoking the parent key invalidates all derived scoped keys** instantly.
- Generate scoped keys in your **backend**, hand them to the frontend per session.

```text
Backend (has parent search key)
   └─ for user 42 → generateScopedSearchKey(parent, {filter_by:"user_id:=42"})
        └─ frontend uses scoped key → can ONLY see user 42's documents
```

### Deleting / Rotating Keys

```bash
curl -X DELETE http://localhost:8108/keys/1 \
  -H "X-TYPESENSE-API-KEY: ${ADMIN_KEY}"
```

Rotate regularly: create a new key, deploy it, then delete the old one. Short `expires_at` windows reduce blast radius if a key leaks.

### Transport & Network Security

- Always serve over **HTTPS/TLS** — native (`--ssl-certificate` / `--ssl-certificate-key`) or behind a reverse proxy / load balancer terminating TLS.
- Expose only the API port publicly; keep the **peering port `8107` private** (cluster-internal only).
- Restrict CORS to known origins with `--enable-cors-domains=https://app.example.com` rather than allowing all.
- Put a rate limiter / WAF in front of public search endpoints.

### Scaling Strategy

**Vertical (scale up) — the primary lever.** Because the entire index is in RAM, the dominant constraint is memory.

- Provision RAM at roughly **2–3× raw data size** (more with heavy faceting or high-dimensional vectors).
- CPU drives query throughput and indexing speed; more cores = more concurrent queries/imports.

**Horizontal (scale out).**

- For **HA + read throughput**, run a **3-node** (or 5-node) Raft cluster (Chapter 2). Every node holds a full replica, so reads scale with node count; writes go through the leader.
- For **global read latency**, add geo-distributed read replicas / use the Search Delivery Network.
- Typesense does **not** shard a single collection across nodes; size each node to hold the full dataset in RAM.

**Capacity signals to watch** (`/stats.json`, `/metrics.json`):

| Signal | Action when high |
|--------|------------------|
| Memory utilization near limit | Add RAM (scale up) |
| Search queue / write latency growing | Add CPU; reduce import concurrency |
| Per-node CPU saturated by reads | Add a node (more read replicas) |
| Slow imports | Batch client-side; keep concurrency ≤ N−2 cores |

### Key Takeaways

- Authenticate with `X-TYPESENSE-API-KEY`; **never expose the admin/bootstrap key** — issue least-privilege keys per use case.
- Keys grant **actions** on **collections** (regex-capable); the full `value` is returned **only at creation**.
- **Scoped search keys** embed an unforgeable `filter_by` via HMAC for multi-tenant isolation; derive them from a **search-only parent** in the backend, and revoking the parent kills all children.
- Enforce **TLS**, keep **port 8107 private**, restrict **CORS**, and rate-limit public endpoints.
- Scale **vertically first** (RAM ≈ 2–3× data, since the index is in-memory); scale **out** with a 3/5-node Raft cluster for HA and read throughput — Typesense does not shard a single collection.
