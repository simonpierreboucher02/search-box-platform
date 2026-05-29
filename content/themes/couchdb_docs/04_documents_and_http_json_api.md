# Apache CouchDB
## 4. Documents and the HTTP/JSON API (CRUD)

Everything in CouchDB is an HTTP resource. This chapter covers full **CRUD** on documents, attachments, bulk operations, and the read-side utilities (`_all_docs`, `_changes`), using plain `curl`. All examples assume admin credentials `admin:secret` and a database `mydb`.

### 4.1 Creating Documents

**With a client-chosen ID (`PUT`):**

```bash
curl -X PUT http://admin:secret@127.0.0.1:5984/mydb/user:alice \
  -H 'Content-Type: application/json' \
  -d '{"type":"user","name":"Alice","email":"alice@example.com"}'
# {"ok":true,"id":"user:alice","rev":"1-967a00dff5e02add41819138abb3284d"}
```

**With a server-generated UUID (`POST`):**

```bash
curl -X POST http://admin:secret@127.0.0.1:5984/mydb \
  -H 'Content-Type: application/json' \
  -d '{"type":"order","total":42.50}'
# {"ok":true,"id":"3f8c...","rev":"1-..."}
```

> **Best practice:** prefer meaningful, deterministic IDs (`user:alice`, `order:2026-0001`). They make replication conflict resolution, partitioning, and debugging far easier than random UUIDs.

### 4.2 Reading Documents

```bash
# Latest revision
curl http://admin:secret@127.0.0.1:5984/mydb/user:alice

# Just the current _rev (cheap, via ETag header)
curl -I http://admin:secret@127.0.0.1:5984/mydb/user:alice
# ETag: "1-967a00dff5e02add41819138abb3284d"

# A specific revision (only if not yet compacted away)
curl 'http://admin:secret@127.0.0.1:5984/mydb/user:alice?rev=1-967a...'

# Include conflict and revision metadata
curl 'http://admin:secret@127.0.0.1:5984/mydb/user:alice?conflicts=true&revs_info=true'
```

Useful query parameters: `attachments=true` (inline base64 attachments), `open_revs=all` (all leaf revisions, used by replication), `local_seq=true`.

### 4.3 Updating Documents

An update is a `PUT` of the **full document** including the current `_rev`. CouchDB does not patch fields server-side; you read-modify-write the whole document.

```bash
curl -X PUT http://admin:secret@127.0.0.1:5984/mydb/user:alice \
  -H 'Content-Type: application/json' \
  -d '{"_rev":"1-967a...","type":"user","name":"Alice Martin",
       "email":"alice@example.com"}'
# {"ok":true,"id":"user:alice","rev":"2-..."}
```

Omitting or sending a stale `_rev` returns **HTTP 409 Conflict**. Always handle 409 by re-reading and retrying.

### 4.4 Deleting Documents

```bash
curl -X DELETE 'http://admin:secret@127.0.0.1:5984/mydb/user:alice?rev=2-...'
# {"ok":true,"id":"user:alice","rev":"3-..."}
```

A delete is internally a new revision with `"_deleted": true` (a **tombstone**). The tombstone propagates through replication so other replicas also delete the document. To remove tombstones entirely (rarely needed) use the **`_purge`** endpoint — but purge is local and does **not** replicate, so use it with care.

### 4.5 Copying Documents

CouchDB supports a non-standard `COPY` verb:

```bash
curl -X COPY http://admin:secret@127.0.0.1:5984/mydb/user:alice \
  -H 'Destination: user:alice-backup'
# {"id":"user:alice-backup","rev":"1-..."}
```

### 4.6 Attachments

Documents can carry binary **attachments** (images, PDFs) stored alongside the JSON.

```bash
# Add/replace an attachment (rev required as query param)
curl -X PUT 'http://admin:secret@127.0.0.1:5984/mydb/user:alice/avatar.png?rev=2-...' \
  -H 'Content-Type: image/png' \
  --data-binary @avatar.png
# {"ok":true,"id":"user:alice","rev":"3-..."}

# Retrieve it
curl http://admin:secret@127.0.0.1:5984/mydb/user:alice/avatar.png -o avatar.png

# Delete it
curl -X DELETE 'http://admin:secret@127.0.0.1:5984/mydb/user:alice/avatar.png?rev=3-...'
```

