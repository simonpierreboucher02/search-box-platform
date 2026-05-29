# Weaviate
## 19. Multi-Tenancy

**Multi-tenancy** lets a single collection serve many isolated **tenants** — for example, one tenant per customer in a SaaS application. Each tenant's data is stored in its **own shard**, providing strong isolation, efficient per-tenant operations, and the ability to scale to **hundreds of thousands of tenants** on a cluster.

### Why Multi-Tenancy?

- **Data isolation**: a query for one tenant never touches another tenant's data.
- **Efficiency**: per-tenant shards mean small, fast indexes instead of one giant filtered index.
- **Lifecycle control**: activate, deactivate, or offload tenants independently.
- **Compliance**: clean separation simplifies data deletion and residency requirements.

### Enabling Multi-Tenancy

```python
import weaviate
from weaviate.classes.config import Configure, Property, DataType

client = weaviate.connect_to_local()

client.collections.create(
    "TenantDoc",
    multi_tenancy_config=Configure.multi_tenancy(
        enabled=True,
        auto_tenant_creation=True,   # create tenants on first write
        auto_tenant_activation=True, # activate on access
    ),
    vector_config=Configure.Vectors.text2vec_openai(
        vector_index_config=Configure.VectorIndex.dynamic(),  # great with MT
    ),
    properties=[Property(name="text", data_type=DataType.TEXT)],
)
client.close()
```

### Managing Tenants

```python
from weaviate.classes.tenants import Tenant, TenantActivityStatus

docs = client.collections.use("TenantDoc")

# Add tenants
docs.tenants.create([Tenant(name="acme"), Tenant(name="globex")])

# List tenants
for name, t in docs.tenants.get().items():
    print(name, t.activity_status)

# Remove a tenant (deletes its data)
docs.tenants.remove(["globex"])
```

### Working Within a Tenant

All data and query operations require selecting the tenant via `.with_tenant(...)`.

```python
acme = docs.with_tenant("acme")

acme.data.insert({"text": "Acme internal doc"})

res = acme.query.near_text(query="quarterly report", limit=5)
for o in res.objects:
    print(o.properties["text"])
```

### Tenant Activity States

Tenants can be in different states to balance performance and cost:

| Status | Meaning | Memory |
|--------|---------|--------|
| `ACTIVE` (HOT) | Loaded and queryable. | In RAM/disk |
| `INACTIVE` (COLD) | On local disk, not loaded. | Disk only |
| `OFFLOADED` | Moved to cold cloud storage (e.g., S3). | Object storage |

```python
from weaviate.classes.tenants import Tenant, TenantActivityStatus

# Deactivate (free memory) and offload to cloud storage
docs.tenants.update([
    Tenant(name="acme", activity_status=TenantActivityStatus.INACTIVE),
])
docs.tenants.update([
    Tenant(name="globex", activity_status=TenantActivityStatus.OFFLOADED),
])
```

Inactive/offloaded tenants are automatically reactivated on access when `auto_tenant_activation=True`.

### Architecture Advantages

Weaviate's native multi-tenancy stores each tenant as a separate shard, so:

- Per-tenant **HNSW or dynamic indexes** stay small and fast.
- **Inactive tenants** consume no memory; **offloaded** tenants consume no local disk.
- Combined with the **dynamic index**, small tenants use a flat index (low cost) and only large tenants pay for HNSW — enabling massive tenant counts efficiently.

### Multi-Tenancy and RBAC

RBAC permissions can be scoped to tenants. A role can be granted access only to tenants whose names match a prefix, enforcing tenant-level authorization (see topic 23).

### Best Practices

- Enable multi-tenancy from the start; you cannot convert a non-MT collection to MT in place.
- Use `auto_tenant_creation` / `auto_tenant_activation` for SaaS onboarding flows.
- Deactivate or offload idle tenants to control memory and cost.
- Pair with the **dynamic index** for the best cost/performance across tenant sizes.

### Key Takeaways

- Multi-tenancy isolates each tenant in its own shard within a collection.
- Always operate via `.with_tenant(name)` for data and queries.
- Tenants can be ACTIVE, INACTIVE, or OFFLOADED to manage cost.
- Pair multi-tenancy with dynamic indexes and tenant-scoped RBAC for scale.

### References

- Multi-tenancy: https://docs.weaviate.io/weaviate/manage-collections/multi-tenancy
- MT architecture: https://weaviate.io/blog/weaviate-multi-tenancy-architecture-explained
