# Meilisearch
## 1. Introduction & Fundamentals

Meilisearch is a **fast, open-source search engine** written in Rust. It is designed to deliver
**relevant search results in under 50 milliseconds** out of the box, with sensible defaults that
make it easy for developers to add a great search experience to any application. It combines
classic full-text keyword search with **typo tolerance**, **filtering**, **faceting**, and modern
**AI-powered (hybrid and semantic) search** in a single, self-contained binary.

### What Meilisearch Is (and Is Not)

Meilisearch focuses on the **search-as-you-type** use case: instant, forgiving, and
human-friendly search. It is frequently compared to Algolia (a commercial SaaS) and Elasticsearch
(a heavyweight, general-purpose engine).

| Aspect              | Meilisearch                          | Elasticsearch                       |
|---------------------|--------------------------------------|-------------------------------------|
| Primary use case    | Instant / typo-tolerant search       | General logging, analytics, search  |
| Setup complexity    | Single binary, minimal config        | Cluster, JVM tuning required        |
| Default relevancy   | Excellent out of the box             | Requires significant tuning         |
| Language            | Rust                                 | Java                                |
| Typo tolerance      | Built-in, on by default              | Manual fuzzy queries                |
| AI / hybrid search  | Built-in embedders                   | Plugins / external setup            |

Meilisearch is **not** a general-purpose database, an analytics engine, or a log-aggregation
system. It is purpose-built to make searching collections of documents fast and pleasant.

### Core Vocabulary

- **Document**: the basic unit of information. A document is a JSON object made of **fields**
  (attribute/value pairs). Each document must contain a **primary key** that uniquely identifies it.
- **Index**: a collection of documents that share a common structure and settings. Conceptually
  similar to a table in a relational database.
- **Field / Attribute**: a single key in a document, e.g. `title`, `genres`, `release_year`.
- **Primary key**: the special field whose value uniquely identifies a document (commonly `id`).
- **Setting**: per-index configuration controlling relevancy, filtering, and other behavior.
- **Task**: nearly all write operations (adding documents, updating settings) are **asynchronous**
  and tracked as tasks you can poll.

### A First Look at a Document

```json
{
  "id": 287947,
  "title": "Shazam!",
  "overview": "A boy is given the ability to become an adult superhero.",
  "genres": ["Action", "Comedy", "Fantasy"],
  "release_year": 2019,
  "rating": 7.0
}
```

A collection of such objects forms an index (e.g. `movies`).

### A 60-Second Tour

Run Meilisearch locally with Docker, add documents, and search — all with simple HTTP requests.

```bash
# 1. Start Meilisearch
docker run -it --rm -p 7700:7700 \
  -e MEILI_MASTER_KEY='aSampleMasterKey' \
  getmeili/meilisearch:v1.41

# 2. Add documents to the "movies" index
curl -X POST 'http://localhost:7700/indexes/movies/documents?primaryKey=id' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '[
    {"id":1,"title":"Carol","genres":["Romance","Drama"]},
    {"id":2,"title":"Wonder Woman","genres":["Action","Adventure"]}
  ]'

# 3. Search (note the typo — Meilisearch forgives it)
curl -X POST 'http://localhost:7700/indexes/movies/search' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{ "q": "carl" }'
```

The search response includes the matched documents and metadata:

```json
{
  "hits": [
    { "id": 1, "title": "Carol", "genres": ["Romance", "Drama"] }
  ],
  "query": "carl",
  "processingTimeMs": 1,
  "limit": 20,
  "offset": 0,
  "estimatedTotalHits": 1
}
```

### Why Developers Choose Meilisearch

- **Instant results**: searches typically complete in single-digit milliseconds.
- **Typo tolerance by default**: `carl` matches `Carol` with zero configuration.
- **Relevant out of the box**: a built-in chain of **ranking rules** sorts results sensibly.
- **Simple API**: a small, consistent REST API plus official SDKs for JavaScript, Python, PHP,
  Ruby, Go, Rust, Java, Swift, .NET, Dart, and more.
- **Search-as-you-type ready**: integrates with **InstantSearch** for prefix search and instant UI.
- **AI-ready**: native **hybrid search** combining keyword (BM25) and semantic (vector) search,
  with built-in embedders for OpenAI, Hugging Face, Ollama, Cohere, Mistral, and others.
- **Open source**: MIT-licensed core, with a managed **Meilisearch Cloud** offering.

### Deployment Options

1. **Self-hosted**: run the single binary or the official Docker image on your own infrastructure.
2. **Meilisearch Cloud**: a fully managed service that handles hosting, scaling, sharding,
   replication, backups, and monitoring.

### Editions and Recent Direction (2026)

As of early-to-mid 2026, Meilisearch has crossed the **v1.41** mark. Notable recent additions
include **dynamic sharding** for horizontal scaling, **dynamic search rules** for condition-based
document pinning, large indexing-speed improvements (up to ~7x on large payloads), and
**enterprise identity features** (SAML SSO via Okta, Azure AD, Google Workspace). Serverless
indexes on Cloud are on the roadmap for later in 2026.

### Key Takeaways

- Meilisearch is a Rust-based, open-source engine optimized for **fast, typo-tolerant,
  search-as-you-type** experiences.
- The fundamental concepts are **documents**, **indexes**, **fields**, and a **primary key**.
- It works great out of the box but is deeply configurable through per-index **settings**.
- It is available **self-hosted** (binary/Docker) or as **Meilisearch Cloud**.
- Modern Meilisearch supports **AI-powered hybrid and semantic search** natively, no separate
  vector database required.