Attachments are convenient but bloat replication and compaction; for large blobs prefer an object store and keep only a reference in the document.

### 4.7 Bulk Operations

The single most important throughput tool is **`_bulk_docs`** — create, update, and delete many documents in one request.

```bash
curl -X POST http://admin:secret@127.0.0.1:5984/mydb/_bulk_docs \
  -H 'Content-Type: application/json' \
  -d '{
    "docs": [
      {"_id":"order:1","type":"order","total":10},
      {"_id":"order:2","type":"order","total":20},
      {"_id":"user:alice","_rev":"3-...","name":"Alice (bulk)"},
      {"_id":"order:old","_rev":"5-...","_deleted":true}
    ]
  }'
```

The response is a per-document array; some may succeed while others return `{"id":"...","error":"conflict"}`. Inspect each result.

Bulk **read** with `_all_docs` POST:

```bash
curl -X POST http://admin:secret@127.0.0.1:5984/mydb/_all_docs \
  -H 'Content-Type: application/json' \
  -d '{"keys":["user:alice","order:1"],"include_docs":true}'
```

### 4.8 Listing Documents with `_all_docs`

`_all_docs` is a built-in view keyed by `_id`, supporting ordered range scans and pagination:

```bash
# First page
curl 'http://admin:secret@127.0.0.1:5984/mydb/_all_docs?include_docs=true&limit=100'

# Range scan over a key prefix (all "order:" docs)
curl 'http://admin:secret@127.0.0.1:5984/mydb/_all_docs?startkey="order:"&endkey="order:￿"&include_docs=true'
```

| Parameter | Effect |
|---|---|
| `include_docs` | Return full document bodies, not just IDs/revs. |
| `limit` | Max rows returned. |
| `startkey` / `endkey` | Inclusive range over `_id` (JSON-encoded). |
| `skip` | Skip N rows (avoid for deep paging — use key-based paging). |
| `descending` | Reverse order (swap startkey/endkey). |

**Pagination tip:** for large result sets, page by `startkey` of the next ID rather than `skip`, which scans and discards rows.

### 4.9 The Changes Feed

`_changes` is the foundation of reactive apps and replication:

```bash
# Long-poll for changes since a checkpoint
curl 'http://admin:secret@127.0.0.1:5984/mydb/_changes?since=now&feed=longpoll&timeout=60000'

# Continuous stream
curl 'http://admin:secret@127.0.0.1:5984/mydb/_changes?feed=continuous&since=0&include_docs=true'
```

Feed modes: `normal` (one shot), `longpoll` (waits for the next change), `continuous` (a never-ending stream), `eventsource` (Server-Sent Events).

### 4.10 Validate Document Update Functions (VDU)

A design document may include a `validate_doc_update` function that runs on **every** write and can reject invalid documents:

```json
{
  "_id": "_design/validation",
  "validate_doc_update": "function(newDoc, oldDoc, userCtx) {  if (!newDoc._deleted && !newDoc.type) {    throw({forbidden: 'every doc must have a type'});  }}"
}
```

A `throw({forbidden: ...})` yields HTTP 403; `throw({unauthorized: ...})` yields 401.

### Key Takeaways

- **CRUD = HTTP verbs:** `PUT`/`POST` create, `GET` read, `PUT`-with-`_rev` update, `DELETE` (tombstone) delete.
- Updates are **whole-document read-modify-write** with `_rev`; stale revs return **409**.
- Use **`_bulk_docs`** for high-throughput writes and `_all_docs` (POST with `keys`) for batch reads.
- **`_all_docs`** is the built-in `_id` index — paginate by **key range**, not `skip`.
- **`_changes`** (normal/longpoll/continuous/eventsource) drives reactive apps and replication.
- Store large binaries as **attachments** sparingly; enforce invariants with **`validate_doc_update`**.
