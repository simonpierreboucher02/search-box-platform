# Pinecone
## 7. Namespaces

A **namespace** is a partition of records within an index. Every data-plane operation — upsert, query, fetch, update, delete, list — targets exactly one namespace. Namespaces are the foundation of multitenancy, environment separation, and query efficiency in Pinecone.

### Why Namespaces Matter

In serverless, namespaces are **hard partitions**: each namespace is stored separately, and index builders only cluster vectors *within* a namespace. Queries are scoped to a single namespace, so the search space is naturally limited. This yields:

- **Faster queries** — only relevant data is searched.
- **Lower cost** — less data scanned per query.
- **Physical isolation** — one tenant's data is separate from another's.
- **Massive scale** — a serverless index can hold a very large number of namespaces.

### Default Namespace

If you do not specify a namespace, operations target the default namespace (represented as an empty string `""`, sometimes shown as `__default__`). For production, always specify namespaces explicitly.

### Namespaces Are Created Implicitly

You do not have to create a namespace before using it — it springs into existence on the first upsert. You can also create it ahead of time.

```python
index = pc.Index("products")

# Implicit: namespace "tenant-42" is created on first upsert
index.upsert(
    namespace="tenant-42",
    vectors=[{"id": "v1", "values": [0.1] * 1536}],
)

# Explicit creation (supported on serverless)
index.create_namespace(name="tenant-99")
```

### Targeting a Namespace

```python
# Query within one namespace
index.query(namespace="tenant-42", vector=[0.1] * 1536, top_k=5)

# Fetch from one namespace
index.fetch(ids=["v1"], namespace="tenant-42")

# Delete a single record in a namespace
index.delete(ids=["v1"], namespace="tenant-42")
```

```javascript
// Node: scope a namespace object, then operate on it
const ns = pc.index('products').namespace('tenant-42');
await ns.upsert([{ id: 'v1', values: Array(1536).fill(0.1) }]);
await ns.query({ topK: 5, vector: Array(1536).fill(0.1) });
```

### Listing and Inspecting Namespaces

```python
# List namespaces in an index
for ns in index.list_namespaces():
    print(ns.name, ns.record_count)

# Describe a namespace
info = index.describe_namespace(namespace="tenant-42")
print(info.record_count)

# Index-wide stats include per-namespace vector counts
stats = index.describe_index_stats()
print(stats["namespaces"])
```

### Deleting a Namespace

Deleting a namespace removes all of its records. This is the recommended way to remove a tenant entirely.

```python
# Delete all records in a namespace (keeps the namespace empty)
index.delete(delete_all=True, namespace="tenant-42")

# Delete the namespace itself
index.delete_namespace(namespace="tenant-42")
```

### Cross-Namespace Search

A single query cannot span multiple namespaces. To search across tenants/categories you must either:

1. Issue **parallel queries** (one per namespace) and merge results client-side, or
2. Use **metadata filtering within a single namespace** instead of separating by namespace (a design trade-off).

### Namespaces vs Metadata Filtering

Both partition data, but differently:

| Aspect | Namespaces | Metadata filter |
|--------|-----------|-----------------|
| Isolation | Physical (separate storage) | Logical (same partition) |
| Cross-group query | Not supported in one call | Supported (filter spans data) |
| Best for | Tenants, environments | Attributes (genre, date, status) |
| Deletion of a group | `delete_namespace` (instant) | Delete by filter |

A common pattern combines both: namespace per tenant, then metadata filters within each tenant's namespace.

### Key Takeaways

- Every data operation targets exactly one namespace.
- Namespaces are hard partitions: separate storage, scoped queries, lower cost.
- They are created implicitly on first upsert or explicitly via `create_namespace`.
- A single query cannot span namespaces; fan out and merge if needed.
- Use namespaces for tenants/environments and metadata filters for attributes.

### References

- Manage namespaces: https://docs.pinecone.io/guides/manage-data/manage-namespaces
- Multitenancy: https://docs.pinecone.io/guides/get-started/implement-multitenancy
