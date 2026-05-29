# Meilisearch
## 4. Indexes & Documents

Indexes and documents are the two fundamental data structures in Meilisearch. This chapter covers
creating and managing indexes, adding and updating documents, supported data formats, the primary
key, and nested data.

### Indexes

An **index** is a named collection of documents with shared settings. Its unique identifier is the
`uid`, which may contain letters (case-sensitive), digits, hyphens, and underscores.

Create an index explicitly:

```bash
curl -X POST 'http://localhost:7700/indexes' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{ "uid": "movies", "primaryKey": "id" }'
```

Indexes are also **created implicitly** the first time you add documents to a non-existent index.

List, fetch, update, and delete indexes:

```bash
# List indexes (paginated)
curl 'http://localhost:7700/indexes?limit=20&offset=0' \
  -H 'Authorization: Bearer aSampleMasterKey'

# Get one index
curl 'http://localhost:7700/indexes/movies' \
  -H 'Authorization: Bearer aSampleMasterKey'

# Update the primary key (only allowed when no documents exist yet)
curl -X PATCH 'http://localhost:7700/indexes/movies' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{ "primaryKey": "movie_id" }'

# Delete an index
curl -X DELETE 'http://localhost:7700/indexes/movies' \
  -H 'Authorization: Bearer aSampleMasterKey'
```

### The Primary Key

Every document needs a **primary key** field whose value is unique within the index. Rules:

- The value must be an **integer** or a **string** containing only `A-Z a-z 0-9 - _`.
- If not set on the index, Meilisearch infers it from the **first field containing `id`** (case-insensitive).
- Adding a document whose primary-key value already exists performs an **upsert** (replace or update).

```bash
# Set the primary key at add time via query parameter
curl -X POST 'http://localhost:7700/indexes/movies/documents?primaryKey=id' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary @movies.json
```

### Adding & Updating Documents

There are two write modes:

- **`POST` (add or update)**: existing documents are **partially merged** — only provided fields change.
- **`PUT` (add or replace)**: existing documents are **fully replaced** by the new object.

```bash
# Add or REPLACE documents (PUT)
curl -X PUT 'http://localhost:7700/indexes/movies/documents' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '[{"id":1,"title":"Carol","rating":8.5}]'

# Add or UPDATE documents (POST) — only updates the "rating" field on doc 1
curl -X POST 'http://localhost:7700/indexes/movies/documents' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '[{"id":1,"rating":9.0}]'
```

Both return a **task** you can poll (see the architecture chapter).

### Supported Data Formats

Meilisearch accepts **JSON**, **NDJSON**, and **CSV**. Set the matching `Content-Type`:

```bash
# NDJSON (newline-delimited JSON — efficient for large/streamed payloads)
curl -X POST 'http://localhost:7700/indexes/movies/documents' \
  -H 'Content-Type: application/x-ndjson' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary @movies.ndjson

# CSV
curl -X POST 'http://localhost:7700/indexes/movies/documents' \
  -H 'Content-Type: text/csv' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary @movies.csv
```

For CSV, you can declare column types in the header (e.g. `release_year:number`,
`in_theaters:boolean`); otherwise values are treated as strings.

### Reading & Deleting Documents

```bash
# Get a single document (optionally select fields)
curl 'http://localhost:7700/indexes/movies/documents/1?fields=title,genres' \
  -H 'Authorization: Bearer aSampleMasterKey'

# Browse documents (paginated) — NOT a search, just raw retrieval
curl 'http://localhost:7700/indexes/movies/documents?limit=50&offset=0' \
  -H 'Authorization: Bearer aSampleMasterKey'

# Delete one document
curl -X DELETE 'http://localhost:7700/indexes/movies/documents/1' \
  -H 'Authorization: Bearer aSampleMasterKey'

# Delete documents by filter
curl -X POST 'http://localhost:7700/indexes/movies/documents/delete' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{ "filter": "rating < 5" }'

# Delete ALL documents in the index
curl -X DELETE 'http://localhost:7700/indexes/movies/documents' \
  -H 'Authorization: Bearer aSampleMasterKey'
```

### Nested Documents

Documents may contain nested objects and arrays. Sub-fields are addressed with **dot notation**
everywhere (search attributes, filters, sort):

```json
{
  "id": 1,
  "title": "Pride and Prejudice",
  "author": { "name": "Jane Austen", "country": "UK" },
  "ratings": { "imdb": 7.8, "rt": 87 }
}
```

You can then make `author.name` searchable or `ratings.imdb` filterable/sortable via settings.

### SDK Example (Python)

```python
import meilisearch, json

client = meilisearch.Client('http://localhost:7700', 'aSampleMasterKey')
index = client.index('movies')

with open('movies.json') as f:
    documents = json.load(f)

task = index.add_documents(documents)      # asynchronous
client.wait_for_task(task.task_uid)        # block until done

doc = index.get_document(1)
print(doc)
```

### Batching & Throughput Tips

- Send documents in **large batches** (e.g. tens of thousands per request) rather than one at a time.
- Prefer **NDJSON** for very large payloads to reduce parsing overhead.
- Group multiple write tasks; Meilisearch automatically **batches** enqueued tasks for efficiency.
- Update settings **before** the first big import when possible, since changing some settings
  triggers a reindex.

### Key Takeaways

- An **index** groups documents and owns settings; create it explicitly or implicitly.
- Every document needs a unique **primary key** (integer or `A-Z a-z 0-9 - _` string); same key = **upsert**.
- Use **`POST`** for partial updates and **`PUT`** for full replacement.
- Supported formats are **JSON**, **NDJSON**, and **CSV**; all writes are **asynchronous tasks**.
- Address **nested fields** with dot notation; **batch** large imports for best indexing throughput.
