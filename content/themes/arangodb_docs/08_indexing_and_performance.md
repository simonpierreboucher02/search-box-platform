# ArangoDB
## 8. Indexing and Performance

Good indexing is the single biggest lever for ArangoDB performance. This chapter covers the index types, how to choose them, query profiling, and tuning strategies for both single-server and cluster deployments.

### Index Types

| Type | Purpose | Notes |
|------|---------|-------|
| **Primary** | Lookup by `_key` / `_id` | Always present, automatic |
| **Edge** | Lookup by `_from` / `_to` | Automatic on edge collections |
| **Persistent** | Equality + range on fields; sorting | The general-purpose disk index (RocksDB) |
| **TTL** | Auto-expire documents | Indexes a timestamp field |
| **Geo** | Geospatial proximity / containment | GeoJSON and coordinate pairs |
| **Inverted** | Full-text, multi-field filtering | Eventually consistent; needs index hints |
| **Vector** | Approximate nearest neighbor | Embeddings; cosine / L2 (3.12.4+) |
| **MDI / MDI-prefixed** | Multi-dimensional range queries | Numeric ranges across several fields |

There is no separate "hash" or "skiplist" index anymore — the **persistent** index (backed by RocksDB) serves equality, range, and sorting needs.

### Creating Indexes

```js
// Persistent index for equality + range + sort
db.products.ensureIndex({
  type: "persistent",
  fields: ["category", "price"],
  name: "idx_cat_price"
});

// Unique persistent index
db.users.ensureIndex({ type: "persistent", fields: ["email"], unique: true });

// Sparse: index only documents that have the field (skips nulls)
db.users.ensureIndex({ type: "persistent", fields: ["phone"], sparse: true });

// TTL: remove documents 3600s after their createdAt timestamp
db.sessions.ensureIndex({ type: "ttl", fields: ["createdAt"], expireAfter: 3600 });

// Geo index on a [lat, lng] field or GeoJSON
db.places.ensureIndex({ type: "geo", fields: ["location"], geoJson: true });
```

### Choosing the Right Index

Design indexes around your **query patterns**, not around which fields exist:

- **Equality + range / sort** → persistent index. Order fields so equality predicates come first, then the range/sort field (prefix rule).
- **Frequent expiry of old data** → TTL index.
- **Geospatial proximity** → geo index with `GEO_DISTANCE` / `WITHIN`.
- **Full-text or many optional filters** → inverted index or ArangoSearch View.
- **Vector similarity** → vector index.

A **composite** index `["a", "b", "c"]` can serve queries filtering on `a`, on `a, b`, or `a, b, c` (a left prefix), and can also satisfy a `SORT` on those fields in order.

### Index Selectivity and Covering

- **Selectivity** measures how well an index narrows results; high-cardinality fields (like `email`) make excellent indexes. Low-cardinality fields (like a boolean flag) often do not.
- A **covering index** answers a query entirely from the index without reading documents. With persistent indexes, projecting only indexed fields can be covered; with inverted indexes, use `storedValues`.

### Profiling Queries

Always verify your query uses the index you expect.

```js
// Show the plan: look for IndexNode (good) vs EnumerateCollectionNode (full scan)
db._explain(`FOR p IN products FILTER p.category=="books" AND p.price>10 RETURN p`);

// Run with real timings per execution node
db._profileQuery(`FOR p IN products FILTER p.category=="books" RETURN p`, {});
```

In AQL you can also wrap a query:

```aql
PROFILE
FOR p IN products
  FILTER p.category == "books"
  SORT p.price
  LIMIT 20
  RETURN p
```

Red flags in a plan:
- `EnumerateCollectionNode` where you expected an index → **missing index**.
- A `SortNode` that could be eliminated by an index that already orders the data.
- High `filtered` counts → the index is not selective enough.

### Index Hints

The optimizer picks indexes automatically for most types, but **inverted indexes are not used automatically** — you must hint them:

```aql
FOR doc IN reviews
  OPTIONS { indexHint: "inv_review", forceIndexHint: true }
  FILTER doc.text IN TOKENS("great product", "text_en")
  RETURN doc
```

### Memory and Caching

RocksDB tuning matters as much as indexes:

- **`--rocksdb.block-cache-size`** — the read cache; size it to hold your hot working set (often the largest single memory consumer).
- **`--cache.size`** — the in-memory edge/document hash cache; speeds repeated lookups and edge index reads.
- For ArangoSearch, enable **primary key column caching** and **norm caching** to accelerate document retrieval and scoring.

### Write Performance

- **Batch** inserts with `arangoimport` or multi-document AQL/array operations rather than one document per request.
- Each extra index slows writes — **avoid over-indexing**. Add indexes only for real query patterns.
- For bulk loads, consider creating indexes **after** loading data.
- Tune `--rocksdb.total-write-buffer-size` for write-heavy ingest.

### Cluster Performance

- Pick a **shard key** so that queries hit a single shard, avoiding scatter-gather across DB-Servers.
- Use **`OneShard`** databases when all data fits one DB-Server, restoring single-server query speed and full ACID.
- Use **SatelliteCollections** for small, frequently-joined lookup tables so joins run locally.
- Enable **traversal parallelism** (`OPTIONS { parallelism: N }`) on single server / OneShard for nested traversals.

### Monitoring Index Usage

```js
db.products.indexes();              // list indexes on a collection
db.products.figures();             // storage and document statistics
db._query("RETURN COLLECTION_COUNT('products')");
```

The Web UI's query view and the `_admin/metrics` endpoint expose slow-query logs and index-cache hit rates.

### Key Takeaways

- The **persistent** index (RocksDB) is the general-purpose index for equality, range, and sorting; primary and edge indexes are automatic.
- Build indexes around **query patterns**; honor the **left-prefix rule** for composite indexes and use **sparse/unique** where appropriate.
- **Profile** with `EXPLAIN` / `PROFILE` and eliminate full collection scans and avoidable sorts.
- **Inverted and vector indexes require index hints** and are eventually consistent.
- Avoid **over-indexing** (it slows writes), tune **RocksDB block cache**, and keep cluster queries **local** with good shard keys, OneShard, and SatelliteCollections.
