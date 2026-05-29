# Pinecone
## 14. Fetching, Updating, and Deleting Vectors

Beyond upsert and query, Pinecone provides direct record operations: **fetch** (read by ID), **update** (partial modification), and **delete** (by ID, by filter, or all). These are the building blocks of data lifecycle management.

### Fetch: Read Records by ID

`fetch` retrieves full records (values + metadata) by exact ID. Unlike `query`, it does no similarity search.

```python
index = pc.Index("products")

res = index.fetch(ids=["p-1", "p-2"], namespace="catalog")
for vid, record in res["vectors"].items():
    print(vid, record["metadata"], len(record["values"]))
```

```javascript
const ns = pc.index('products').namespace('catalog');
const res = await ns.fetch(['p-1', 'p-2']);
```

Fetch is ideal for cache lookups, verifying a write, or hydrating records by known IDs.

### Update: Partial Modification

`update` changes part of an existing record without re-sending the whole thing. You can update the **values**, the **sparse_values**, and/or **set_metadata** fields.

```python
# Replace the dense vector
index.update(id="p-1", values=new_vec, namespace="catalog")

# Merge/patch metadata (only listed keys change; others remain)
index.update(
    id="p-1",
    set_metadata={"price": 17.99, "on_sale": True},
    namespace="catalog",
)

# Update sparse values
index.update(
    id="p-1",
    sparse_values={"indices": [3, 9], "values": [0.4, 0.7]},
    namespace="catalog",
)
```

Key points:
- `set_metadata` performs a **shallow merge** of the provided keys; it does not delete unspecified keys.
- To fully replace a record (and remove old metadata keys), use `upsert` instead.
- Updating a non-existent ID is effectively a no-op (no record is created).

### Delete: Remove Records

Three modes:

```python
# 1) Delete specific IDs
index.delete(ids=["p-1", "p-2"], namespace="catalog")

# 2) Delete by metadata filter (where supported)
index.delete(filter={"discontinued": {"$eq": True}}, namespace="catalog")

# 3) Delete everything in a namespace
index.delete(delete_all=True, namespace="catalog")
```

```javascript
await pc.index('products').namespace('catalog').deleteMany(['p-1', 'p-2']);
await pc.index('products').namespace('catalog').deleteAll();
```

### REST

```bash
# Fetch
curl -s "$INDEX_HOST/vectors/fetch?ids=p-1&ids=p-2&namespace=catalog" \
  -H "Api-Key: $PINECONE_API_KEY"

# Update
curl -s "$INDEX_HOST/vectors/update" -H "Api-Key: $PINECONE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"id":"p-1","setMetadata":{"price":17.99},"namespace":"catalog"}'

# Delete
curl -s "$INDEX_HOST/vectors/delete" -H "Api-Key: $PINECONE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"ids":["p-1"],"namespace":"catalog"}'
```

### Consistency Considerations

All these operations are **eventually consistent**. After an update or delete, queries may briefly reflect the old state until indexing catches up. For read-your-writes verification, `fetch` by ID is generally faster to reflect changes than `query`. Design retries/UX around this small propagation window.

### Common Patterns

- **Soft delete:** set `set_metadata={"deleted": True}` and add `filter={"deleted": {"$ne": True}}` to queries, then hard-delete later in a batch.
- **Re-embedding:** when you switch embedding models, re-upsert (not update) so dimension/semantics stay consistent — and recreate the index if the dimension changes.
- **Tenant offboarding:** prefer `delete_namespace` over deleting by filter for speed and completeness.
- **Bulk cleanup:** delete by filter for attribute-based purges (e.g. expired records).

### Key Takeaways

- `fetch` reads records by exact ID; `update` patches values/sparse/metadata; `delete` removes by ID, filter, or all.
- `set_metadata` merges keys; use `upsert` to fully replace a record.
- All operations are eventually consistent; expect a brief propagation window.
- Use namespace deletion for offboarding and filter deletes for attribute purges.
- Re-embed via upsert when changing models; recreate the index if dimension changes.

### References

- Manage data: https://docs.pinecone.io/guides/manage-data/manage-document-chunks
- Delete data: https://docs.pinecone.io/guides/manage-data/delete-data
