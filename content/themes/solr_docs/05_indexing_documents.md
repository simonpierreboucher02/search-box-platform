# Apache Solr
## 5. Indexing Documents

Indexing is the process of adding, updating, and deleting documents in Solr so they become searchable. This chapter covers the update request handlers, supported formats, commit semantics (the most misunderstood topic in Solr), atomic and partial updates, optimistic concurrency, and bulk-ingestion strategies.

### The Update Lifecycle

1. A client sends documents to an **update request handler** (typically `/update`).
2. Optional **Update Request Processors (URPs)** transform documents (e.g. field deduplication, language detection, signature/dedupe).
3. Documents are written to the **transaction log (tlog)** for durability.
4. On **commit**, in-memory buffers are flushed into Lucene segments and made visible to new searchers.

### Sending JSON Documents

JSON is the most common ingestion format:

```bash
curl -X POST 'http://localhost:8983/solr/products/update?commit=true' \
  -H 'Content-Type: application/json' \
  --data-binary '[
    { "id": "P001", "title": "Wireless Mouse", "price": 24.99, "category": ["accessories"] },
    { "id": "P002", "title": "Mechanical Keyboard", "price": 89.50, "category": ["accessories","input"] }
  ]'
```

The `commit=true` query param forces an immediate hard commit (fine for examples, **not** for bulk loads—see below).

### Other Formats

```bash
# CSV (first row is the header)
curl 'http://localhost:8983/solr/products/update/csv?commit=true' \
  -H 'Content-Type: application/csv' --data-binary @products.csv

# XML
curl 'http://localhost:8983/solr/products/update?commit=true' \
  -H 'Content-Type: text/xml' --data-binary \
  '<add><doc><field name="id">P003</field><field name="title">USB Hub</field></doc></add>'

# Rich documents (PDF/Office) via Solr Cell / Tika extracting handler
curl 'http://localhost:8983/solr/docs/update/extract?literal.id=doc1&commit=true' \
  -F "myfile=@report.pdf"

# bin/solr post helper
bin/solr post -c products products.json
```

### Commits: Hard vs. Soft

This is the area where most production issues originate.

- **Hard commit** — flushes segments to disk and syncs the transaction log. Durable but expensive (disk I/O, segment creation). Controlled by `<autoCommit>`.
- **Soft commit** — makes recently added documents *visible to search* without fsyncing new segments. Fast; enables **Near-Real-Time (NRT)** search but does not by itself guarantee durability. Controlled by `<autoSoftCommit>`.
- **`openSearcher`** — whether a hard commit opens a new searcher (makes docs visible). Usually set `openSearcher=false` on `autoCommit` and let `autoSoftCommit` handle visibility.

Recommended `solrconfig.xml` policy for most workloads:

```xml
<updateHandler class="solr.DirectUpdateHandler2">

  <!-- Durability: flush to disk periodically, but don't open a searcher -->
  <autoCommit>
    <maxTime>15000</maxTime>      <!-- 15s -->
    <maxDocs>25000</maxDocs>
    <openSearcher>false</openSearcher>
  </autoCommit>

  <!-- Visibility: make docs searchable quickly (NRT) -->
  <autoSoftCommit>
    <maxTime>1000</maxTime>       <!-- 1s -->
  </autoSoftCommit>

  <updateLog>
    <str name="dir">${solr.ulog.dir:}</str>
  </updateLog>
</updateHandler>
```

> **Do not send `commit=true` on every request during bulk loads.** Frequent hard commits hammer CPU and disk. Let `autoCommit`/`autoSoftCommit` manage timing, and issue a single final commit when the batch finishes.

### Atomic (Partial) Updates

Update specific fields without resending the whole document. The field must be **stored** (or have `docValues`) so Solr can reconstruct it.

```bash
curl -X POST 'http://localhost:8983/solr/products/update?commit=true' \
  -H 'Content-Type: application/json' \
  --data-binary '[
    {
      "id": "P001",
      "price": { "set": 19.99 },
      "category": { "add": "clearance" },
      "stock": { "inc": -1 }
    }
  ]'
```

