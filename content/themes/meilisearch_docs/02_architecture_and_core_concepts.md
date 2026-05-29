# Meilisearch
## 2. Architecture & Core Concepts

Understanding how Meilisearch is built internally helps you reason about its performance
characteristics, the asynchronous nature of writes, and how to model your data. This chapter
covers the internal architecture and the core conceptual building blocks.

### High-Level Architecture

Meilisearch is distributed as a **single self-contained binary** with no external dependencies —
no separate database, no JVM, no message broker. Internally it is organized as a **Rust workspace**
of several crates that layer cleanly on top of each other:

| Component          | Role                                                                  |
|--------------------|-----------------------------------------------------------------------|
| `meilisearch`      | The HTTP server (built on **actix-web**) exposing the REST API        |
| `index-scheduler`  | Orchestrates and queues asynchronous **tasks** (writes, settings)     |
| `milli`            | The core search engine: indexing pipeline + query execution           |
| `arroy`            | Approximate nearest-neighbor (ANN) vector store for semantic search   |
| **LMDB**           | The embedded, memory-mapped key-value store backing all persistence   |

The data flow looks like this:

```
HTTP request (actix-web)
        │
        ▼
   meilisearch server  ──►  index-scheduler  ──►  task queue (LMDB)
        │                                              │
        │ (search, synchronous)                        ▼ (write, asynchronous)
        ▼                                          milli indexer
   milli query engine  ◄────────  inverted index + arroy vector index (LMDB)
```

### Persistence: LMDB

Meilisearch stores everything — documents, settings, the inverted index, vector indexes, and the
task queue — in **LMDB**, a memory-mapped B+tree key-value store. Because LMDB is memory-mapped,
frequently accessed data is served straight from the OS page cache, which is a big part of why
search latency is so low. The on-disk data lives in a directory specified by `--db-path`
(default `./data.ms`).

### Indexing Pipeline

When documents are added, the **milli** crate runs a parallel **extraction pipeline** that:

1. Parses the incoming JSON / NDJSON / CSV payload.
2. Tokenizes textual fields (handling many scripts and languages).
3. Builds an **inverted index** (term → list of documents) for keyword search.
4. Optionally generates **embeddings** and stores **vector indexes** (via arroy) for semantic search.
5. Computes auxiliary structures for **filtering**, **faceting**, and **sorting**.

The indexer was significantly rewritten in recent versions (v1.12 onward) for much higher throughput
and lower memory usage. Indexing is **asynchronous** so that searches remain fast and available
while data is being processed.

### Asynchronous Tasks

A defining concept: almost every **write operation** returns immediately with a **task** object
rather than blocking until completion.

```bash
curl -X POST 'http://localhost:7700/indexes/movies/documents' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  -H 'Content-Type: application/json' \
  --data-binary '[{"id":1,"title":"Carol"}]'
```

Response:

```json
{
  "taskUid": 0,
  "indexUid": "movies",
  "status": "enqueued",
  "type": "documentAdditionOrUpdate",
  "enqueuedAt": "2026-05-29T10:00:00Z"
}
```

You then poll the task until it reaches a terminal state (`succeeded` or `failed`):

```bash
curl 'http://localhost:7700/tasks/0' \
  -H 'Authorization: Bearer aSampleMasterKey'
```

Task statuses progress through: `enqueued` → `processing` → `succeeded` | `failed` | `canceled`.

Most SDKs provide a helper to wait for completion:

```javascript
import { MeiliSearch } from 'meilisearch'
const client = new MeiliSearch({ host: 'http://localhost:7700', apiKey: 'aSampleMasterKey' })

const task = await client.index('movies').addDocuments([{ id: 1, title: 'Carol' }])
await client.waitForTask(task.taskUid)   // blocks until the task finishes
```

### Core Concepts in Depth

**Documents** are JSON objects. Fields can be strings, numbers, booleans, arrays, `null`, or
**nested objects**. Nested fields are addressed with dot notation (e.g. `author.name`).

**Indexes** group documents and own their own **settings**. Each index has a unique string
`uid`. There is no fixed schema — Meilisearch infers field structure as documents arrive
(schemaless), although you control behavior through settings.

**The primary key** uniquely identifies each document. If you do not set it explicitly, Meilisearch
tries to infer it from a field whose name contains `id` (case-insensitive). Adding a document with
an existing primary-key value **replaces or updates** the document (upsert semantics).

```json
{
  "id": 42,
  "title": "Interstellar",
  "author": { "name": "Jonathan Nolan", "born": 1976 },
  "tags": ["space", "time"]
}
```

### Search Execution

A search query is **synchronous** and runs through milli's query engine: candidate documents are
retrieved from the inverted index (and/or vector index for semantic/hybrid search), then sorted by
the chain of **ranking rules** before the top results are returned. Because the indexes are already
built and memory-mapped, this typically takes a few milliseconds.

### Scaling Model (2026)

Historically a single Meilisearch instance handled an index. Modern Meilisearch (especially on
Cloud) supports **horizontal scaling** through **sharding** (data split across nodes) and
**replication** (copies for availability and read throughput). A search **fans out** across shard
nodes, each searches its slice, and a leader **merges and ranks** the results — done via
**federated search** under the hood.

### Key Takeaways

- Meilisearch is a single Rust binary built from layered crates: `meilisearch` (HTTP),
  `index-scheduler` (tasks), `milli` (engine), `arroy` (vectors), all persisted in **LMDB**.
- **Writes are asynchronous tasks**; **searches are synchronous** and fast.
- Memory-mapped LMDB plus prebuilt inverted/vector indexes explain the low search latency.
- Documents are schemaless JSON with a **primary key**; indexes own their **settings**.
- Scaling is achieved through **sharding and replication** with federated, fan-out search.
