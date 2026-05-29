# Apache Solr
## 1. Introduction and Fundamentals

Apache Solr is an open-source enterprise search platform written in Java and built on top of the **Apache Lucene** search library. It powers full-text search, faceted navigation, hit highlighting, geospatial search, and—since recent versions—**dense vector / semantic search**. Solr is distributed under the Apache License 2.0 and is maintained by the Apache Software Foundation.

This first chapter establishes the vocabulary and mental model you will use throughout the rest of the learning path.

### What Solr Is (and Is Not)

Solr is a **search engine server**, not a primary datastore. You feed it documents (typically derived from a relational database, a CRM, a file store, or a message queue), it builds an **inverted index**, and it serves fast queries against that index over HTTP.

- **It is**: a read-optimized, near-real-time search and analytics engine with rich text analysis, faceting, and ranking.
- **It is not**: an ACID transactional database, a system of record, or a replacement for your operational store. Treat your index as rebuildable from a source of truth.

### Lucene: The Engine Underneath

Lucene provides the core data structures and algorithms:

- **Inverted index** — maps each term to the list of documents (a *postings list*) that contain it, enabling sub-millisecond term lookups.
- **Scoring** — modern Lucene defaults to the **BM25** similarity model (a probabilistic ranking function) rather than the older TF-IDF vector space model.
- **Segments** — the index is stored as immutable *segments*; new documents create new segments that are periodically merged.

Solr wraps Lucene with a server, a schema system, a configuration framework, distributed coordination (SolrCloud), and HTTP/JSON APIs.

### Core Concepts and Terminology

| Term | Meaning |
|------|---------|
| **Document** | The unit of indexing and search; a set of fields. Roughly analogous to a row in a table. |
| **Field** | A named, typed piece of a document (e.g. `title`, `price`, `published_date`). |
| **Field type** | Defines how a field's value is analyzed, stored, and queried (`text_general`, `string`, `pint`, etc.). |
| **Schema** | The collection of field and field-type definitions (`managed-schema.xml`). |
| **Core** | A single physical Lucene index plus its configuration (standalone mode). |
| **Collection** | A logical index distributed across one or more shards/replicas (SolrCloud mode). |
| **Shard** | A horizontal slice of a collection's documents. |
| **Replica** | A physical copy of a shard for availability and throughput. |
| **Analyzer** | The text-processing pipeline (tokenizer + filters) applied to a field. |
| **Inverted index** | The term-to-document mapping that makes full-text search fast. |

### The Inverted Index by Example

Suppose three documents are indexed:

```
doc1: "the quick brown fox"
doc2: "the lazy brown dog"
doc3: "quick foxes jump"
```

After tokenization, lowercasing, and (optionally) stemming, Lucene builds an inverted index roughly like:

```
brown -> [doc1, doc2]
dog   -> [doc2]
fox   -> [doc1, doc3]   (with stemming, "foxes" -> "fox")
jump  -> [doc3]
lazy  -> [doc2]
quick -> [doc1, doc3]
```

A query for `quick brown` consults the postings lists for `quick` and `brown`, intersects/unions them per the query operator, and scores the matches with BM25.

### How a Search Request Flows

1. A client sends an HTTP request, e.g. `GET /solr/books/select?q=lucene`.
2. A **request handler** (usually `/select`) receives it.
3. A **query parser** (standard, DisMax, eDisMax) turns the query string into a Lucene `Query` object.
4. Lucene executes the query against the inverted index and **scores** matches.
5. **Search components** (faceting, highlighting, spellcheck) enrich the response.
6. A **response writer** serializes results — JSON by default.

### A First Query

Every Solr query is just an HTTP call. Using the bundled `films` example collection:

```bash
# Free-text search
curl 'http://localhost:8983/solr/films/select?q=name:batman'

# Match all documents, return 5 rows
curl 'http://localhost:8983/solr/films/select?q=*:*&rows=5'

# Filter + sort + field selection
curl 'http://localhost:8983/solr/films/select?q=*:*&fq=genre:Comedy&sort=name+asc&fl=name,genre'
```

A trimmed JSON response:

```json
{
  "responseHeader": { "status": 0, "QTime": 7 },
  "response": {
    "numFound": 1,
    "start": 0,
    "docs": [
      { "id": "/en/batman_1989", "name": "Batman", "genre": ["Action", "Crime"] }
    ]
  }
}
```

### Common Query Parameters

| Parameter | Purpose |
|-----------|---------|
| `q` | The main query. |
| `fq` | Filter query — narrows results without affecting scores; **cached** independently. |
| `fl` | Field list to return. |
| `rows` / `start` | Pagination (page size and offset). |
| `sort` | Sort spec, e.g. `price desc, name asc`. |
| `defType` | Which query parser to use (`lucene`, `dismax`, `edismax`). |
| `wt` | Response writer/format (`json`, `xml`, `csv`). |
| `debugQuery=true` | Returns parsed query and per-document scoring explanation. |

### Standalone vs. SolrCloud

Solr runs in two modes:

- **Standalone (single-node / user-managed)** — you manage one or more **cores** directly; configuration lives on the local filesystem. Good for development and small single-server deployments.
- **SolrCloud** — a distributed cluster coordinated by **Apache ZooKeeper**, organizing **collections** into **shards** and **replicas** with automatic leader election and failover. This is the standard for production scale and high availability. (Covered in Chapter 2.)

### Where Solr Fits

Typical use cases include e-commerce product search and navigation, site/document search, log and event analytics, geospatial lookups, recommendation/related-content retrieval, and—increasingly—**hybrid lexical + semantic search** combining BM25 with vector similarity (Chapter 8).

### Versions and Requirements

Solr follows Lucene's release cadence. **Solr 10.0** (released March 2026) is built on **Lucene 10.3** and requires **Java 21** to run the server (Java 17 is sufficient for the SolrJ client library). Solr 9.x remains widely deployed and requires Java 11+. Always check the Reference Guide for the version you run, as defaults and module packaging change between majors.

### Key Takeaways

- Solr is a Lucene-based, read-optimized **search server**, not a system of record.
- The **inverted index** plus **BM25** scoring is what makes full-text search fast and relevant.
- Learn the core vocabulary: **document, field, field type, schema, core, collection, shard, replica, analyzer**.
- Every query is an **HTTP request**; master `q`, `fq`, `fl`, `sort`, `rows`, and `defType` early.
- Solr runs **standalone** or as **SolrCloud**; production almost always means SolrCloud with ZooKeeper.
- Solr 10 (2026) runs on **Java 21** and **Lucene 10.3**, with expanded vector-search capabilities.
