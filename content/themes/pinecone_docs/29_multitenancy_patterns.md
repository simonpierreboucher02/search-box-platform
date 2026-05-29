# Pinecone
## 29. Multitenancy Patterns

SaaS applications must isolate each customer's (tenant's) data. Pinecone's serverless architecture is built for this: **namespaces are hard partitions** with separate storage, scoped queries, and physical isolation, and a serverless index can hold a very large number of them. This chapter covers the recommended patterns, trade-offs, and security considerations.

### The Recommended Pattern: Namespace per Tenant

For most SaaS, use **one index** and **one namespace per tenant**.

```
Index: app-prod
├── namespace: tenant_001
├── namespace: tenant_002
├── namespace: tenant_003
└── ... (many thousands)
```

Why this works well:

- **Physical isolation** — each namespace is stored separately; one tenant's data is not commingled.
- **Query efficiency** — queries are scoped to a single namespace, so a tenant only ever searches its own (small) data, which is fast and cheap.
- **Clean offboarding** — delete a tenant by deleting its namespace.
- **Scales** — serverless supports a very large number of namespaces per index.

```python
def tenant_ns(tenant_id: str) -> str:
    return f"tenant_{tenant_id}"

# Write for a tenant
index.upsert(namespace=tenant_ns("001"), vectors=batch)

# Query only that tenant's data
index.query(namespace=tenant_ns("001"), vector=q, top_k=5, include_metadata=True)

# Offboard a tenant
index.delete_namespace(namespace=tenant_ns("001"))
```

### Enforcing Isolation in Code

The database isolates *storage*, but your **application** must enforce that a request only ever touches the authenticated tenant's namespace. Centralize this so no code path can pass a foreign namespace.

```python
class TenantStore:
    def __init__(self, index, tenant_id):
        self._index = index
        self._ns = f"tenant_{tenant_id}"   # bound at construction

    def query(self, vector, top_k=5, **kw):
        return self._index.query(namespace=self._ns, vector=vector, top_k=top_k, **kw)

    def upsert(self, vectors):
        return self._index.upsert(namespace=self._ns, vectors=vectors)
```

Derive the tenant ID from the **authenticated session/token**, never from client-supplied input, to prevent cross-tenant access.

### Alternative Patterns

| Pattern | Isolation | Best for | Drawbacks |
|---------|-----------|----------|-----------|
| **Namespace per tenant** (recommended) | Physical | Most SaaS, many tenants | Cannot query across tenants in one call |
| **Metadata `tenant_id` in one namespace** | Logical | Cross-tenant analytics/search | Risk of filter bugs leaking data; larger search space |
| **Index per tenant** | Strongest | Few, large, high-isolation tenants | Index-count limits; per-index overhead; harder to manage at scale |
| **Project per tenant** | Strongest | Rare; strict separation/compliance | Heavy operational overhead; not for many tenants |

For the metadata approach, every query **must** include the tenant filter — a single missed filter leaks data. Namespaces remove that footgun by making isolation structural.

### Cross-Tenant Operations

A single query cannot span namespaces. For admin/analytics across tenants:

- **Fan out** parallel queries per namespace and merge results, or
- Maintain a **separate aggregate index** populated with a `tenant_id` metadata field for cross-tenant search (kept distinct from the per-tenant serving path).

### Cost and Quotas

- Per-tenant namespaces keep each query's search space small, lowering **read units** and latency.
- Track per-namespace counts with `describe_index_stats()` for **per-tenant cost attribution** and chargeback.
- Watch namespace/index **quotas** as you scale; request increases via Support.

### Noisy-Neighbor and Fairness

Rate limits are enforced per namespace for data-plane ops, which naturally limits one tenant's spikes from starving others. For premium tenants needing guaranteed throughput, consider **dedicated read nodes** or a separate index.

### Security Recap

- Bind namespace to the authenticated identity; never trust client-supplied tenant IDs.
- Use **least-privilege API keys** for tenant-facing services.
- Apply **RBAC** and, for regulated tenants, **PrivateLink**/CMEK/BYOC.
- Offboard via `delete_namespace` and keep a backup if retention is required.

### Key Takeaways

- Prefer one index with one namespace per tenant: physical isolation, fast scoped queries, easy offboarding, massive scale.
- Enforce tenant->namespace binding in application code from the authenticated identity.
- Metadata-filter multitenancy risks data leakage if a filter is missed; index/project-per-tenant is for few, high-isolation tenants.
- Cross-tenant search requires fan-out or a separate aggregate index.
- Use per-namespace stats for cost attribution and dedicated nodes for premium tenants.

### References

- Implement multitenancy: https://docs.pinecone.io/guides/get-started/implement-multitenancy
- Manage namespaces: https://docs.pinecone.io/guides/manage-data/manage-namespaces