Atomic update modifiers: `set`, `add`, `add-distinct`, `remove`, `removeregex`, `inc`.

### In-Place Updates

A special, faster case of atomic update that rewrites only `docValues` numeric fields **without reindexing the whole document** (no stored-field reconstruction). The field must be non-indexed, non-stored, single-valued, with `docValues=true`—ideal for frequently changing counters like popularity or stock.

### Optimistic Concurrency

Solr's `_version_` field enables compare-and-set semantics to prevent lost updates:

```bash
# Only apply if the document is at this exact version
curl -X POST 'http://localhost:8983/solr/products/update' \
  -H 'Content-Type: application/json' \
  --data-binary '[{ "id": "P001", "_version_": 1690000000000, "price": {"set": 14.99} }]'
# A version mismatch returns HTTP 409 Conflict.
```

Special `_version_` values: `1` = "must not already exist", `< 0` = "must exist".

### Deleting Documents

```bash
# Delete by ID
curl 'http://localhost:8983/solr/products/update?commit=true' \
  -H 'Content-Type: application/json' \
  --data-binary '{ "delete": { "id": "P002" } }'

# Delete by query
curl 'http://localhost:8983/solr/products/update?commit=true' \
  -H 'Content-Type: application/json' \
  --data-binary '{ "delete": { "query": "category:discontinued" } }'

# Delete everything (use with care)
curl 'http://localhost:8983/solr/products/update?commit=true' \
  -H 'Content-Type: application/json' \
  --data-binary '{ "delete": { "query": "*:*" } }'
```

### Indexing with SolrJ (Java)

```java
SolrClient client = new Http2SolrClient.Builder("http://localhost:8983/solr/products").build();

SolrInputDocument doc = new SolrInputDocument();
doc.addField("id", "P010");
doc.addField("title", "Laptop Stand");
doc.addField("price", 39.99);

client.add(doc);
client.commit();   // or rely on autoCommit and skip this
client.close();
```

For SolrCloud, use `CloudHttp2SolrClient` configured with the ZooKeeper hosts so it routes directly to shard leaders.

### Bulk Ingestion Best Practices

- **Batch documents** (e.g. 500–2,000 per request) rather than one at a time.
- **Index in parallel** with multiple client threads; SolrCloud distributes the load across shard leaders.
- **Disable per-request commits**; rely on `autoCommit`/`autoSoftCommit`, then issue one final commit.
- During very large initial loads, you may temporarily widen `autoCommit` intervals and increase the `ramBufferSizeMB` in `solrconfig.xml`.
- Use **TLOG/PULL** replica topologies (Chapter 2) to keep indexing CPU off your query replicas.

### Update Request Processors (URPs)

URP chains run before documents are indexed. Common processors:

- `UUIDUpdateProcessorFactory` — auto-generate IDs.
- `SignatureUpdateProcessorFactory` — deduplicate near-identical docs.
- `LangDetectLanguageIdentifierUpdateProcessorFactory` — detect language and route to a language-specific field.
- `DefaultValueUpdateProcessorFactory` / `TimestampUpdateProcessorFactory` — set defaults like an `indexed_at` timestamp.

### Key Takeaways

- Send documents to `/update`; **JSON** is the most common format, but CSV, XML, and Tika-extracted rich docs are supported.
- Master **commits**: use `autoCommit` (`openSearcher=false`) for durability and `autoSoftCommit` for fast NRT visibility; **avoid per-request `commit=true` in bulk**.
- Use **atomic / in-place updates** to change fields cheaply, and **optimistic concurrency** (`_version_`) to avoid lost updates.
- **Batch and parallelize** bulk loads; let auto-commit manage timing and finish with one commit.
- **Update Request Processors** transform documents (UUIDs, dedupe, language ID) during ingestion.
