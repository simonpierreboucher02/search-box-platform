# Typesense
## 1. Introduction & Fundamentals

Typesense is an **open-source, typo-tolerant search engine** optimized for *instant* (sub-50ms) search-as-you-type experiences. It is written in C++, ships as a single statically-linked binary, keeps its entire index **in memory (RAM)**, and exposes a clean REST/HTTP API. It positions itself as an easier-to-operate alternative to Elasticsearch and an open-source alternative to hosted services like Algolia (for keyword search) and Pinecone (for vector search).

As of mid-2026 the latest stable release is **v30.2** (released April 2026). This documentation set targets the v30.x API surface.

### Why Typesense Exists

Traditional search stacks are powerful but operationally heavy: Elasticsearch requires JVM tuning, shard management, and a coordination layer; hosted SaaS search is fast to start but expensive and opaque at scale. Typesense aims for a middle ground:

- **Developer-friendly defaults** — sensible relevance ranking out of the box, no analyzer configuration required for most use cases.
- **Operational simplicity** — one binary, built-in clustering, no external coordination service (no ZooKeeper, no etcd).
- **Performance** — in-memory index, C++ core, designed for low-latency instant search.

### Core Capabilities

| Capability | Description |
|------------|-------------|
| Typo tolerance | Automatic fuzzy matching (1–2 typos) tuned by token length |
| Faceting | Aggregate counts and numeric stats for filtering UIs |
| Filtering | Boolean expressions over numeric, string, geo, and bool fields |
| Sorting & ranking | Multi-field tie-breaking ranking with text-match scoring |
| Vector search | Native HNSW vector index for semantic / nearest-neighbor search |
| Hybrid search | Fused keyword + semantic ranking in a single query |
| Auto-embedding | Generate embeddings at index & query time via built-in or remote models |
| Conversational search (RAG) | Built-in retrieval-augmented generation over your data |
| Geo search | Filter and sort by distance / within polygons |
| Synonyms & curation | Query rewriting and pinning/hiding of specific results |
| Multi-tenancy | Scoped, HMAC-signed search keys with embedded filters |

### Key Concepts & Vocabulary

- **Collection** — analogous to a table; defined by a *schema* describing fields and their types.
- **Document** — a JSON object stored in a collection; each has a string `id` (auto-generated if omitted).
- **Field** — a typed attribute of a document; can be `index`-ed, `facet`-ed, `sort`-able, or `optional`.
- **Schema** — the field definitions for a collection; can be explicit, partially dynamic, or fully auto-detected.
- **API key** — credential controlling which *actions* may be performed on which *collections*.
- **Search parameters** — `q`, `query_by`, `filter_by`, `facet_by`, `sort_by`, etc., that shape each query.

### A First Look at the API

Typesense speaks HTTP+JSON. Every request includes the `X-TYPESENSE-API-KEY` header.

```bash
# Health check
curl http://localhost:8108/health
# => {"ok":true}

# Server stats / version
curl http://localhost:8108/debug \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"
```

A minimal end-to-end flow: create a collection, add a document, search.

```bash
# 1. Create a collection
curl http://localhost:8108/collections \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" \
  -X POST -H 'Content-Type: application/json' \
  -d '{
    "name": "books",
    "fields": [
      {"name": "title",  "type": "string"},
      {"name": "author", "type": "string", "facet": true},
      {"name": "year",   "type": "int32"}
    ],
    "default_sorting_field": "year"
  }'

# 2. Index a document
curl "http://localhost:8108/collections/books/documents" \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" \
  -X POST -H 'Content-Type: application/json' \
  -d '{"title":"The Pragmatic Programmer","author":"Hunt","year":1999}'

# 3. Search (note typo: "programer")
curl "http://localhost:8108/collections/books/documents/search\
?q=programer&query_by=title"
```

### Official Client SDKs

Typesense maintains first-party SDKs that wrap the REST API; the same concepts apply across all of them.

| Language | Package |
|----------|---------|
| JavaScript / TypeScript | `typesense` (npm) |
| Python | `typesense` (pip) |
| PHP | `typesense/typesense-php` |
| Ruby | `typesense` (gem) |
| Java | `org.typesense:typesense-java` |
| Go | `github.com/typesense/typesense-go` |
| Dart | `typesense` (pub) |

A JS quick start mirroring the curl flow above:

```javascript
import Typesense from 'typesense';

const client = new Typesense.Client({
  nodes: [{ host: 'localhost', port: 8108, protocol: 'http' }],
  apiKey: process.env.TYPESENSE_API_KEY,
  connectionTimeoutSeconds: 2,
});

const results = await client
  .collections('books')
  .documents()
  .search({ q: 'programer', query_by: 'title' });

console.log(results.hits.map(h => h.document.title));
```

### When to Choose Typesense

Typesense is an excellent fit when you want fast instant-search, typo tolerance, and modern vector/semantic capabilities without operating a heavyweight cluster. It is a particularly strong choice for product search, in-app search, documentation search, and AI-powered (RAG) search experiences. For petabyte-scale log analytics or full text-analytics pipelines, a system like Elasticsearch/OpenSearch may remain more appropriate.

### Key Takeaways

- Typesense is an open-source, in-memory, typo-tolerant search engine written in C++; latest stable is **v30.2**.
- The data model is **Collections → Documents → Fields**, defined by a **schema**.
- It offers keyword search, faceting/filtering, vector & hybrid semantic search, and conversational RAG.
- All interaction is via a simple **HTTP+JSON REST API** secured by the `X-TYPESENSE-API-KEY` header.
- First-party SDKs exist for JS, Python, PHP, Ruby, Java, Go, and Dart.
- It prioritizes developer ergonomics and operational simplicity over the breadth of a general-purpose analytics engine.
