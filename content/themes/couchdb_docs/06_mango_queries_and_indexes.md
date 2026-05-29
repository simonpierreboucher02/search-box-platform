# Apache CouchDB
## 6. Mango Queries and Indexes

**Mango** is CouchDB's declarative, JSON-based query language, exposed through the **`_find`** endpoint and indexes through **`_index`**. Inspired by MongoDB's query syntax, it lets developers filter, sort, and paginate documents without writing JavaScript MapReduce. This is the recommended starting point for most ad-hoc queries.

### 6.1 The `_find` Endpoint

You POST a JSON query body with a **`selector`** (the filter) and optional fields like `fields`, `sort`, `limit`, `skip`, and `use_index`.

```bash
curl -X POST http://admin:secret@127.0.0.1:5984/mydb/_find \
  -H 'Content-Type: application/json' \
  -d '{
    "selector": { "type": "user", "age": { "$gte": 21 } },
    "fields": ["_id", "name", "age"],
    "sort": [{ "age": "asc" }],
    "limit": 25
  }'
```

Response:

```json
{
  "docs": [
    {"_id":"user:bob","name":"Bob","age":31},
    {"_id":"user:alice","name":"Alice","age":42}
  ],
  "bookmark": "g1AAAABweJ...",
  "execution_stats": null
}
```

The **`bookmark`** is how you paginate (see 6.6). Add `"execution_stats": true` to the request to get `docs_examined`, `docs_returned`, and timing — essential for spotting full scans.

### 6.2 The Selector Syntax

A **selector** is a JSON object of field conditions. Implicit equality and implicit `$and` keep simple queries terse:

```json
{ "type": "order", "status": "shipped" }
```

is equivalent to:

```json
{ "$and": [ { "type": { "$eq": "order" } }, { "status": { "$eq": "shipped" } } ] }
```

### 6.3 Condition Operators

| Operator | Meaning |
|---|---|
| `$eq`, `$ne` | Equal / not equal |
| `$gt`, `$gte`, `$lt`, `$lte` | Comparison |
| `$in`, `$nin` | Value in / not in array |
| `$exists` | Field present (true/false) |
| `$type` | JSON type check (`"string"`, `"number"`, ...) |
| `$regex` | Regular expression match (string fields) |
| `$beginsWith` | String prefix match (range-friendly) |
| `$size` | Array length equals |
| `$mod` | `[divisor, remainder]` modulo test |
| `$all` | Array contains all listed values |
| `$elemMatch` | At least one array element matches a sub-selector |
| `$allMatch` | All array elements match a sub-selector |

**Combination operators:** `$and`, `$or`, `$not`, `$nor`.

```json
{
  "$and": [
    { "type": "product" },
    { "$or": [ { "price": { "$lt": 10 } }, { "on_sale": true } ] },
    { "tags": { "$elemMatch": { "$eq": "featured" } } }
  ]
}
```

> **Range-friendly operators matter.** Only operators describing a contiguous value range — `$eq`, `$gt`, `$gte`, `$lt`, `$lte`, `$beginsWith` — can drive an efficient `json` index scan. `$ne`, `$regex`, `$nin`, `$not`, etc. cannot use an index as the *primary* filter and force the query planner to scan a broader candidate set and post-filter in memory.

### 6.4 Creating Indexes (`_index`)

Without a matching index, Mango falls back to a **full database scan** (and warns you). Create a **`json`** index over the fields you filter/sort on:

```bash
curl -X POST http://admin:secret@127.0.0.1:5984/mydb/_index \
  -H 'Content-Type: application/json' \
  -d '{
    "index": { "fields": ["type", "age"] },
    "name": "type-age-index",
    "type": "json"
  }'
# {"result":"created","id":"_design/...","name":"type-age-index"}
```

A `json` index is internally a **MapReduce view**, so it is incrementally maintained just like any view. List and delete indexes:

```bash
curl http://admin:secret@127.0.0.1:5984/mydb/_index
curl -X DELETE http://admin:secret@127.0.0.1:5984/mydb/_index/_design/<ddoc>/json/<name>
```

### 6.5 Index Selection and `use_index`

The query planner picks the index whose fields most closely match the selector and sort. Among equally matching `json` indexes, it prefers the one with **the fewest fields**. The **order of fields** in a compound index matters — it mirrors the sort key order, so an index on `["type","age"]` serves `sort:[{type},{age}]` but not `sort:[{age}]` alone.

Force a specific index when needed:

```json
{
  "selector": { "type": "user", "age": { "$gte": 21 } },
  "use_index": "type-age-index"
}
```

> A query's **`sort`** fields must be covered by the chosen index in the same order/direction, otherwise CouchDB returns `no_usable_index`. Plan the index for both the filter and the sort.

### 6.6 Pagination with Bookmarks

Mango paginates with **bookmarks**, not numeric offsets — far more efficient than `skip`:

```bash
# Page 1
curl -X POST .../mydb/_find -d '{"selector":{"type":"user"},"limit":50}'
# -> returns "bookmark":"g1AAAA..."

# Page 2: pass the previous bookmark
curl -X POST .../mydb/_find \
  -d '{"selector":{"type":"user"},"limit":50,"bookmark":"g1AAAA..."}'
```

When no more results exist, the returned `docs` array is empty (the bookmark may still be present).

### 6.7 Partial Indexes

A **partial index** indexes only documents matching a selector, shrinking the index and speeding builds for highly skewed data:

```bash
curl -X POST http://admin:secret@127.0.0.1:5984/mydb/_index \
  -H 'Content-Type: application/json' \
  -d '{
    "index": {
      "fields": ["status"],
      "partial_filter_selector": { "type": "order", "archived": false }
    },
    "name": "active-orders",
    "type": "json"
  }'
```

To use it you must reference it explicitly with `use_index`, since the planner will not auto-select a partial index.

### 6.8 Text Indexes vs. Nouveau

Mango also supports `"type": "text"` indexes (powered by the legacy Clouseau/Lucene integration) for flexible field-agnostic queries. For modern full-text search, CouchDB 3.4+ ships **Nouveau** — a from-scratch Lucene (Lucene 10 in 3.5.2, requires Java 21) full-text engine with analyzers, tokenization, stemming, faceting, and sorting, queried via its own `_design/<dd>/_nouveau/<index>` endpoint. Prefer Nouveau for rich text search; use Mango `json` indexes for structured filtering.

### 6.9 Avoiding the Full Scan

If a query is slow, check `execution_stats`:

```json
{ "selector": { "type": "user" }, "execution_stats": true }
```

```json
"execution_stats": {
  "total_keys_examined": 0,
  "total_docs_examined": 100000,
  "results_returned": 12,
  "execution_time_ms": 940.2
}
```

`total_docs_examined` ≫ `results_returned` is the classic symptom of a missing index. The HTTP response also includes a `warning` field when no index could be used.

### Key Takeaways

- **Mango** is declarative JSON querying via **`_find`**; selectors use MongoDB-style operators with implicit `$and`/`$eq`.
- Always back queries with a **`json` index** (`_index`); without one CouchDB does a **full scan** and warns.
- Only **range operators** (`$eq`/`$gt`/`$gte`/`$lt`/`$lte`/`$beginsWith`) use an index efficiently; `$ne`, `$regex`, `$nin` force post-filtering.
- Compound index **field order** must match both the selector and the **sort**; use **`use_index`** to force selection.
- Paginate with **bookmarks**, not `skip`; use **partial indexes** for skewed data.
- For rich text search use **Nouveau** (Lucene 10, Java 21); use Mango `json` indexes for structured filtering.
