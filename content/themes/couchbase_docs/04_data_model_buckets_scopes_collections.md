# Couchbase
## 4. Data Model: Buckets, Scopes, Collections & Documents

Couchbase organizes data in a four-level hierarchy: **Bucket → Scope → Collection → Document**. Since Couchbase Server 7.0, all data and indexes belong to **collections**, giving you table-like organization within a flexible JSON store. This chapter shows how to design and manage that hierarchy.

### The Hierarchy

```
Bucket  (top-level container, has memory quota & replicas)
 └── Scope  (namespace grouping related collections)
      └── Collection  (smallest container; holds documents — like a table)
           └── Document  (JSON value addressed by a unique key)
```

A useful analogy:

| Couchbase | Relational |
|-----------|-----------|
| Bucket | Database |
| Scope | Schema |
| Collection | Table |
| Document | Row |
| Document key | Primary key |

### Buckets

A **bucket** is the top-level data container with its own **memory quota**, **replica count**, and **storage engine**. A cluster can have up to **30 buckets**.

```bash
couchbase-cli bucket-create -c localhost:8091 -u Administrator -p password \
  --bucket app_data \
  --bucket-type couchbase \
  --bucket-ramsize 2048 \
  --bucket-replica 1 \
  --storage-backend magma \
  --enable-flush 0
```

**Bucket types:**
- **Couchbase** — persistent, replicated, the default for durable data.
- **Ephemeral** — in-memory only (no disk persistence); ideal for caches/sessions.
- **Memcached** — legacy pure cache (deprecated; prefer Ephemeral).

### Scopes

A **scope** groups related collections inside a bucket. Each scope must contain at least one collection. Scopes are perfect for **multi-tenancy** (one scope per tenant) and logical domains (e.g., `inventory`, `tenant_acme`).

```bash
couchbase-cli collection-manage -c localhost:8091 -u Administrator -p password \
  --bucket app_data --create-scope tenant_acme
```

```sql
-- SQL++ DDL equivalent
CREATE SCOPE app_data.tenant_acme;
```

### Collections

A **collection** is the smallest container that holds documents—the closest thing to a table. A cluster can have up to **1000 collections**, spread across scopes and buckets.

```bash
couchbase-cli collection-manage -c localhost:8091 -u Administrator -p password \
  --bucket app_data --create-collection tenant_acme.orders
```

```sql
CREATE COLLECTION app_data.tenant_acme.orders;
```

### Default and System Containers

- Every new bucket automatically gets a **`_default` scope** containing a **`_default` collection**. Documents created without specifying scope/collection land here.
- Buckets also include a **`_system` scope** with collections like **`_mobile`** and **`_query`** that store internal system documents for related services.

### Documents

A **document** is a JSON value identified by a unique **key (document ID)**—up to 250 bytes, UTF-8. Documents are schemaless; design keys to be meaningful and deterministic.

```json
{
  "type": "order",
  "orderId": "acme-2026-00042",
  "customerId": "cust_7781",
  "items": [
    { "sku": "WIDGET-1", "qty": 3, "price": 9.99 },
    { "sku": "GADGET-9", "qty": 1, "price": 49.00 }
  ],
  "total": 78.97,
  "status": "shipped",
  "createdAt": "2026-05-29T10:00:00Z"
}
```

Key design patterns:
- **Type prefix:** `order_acme-2026-00042` — encode the entity type in the key.
- **Counter-based IDs:** use atomic counters for sequential keys.
- **Natural keys:** use a business identifier when it's stable and unique.

### Working with Documents (Node.js SDK)

```javascript
const collection = cluster
  .bucket("app_data")
  .scope("tenant_acme")
  .collection("orders");

// Create or replace
await collection.upsert("order_acme-2026-00042", { type: "order", total: 78.97 });

// Read
const { content } = await collection.get("order_acme-2026-00042");

// Partial update (sub-document API — efficient, no full-doc round trip)
await collection.mutateIn("order_acme-2026-00042", [
  couchbase.MutateInSpec.replace("status", "delivered"),
  couchbase.MutateInSpec.arrayAppend("history", "delivered@2026-05-30")
]);

// Atomic counter
await collection.binary().increment("order_seq", { initial: 1, delta: 1 });

// Delete
await collection.remove("order_acme-2026-00042");
```

### Document Metadata: TTL, CAS, and Flags

- **TTL (expiry)** — set a per-document expiration; great for sessions/caches.
- **CAS (Compare-And-Swap)** — a per-document version token used for optimistic concurrency.

```python
from datetime import timedelta
from couchbase.options import UpsertOptions, ReplaceOptions

# Expire a session after 30 minutes
collection.upsert("session_abc", {"user": "alice"},
                  UpsertOptions(expiry=timedelta(minutes=30)))

# Optimistic concurrency with CAS
doc = collection.get("order_1")
collection.replace("order_1", {"status": "paid"},
                   ReplaceOptions(cas=doc.cas))   # fails if doc changed meanwhile
```

### RBAC Granularity

Access control can be granted down to the **scope and collection** level, so a tenant's credentials see only that tenant's scope—foundational for secure multi-tenancy.

### Designing the Model: Embed vs. Reference

- **Embed** related data that is read together and bounded in size (order line items inside the order).
- **Reference** by key when data is large, shared, or independently updated (customer profile referenced by `customerId`).

### Key Takeaways

- The hierarchy is **Bucket → Scope → Collection → Document**; collections behave like tables, scopes like schemas.
- Limits to remember: up to **30 buckets**, **1000 collections** per cluster; bucket types are **Couchbase**, **Ephemeral**, **Memcached**.
- New buckets include a **`_default`** scope/collection and a **`_system`** scope (`_mobile`, `_query`).
- Documents are **schemaless JSON keyed by ID**; use the **sub-document API** for efficient partial updates and **CAS** for optimistic concurrency.
- **Scopes/collections + collection-level RBAC** make Couchbase a clean multi-tenant platform.
- Choose **embed vs. reference** based on access patterns and document growth.
