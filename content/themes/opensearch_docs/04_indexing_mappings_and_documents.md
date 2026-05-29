# OpenSearch
## 4. Indexing, Mappings, and Documents

Indexing is the process of storing documents so they become searchable. This chapter covers documents, mappings (the schema), analyzers, and bulk/CRUD operations.

### Documents and Indices

A **document** is a JSON object stored in an **index**. Each document has a unique `_id` and belongs to exactly one index. Index names are lowercase and cannot contain spaces or several special characters.

### CRUD Operations

```json
// Create with an explicit ID (PUT)
PUT /products/_doc/1
{ "name": "Wireless Mouse", "price": 24.99, "in_stock": true }

// Create with an auto-generated ID (POST)
POST /products/_doc
{ "name": "Keyboard", "price": 49.99 }

// Read
GET /products/_doc/1

// Update specific fields (partial update)
POST /products/_update/1
{ "doc": { "price": 19.99 } }

// Scripted update
POST /products/_update/1
{ "script": { "source": "ctx._source.price *= params.factor", "params": { "factor": 0.9 } } }

// Delete
DELETE /products/_doc/1
```

`_create` enforces that the document must not already exist:

```json
PUT /products/_create/1
{ "name": "Monitor", "price": 199.0 }
```

### Mappings: The Schema

A **mapping** defines field names and their **data types**, plus how each field is analyzed and indexed.

#### Dynamic Mapping

By default OpenSearch **infers types** from the first document (dynamic mapping). Convenient for prototyping but risky in production — a stray value can lock in the wrong type. Control it with `dynamic`:

```json
PUT /events
{ "mappings": { "dynamic": "strict" } }  // reject unknown fields
```

#### Explicit Mapping

Define the schema up front for predictable behavior:

```json
PUT /products
{
  "settings": {
    "number_of_shards": 1,
    "number_of_replicas": 1
  },
  "mappings": {
    "properties": {
      "name":        { "type": "text",
                       "fields": { "keyword": { "type": "keyword" } } },
      "description": { "type": "text", "analyzer": "english" },
      "price":       { "type": "scaled_float", "scaling_factor": 100 },
      "in_stock":    { "type": "boolean" },
      "tags":        { "type": "keyword" },
      "created_at":  { "type": "date", "format": "strict_date_optional_time||epoch_millis" },
      "location":    { "type": "geo_point" },
      "embedding":   { "type": "knn_vector", "dimension": 768 }
    }
  }
}
```

### Common Field Types

| Category | Types |
|----------|-------|
| **Text** | `text` (analyzed full-text), `keyword` (exact/aggregatable), `match_only_text` |
| **Numeric** | `long`, `integer`, `short`, `byte`, `double`, `float`, `half_float`, `scaled_float` |
| **Date** | `date`, `date_nanos` |
| **Boolean** | `boolean` |
| **Binary** | `binary` |
| **Range** | `integer_range`, `date_range`, `ip_range`, etc. |
| **Complex** | `object`, `nested`, `flat_object`, `join` |
| **Specialized** | `ip`, `geo_point`, `geo_shape`, `knn_vector`, `completion`, `alias` |

### text vs. keyword — The Most Important Distinction

- **`text`** is run through an analyzer, broken into tokens, and used for **full-text relevance search** (`match`). It cannot be used efficiently for sorting or aggregations.
- **`keyword`** is stored verbatim, used for **exact matches** (`term`), sorting, and aggregations.

The common pattern is a **multi-field**: index a string as both, as shown above with `name` + `name.keyword`.

### Analyzers

An **analyzer** transforms text into tokens at index and query time, composed of:

1. **Character filters** — pre-process raw text (e.g., strip HTML).
2. **Tokenizer** — splits text into tokens (e.g., `standard`, `whitespace`).
3. **Token filters** — modify tokens (lowercase, stop words, stemming, synonyms).

Test an analyzer directly:

```json
POST /_analyze
{
  "analyzer": "english",
  "text": "The Running Foxes are quick!"
}
// -> tokens: run, fox, quick
```

Define a custom analyzer:

```json
PUT /articles
{
  "settings": {
    "analysis": {
      "analyzer": {
        "my_analyzer": {
          "type": "custom",
          "tokenizer": "standard",
          "filter": ["lowercase", "asciifolding", "my_synonyms"]
        }
      },
      "filter": {
        "my_synonyms": {
          "type": "synonym",
          "synonyms": ["laptop, notebook", "tv, television"]
        }
      }
    }
  }
}
```

### Bulk Indexing

For throughput, use the **Bulk API** — newline-delimited JSON (NDJSON), action line then source line. Each line must end with `\n`.

```json
POST /_bulk
{ "index": { "_index": "products", "_id": "1" } }
{ "name": "Mouse", "price": 24.99 }
{ "index": { "_index": "products", "_id": "2" } }
{ "name": "Keyboard", "price": 49.99 }
{ "update": { "_index": "products", "_id": "1" } }
{ "doc": { "price": 22.99 } }
{ "delete": { "_index": "products", "_id": "3" } }
```

Target bulk request size of **5–15 MiB** and tune upward until throughput plateaus.

### Index Templates and Aliases

**Index templates** apply settings/mappings automatically to indices matching a pattern — essential for time-series data:

```json
PUT /_index_template/logs-template
{
  "index_patterns": ["logs-*"],
  "template": {
    "settings": { "number_of_shards": 3, "number_of_replicas": 1 },
    "mappings": {
      "properties": {
        "@timestamp": { "type": "date" },
        "message":    { "type": "text" },
        "level":      { "type": "keyword" }
      }
    }
  }
}
```

**Aliases** give a stable name across many physical indices (useful for zero-downtime reindexing and rollover):

```json
POST /_aliases
{
  "actions": [
    { "add": { "index": "logs-2026.05", "alias": "logs-current" } }
  ]
}
```

### Reindexing

To change mappings that cannot be modified in place, create a new index and copy data:

```json
POST /_reindex
{
  "source": { "index": "products" },
  "dest":   { "index": "products_v2" }
}
```

### Key Takeaways

- Documents are JSON objects in an index; use the CRUD, `_update`, and `_bulk` APIs to manage them.
- Mappings are the schema — prefer **explicit mappings** in production over dynamic inference.
- Understand `text` (analyzed, for full-text search) vs. `keyword` (exact, for sort/aggregate); use multi-fields to get both.
- Analyzers (char filters + tokenizer + token filters) shape how text is searched; test them with `_analyze`.
- Use bulk requests (5–15 MiB), index templates for patterns, aliases for stable naming, and `_reindex` to evolve schemas.
