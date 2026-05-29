# Pinecone
## 15. Listing and Pagination

Sometimes you need to enumerate **record IDs** in a namespace rather than search by similarity — for re-embedding, exports, audits, or batch deletes. Pinecone's **list** operation returns IDs in pages, and most list-style control-plane calls use **pagination tokens**. This chapter covers listing records, paginating large result sets, and prefix filtering.

### Listing Record IDs

`list` returns vector IDs in a namespace, optionally filtered by an ID **prefix**. It paginates automatically with a generator in Python.

```python
index = pc.Index("products")

# Iterate over pages of IDs (each page is a list of IDs)
for ids_page in index.list(namespace="catalog"):
    print(len(ids_page), ids_page[:3])
```

### Prefix Filtering

If you encode structure into IDs (e.g. `doc#chunk`), you can list all chunks of a document by prefix. This makes ID-prefix a lightweight grouping mechanism.

```python
# IDs like "doc123#0", "doc123#1", "doc123#2"
for ids_page in index.list(prefix="doc123#", namespace="catalog"):
    print(ids_page)
```

This pattern is common in RAG: store each document's chunks under a shared prefix, then list/delete the whole document by prefix.

### Lower-Level Paginated List

`list_paginated` gives explicit control over page size and the pagination token.

```python
resp = index.list_paginated(prefix="doc123#", limit=100, namespace="catalog")
ids = [v.id for v in resp.vectors]
token = resp.pagination.next if resp.pagination else None

while token:
    resp = index.list_paginated(
        prefix="doc123#", limit=100, namespace="catalog", pagination_token=token
    )
    ids.extend(v.id for v in resp.vectors)
    token = resp.pagination.next if resp.pagination else None
```

### Node / TypeScript

```javascript
const ns = pc.index('products').namespace('catalog');
let pag = await ns.listPaginated({ prefix: 'doc123#', limit: 100 });
let ids = pag.vectors.map(v => v.id);
while (pag.pagination?.next) {
  pag = await ns.listPaginated({ prefix: 'doc123#', paginationToken: pag.pagination.next });
  ids.push(...pag.vectors.map(v => v.id));
}
```

### REST

```bash
curl -s "$INDEX_HOST/vectors/list?namespace=catalog&prefix=doc123%23&limit=100" \
  -H "Api-Key: $PINECONE_API_KEY"
# Response includes "pagination": {"next": "<token>"}; pass it back as paginationToken.
```

### Pagination Elsewhere

Pagination tokens also appear in control-plane and feature APIs, for example:

- `list_namespaces` — page through namespaces in large indexes.
- Backups/imports listings.
- Assistant file listings.

The pattern is identical: request a page, read `pagination.next`, and pass it back until it is absent.

### Fetch After List

`list` returns only IDs. To get values/metadata, follow with `fetch` in batches:

```python
for ids_page in index.list(prefix="doc123#", namespace="catalog"):
    records = index.fetch(ids=ids_page, namespace="catalog")
    for vid, rec in records["vectors"].items():
        process(vid, rec)
```

### Practical Notes

- `list` is **not** a similarity search; it does not rank or take a query vector.
- Listing very large namespaces is sequential and can be slow; for full exports, prefer **backups/bulk export** when available.
- Use a deletion pipeline of list-by-prefix -> delete-by-ids to remove a document's chunks reliably.
- Combine prefix listing with stable ID schemes (`{doc_id}#{chunk_index}`) for clean per-document operations.

### Key Takeaways

- `list` enumerates record IDs in a namespace, with optional prefix filtering.
- Use prefix-encoded IDs (`doc#chunk`) to group and manage chunks per document.
- Paginate via the SDK generator or `list_paginated` with a `pagination_token`.
- `list` returns IDs only; pair it with `fetch` to retrieve full records.
- Pagination tokens follow the same `pagination.next` pattern across APIs.

### References

- List record IDs: https://docs.pinecone.io/guides/manage-data/list-record-ids
- Data plane API: https://docs.pinecone.io/reference/api
