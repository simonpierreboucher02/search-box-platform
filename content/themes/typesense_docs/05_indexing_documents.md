# Typesense
## 5. Indexing Documents

Once a collection exists, you populate it with **documents** — JSON objects whose fields conform to (or are auto-detected by) the schema. Typesense supports single-document writes, high-throughput bulk imports, partial updates, and deletes.

### Indexing a Single Document

```bash
curl "http://localhost:8108/collections/companies/documents" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" \
  -X POST -H 'Content-Type: application/json' \
  -d '{
    "id": "124",
    "company_name": "Stark Industries",
    "num_employees": 5215,
    "country": "USA"
  }'
```

- The `id` field is special: a **string** primary key. If omitted, Typesense auto-generates one. Reusing an `id` with `create` returns a 409 conflict.
- All other fields must match the schema (unless the schema is auto/optional).

### Write Actions

The write behavior is controlled by the `action` parameter:

| Action | Behavior |
|--------|----------|
| `create` (default) | Insert; fails if `id` already exists |
| `upsert` | Insert or **fully replace** the document |
| `update` | **Partial** update of an existing document (must exist) |
| `emplace` | Upsert if new fields present, otherwise update — robust for mixed batches |

```bash
# Upsert (insert or full replace)
curl "http://localhost:8108/collections/companies/documents?action=upsert" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" \
  -X POST -d '{"id":"124","company_name":"Stark Industries","num_employees":6000,"country":"USA"}'
```

### Partial Update

`PATCH` a single document to change only some fields:

```bash
curl "http://localhost:8108/collections/companies/documents/124" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" \
  -X PATCH -H 'Content-Type: application/json' \
  -d '{"num_employees": 6500}'
```

### Bulk Import (JSONL)

The import API ingests **newline-delimited JSON (JSONL)** — one document per line, no commas, no surrounding array. This is the high-throughput path for large datasets.

```bash
# documents.jsonl:
# {"id":"1","company_name":"Acme","num_employees":120,"country":"USA"}
# {"id":"2","company_name":"Globex","num_employees":340,"country":"DE"}

curl "http://localhost:8108/collections/companies/documents/import?action=create" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" \
  -H 'Content-Type: text/plain' \
  -X POST \
  --data-binary @documents.jsonl
```

Import accepts the same `action` values (`create`, `upsert`, `update`, `emplace`) and a server-side `batch_size` parameter (how many docs are applied before the search queue is serviced):

```bash
curl ".../documents/import?action=upsert&batch_size=100" ...
```

### Interpreting Import Responses

The import endpoint returns **one JSON result per line**, mirroring the input order. A partial failure does **not** abort the whole batch.

```json
{"success": true}
{"success": false, "error": "Field `num_employees` must be an int32.", "document": "{...}"}
{"success": true}
```

Always parse the response line-by-line to detect and retry failed documents.

### SDK Bulk Import (JavaScript)

```javascript
const documents = [
  { id: '1', company_name: 'Acme',   num_employees: 120, country: 'USA' },
  { id: '2', company_name: 'Globex', num_employees: 340, country: 'DE'  },
];

const results = await client
  .collections('companies')
  .documents()
  .import(documents, { action: 'upsert', batch_size: 100 });

const failures = results.filter(r => !r.success);
console.log(`Imported ${results.length - failures.length}, failed ${failures.length}`);
```

Python:

```python
client.collections['companies'].documents.import_(
    documents, {'action': 'upsert', 'batch_size': 100}
)
```

### Throughput & Parallelism

- **Client-side batching:** split very large datasets into multiple import calls and send them in parallel.
- **Concurrency limit:** keep concurrent bulk imports at or below **N − 2** workers, where N is the number of CPU cores available to Typesense, to leave headroom for query serving.
- Disable or minimize unused features (e.g. drop fields you don't search) to reduce index size and speed up ingestion.

### Retrieving & Exporting Documents

```bash
# Fetch a single document by id
curl "http://localhost:8108/collections/companies/documents/124" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"

# Export the whole collection as JSONL
curl "http://localhost:8108/collections/companies/documents/export" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"

# Export with field selection / filter
curl "http://localhost:8108/collections/companies/documents/export\
?filter_by=num_employees:>100&include_fields=id,company_name" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"
```

### Deleting Documents

```bash
# Delete by id
curl "http://localhost:8108/collections/companies/documents/124" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" -X DELETE

# Delete by filter (e.g. all inactive companies)
curl "http://localhost:8108/collections/companies/documents?filter_by=is_active:=false" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" -X DELETE
```

### Keeping Data in Sync

Common patterns to sync a source-of-truth database into Typesense:

- **CDC / change streams** — push inserts/updates/deletes as they happen using `upsert`/`emplace` and delete-by-id.
- **Periodic full reindex** — build a new collection (`_v2`), import everything, then atomically swap a **collection alias** (see Chapter 4).
- **Hybrid** — periodic full rebuilds for correctness plus near-real-time upserts for freshness.

### Key Takeaways

- Documents are JSON objects with a string `id`; omit it to auto-generate one.
- Choose the write **action** deliberately: `create`, `upsert` (full replace), `update`/`PATCH` (partial), or `emplace` (robust mixed batches).
- Bulk import uses **JSONL** (one doc per line) and returns **one result per line** — parse failures individually.
- Cap concurrent imports at **N − 2 cores** and batch client-side for high throughput.
- Export and **delete-by-filter** support data lifecycle and reindexing; use **aliases** for zero-downtime full rebuilds.
