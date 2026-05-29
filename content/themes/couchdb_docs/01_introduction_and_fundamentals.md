# Apache CouchDB
## 1. Introduction and Fundamentals

Apache **CouchDB** is an open-source, **document-oriented NoSQL database** written in **Erlang/OTP**. Its defining traits are a native **HTTP/JSON API**, **multi-master (master-master) replication**, and a design philosophy of *reliability first*. CouchDB is purpose-built for the web: every database, document, view, and administrative action is reachable over HTTP, making it equally at home on a server, in a container, or embedded in a phone or browser (via compatible implementations such as PouchDB and Couchbase Lite).

This guide is a fundamentals-to-production learning path covering the **3.x line**, with the current stable release being **CouchDB 3.5.2** (released May 2026).

### 1.1 What Problem Does CouchDB Solve?

Traditional relational databases assume an always-connected, single-source-of-truth topology. CouchDB instead embraces **offline-first** and **distributed** realities:

- **Sync anywhere.** The **Couch Replication Protocol** moves data bidirectionally between clusters, edge servers, mobile devices, and browsers.
- **No schema migrations.** Documents are self-describing JSON; fields can vary between documents in the same database.
- **Crash resilience.** Each node uses an **append-only** on-disk format, so an interrupted write never corrupts existing data.
- **Horizontal scale.** A cluster presents a single logical database across many nodes with **sharding** and **replication**.

### 1.2 Core Concepts

| Concept | Description |
|---|---|
| **Document** | A self-contained JSON object, the atomic unit of data. Has `_id` and `_rev`. |
| **Database** | A flat, unordered collection of documents (no nested databases). |
| **Revision (`_rev`)** | Version token used for **MVCC** and optimistic concurrency. |
| **Design document** | A special document (`_design/...`) holding views, validation, filters. |
| **View** | A **MapReduce** index materialized into a B-tree. |
| **Mango query** | A declarative JSON query (`_find`) backed by indexes. |
| **Replication** | Incremental, resumable copying of changes between databases. |
| **Changes feed** | An ordered stream of database mutations (`_changes`). |

### 1.3 Everything Is HTTP

There is no proprietary wire protocol or client driver requirement. You interact with CouchDB using ordinary HTTP verbs:

```bash
# Check that the server is alive
curl http://127.0.0.1:5984/

# Typical response
# {"couchdb":"Welcome","version":"3.5.2","git_sha":"...",
#  "uuid":"...","features":["access-ready","partitioned","pluggable-storage-engines",
#  "reshard","scheduler","nouveau"],"vendor":{"name":"The Apache Software Foundation"}}
```

The HTTP verbs map directly to CRUD semantics:

| Verb | Meaning |
|---|---|
| `GET` | Retrieve a document, view, or server info |
| `PUT` | Create or update a document/database at a known URL |
| `POST` | Create a document with a server-generated ID; bulk ops |
| `DELETE` | Remove a document or database |
| `COPY` | Duplicate a document (CouchDB-specific verb) |
| `HEAD` | Fetch headers only (e.g. current `_rev` via `ETag`) |

### 1.4 A Document Is Just JSON

```json
{
  "_id": "user:alice",
  "_rev": "1-967a00dff5e02add41819138abb3284d",
  "type": "user",
  "name": "Alice Martin",
  "email": "alice@example.com",
  "roles": ["editor", "reviewer"],
  "created_at": "2026-05-29T10:00:00Z",
  "preferences": { "theme": "dark", "locale": "fr-CA" }
}
```

Two fields are managed by CouchDB:

- **`_id`** — the unique key within a database. You may supply it or let CouchDB assign a UUID. IDs starting with `_` are reserved (e.g. `_design/`, `_local/`).
- **`_rev`** — the **revision token**, formatted `N-hash`. The integer `N` increments on each update; the hash is content-derived. You must send the latest `_rev` to update or delete a document, which is how CouchDB enforces optimistic concurrency.

### 1.5 The CAP Trade-off: AP with Eventual Consistency

CouchDB is an **AP** system in CAP terms: it favors **Availability** and **Partition tolerance**. Within a single cluster it offers tunable **quorum** consistency, but across replicating sites it embraces **eventual consistency**. Two disconnected nodes can both accept writes; when they reconnect, replication brings them into agreement and surfaces any **conflicts** deterministically (covered in file 07).

This is a deliberate trade. If you need strict cross-node serializability for every write, a CP database (e.g. a consensus-based SQL system) may fit better. If you need writes to succeed even when nodes or the network fail, and you can resolve conflicts at the application layer, CouchDB shines.

### 1.6 ACID at the Document Level

Each individual document operation is **ACID**:

- **Atomic** — a document write fully succeeds or fully fails.
- **Consistent** — validation functions can reject invalid writes.
- **Isolated** — readers see a consistent MVCC snapshot.
- **Durable** — committed data is flushed to disk (append-only).

CouchDB does **not** offer multi-document transactions across arbitrary documents (the `_bulk_docs` endpoint is all-or-nothing only when `all_or_nothing` is not used; by default it is per-document). Model your data so that a single document is your transaction boundary.

### 1.7 When to Choose CouchDB

**Great fit:**
- Offline-first mobile/web apps that sync (field service, healthcare, retail POS).
- Multi-datacenter or edge deployments needing master-master replication.
- Content/config stores where schema flexibility matters.
- Append-heavy, audit-friendly workloads.

**Poor fit:**
- Heavy ad-hoc analytical joins across many entities.
- Workloads needing multi-row transactions or strong global consistency.
- Very high-cardinality, low-latency key lookups better served by an in-memory store.

### 1.8 The Ecosystem

- **Fauxton** — the built-in web admin UI at `/_utils`.
- **PouchDB** — a JavaScript database that runs in the browser and syncs with CouchDB.
- **Couchbase Lite / Cloudant Sync** — mobile databases speaking the replication protocol.
- **IBM Cloudant** — a hosted, CouchDB-compatible service.
- **Nouveau** — the modern Lucene-based full-text search engine (since 3.4, Lucene 10 in 3.5.2).

### Key Takeaways

- CouchDB is a **document database with a native HTTP/JSON API**; no special driver is required.
- Documents are JSON identified by **`_id`** and versioned by **`_rev`** for MVCC.
- It is an **AP / eventually consistent** system built around **multi-master replication** and **append-only** storage for reliability.
- Operations are **ACID per document**; there are no general multi-document transactions.
- The current stable line is **3.x (3.5.2, May 2026)**, adding the **Nouveau** full-text engine.
- Choose CouchDB for **offline-first, distributed, schema-flexible** workloads; avoid it for heavy relational/analytical or strongly-consistent transactional needs.
