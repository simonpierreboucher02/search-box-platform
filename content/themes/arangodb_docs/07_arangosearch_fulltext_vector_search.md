# ArangoDB
## 7. ArangoSearch: Full-Text and Vector Search

**ArangoSearch** is ArangoDB's built-in search and information-retrieval engine. It provides full-text search with relevance ranking, fuzzy matching, phrase and proximity queries, geo search, and — since **3.12** — **vector similarity search** for embeddings. It works across multiple collections and nested fields, and integrates directly into AQL, so you can combine search with traversals and joins (the foundation for **GraphRAG** / hybrid retrieval).

### Two Ways to Search: Views and Inverted Indexes

ArangoSearch exposes two indexing mechanisms:

1. **`arangosearch` Views** — a materialized view linking one or more collections, with per-field **Analyzers**. Best for searching across many collections at once.
2. **Inverted indexes** — an index attached to a single collection. Often simpler and used via the `search-alias` View type or directly with index hints.

Both are queried with the `SEARCH` operation in AQL.

### Analyzers: Transforming Text

An **Analyzer** defines how values are processed before indexing — tokenization, normalization, stemming, n-grams, etc. ArangoDB ships built-ins (`identity`, `text_en`, `text_de`, and more) and lets you create custom ones:

```js
const analyzers = require("@arangodb/analyzers");

analyzers.save("text_en_custom", "text", {
  locale: "en",
  case: "lower",
  stemming: true,
  stopwords: ["the", "a", "an"]
}, ["frequency", "norm", "position"]);
```

Other analyzer types include `ngram`, `delimiter`, `stem`, `norm`, `geojson`, `aql`, `pipeline`, and `nearest_neighbors` / classification analyzers.

### Creating an arangosearch View

```js
db._createView("productsView", "arangosearch", {
  links: {
    products: {
      includeAllFields: false,
      fields: {
        name:        { analyzers: ["text_en_custom"] },
        description: { analyzers: ["text_en_custom"] },
        tags:        { analyzers: ["identity"] }
      },
      storeValues: "id"
    }
  },
  primarySort: [{ field: "name", direction: "asc" }],
  storedValues: [["price"], ["category"]]
});
```

- **`primarySort`** stores documents pre-sorted so `SORT` queries avoid re-sorting.
- **`storedValues`** keeps extra attributes in the index so queries can be **fully covered** without touching the collection.

### Searching with AQL

The `SEARCH` operation filters documents in a View; `ANALYZER()` selects which analyzer to apply:

```aql
FOR doc IN productsView
  SEARCH ANALYZER(doc.description IN TOKENS("wireless headphones", "text_en_custom"), "text_en_custom")
  SORT BM25(doc) DESC
  LIMIT 10
  RETURN { name: doc.name, score: BM25(doc) }
```

- **`TOKENS(text, analyzer)`** splits the query string the same way the index did.
- **`BM25(doc)`** and **`TFIDF(doc)`** are relevance scoring functions; sort by them descending for best matches.

### Phrase, Fuzzy, and Boosting

```aql
FOR doc IN productsView
  SEARCH PHRASE(doc.description, "noise cancelling", "text_en_custom")
  RETURN doc

-- Fuzzy / approximate matching with edit distance
FOR doc IN productsView
  SEARCH ANALYZER(LEVENSHTEIN_MATCH(doc.name, "hedphones", 2), "text_en_custom")
  RETURN doc

-- Boost the importance of a term
FOR doc IN productsView
  SEARCH BOOST(doc.name == TOKENS("pro", "text_en_custom")[0], 3)
      OR doc.description IN TOKENS("audio", "text_en_custom")
  SORT BM25(doc) DESC
  RETURN doc
```

### WAND Optimization (3.12)

Since **3.12.0**, ArangoSearch supports **WAND** optimization: when a query sorts by a scoring function in `DESC` order combined with `LIMIT`, the engine can skip low-scoring candidates and return top results much faster. Enable it on the index/view via the `optimizeTopK` setting.

### Vector Search (3.12.4+)

ArangoDB 3.12 added native **vector search** over embeddings stored as numeric arrays, using a **vector index** with HNSW-style approximate nearest-neighbor search. Supported metrics include **cosine** and **L2 (Euclidean)** distance.

```js
// Create a vector index on an embedding field
db.documents.ensureIndex({
  type: "vector",
  fields: ["embedding"],
  params: {
    metric: "cosine",      // or "l2"
    dimension: 768,
    nLists: 100            // IVF/partitioning parameter
  }
});
```

Query with the `APPROX_NEAR_COSINE` (or `APPROX_NEAR_L2`) AQL function:

```aql
LET q = @queryVector
FOR doc IN documents
  SORT APPROX_NEAR_COSINE(doc.embedding, q) DESC
  LIMIT 5
  RETURN { id: doc._key, score: APPROX_NEAR_COSINE(doc.embedding, q) }
```

You generate `@queryVector` from an embedding model (e.g., a sentence-transformer) in your application and pass it as a bind parameter.

### Hybrid Search and GraphRAG

Because search, vectors, and graph traversals all live in AQL, you can build **hybrid retrieval**: vector similarity to find candidates, full-text `SEARCH` to refine, and graph traversals to expand context. This combination underpins ArangoDB's **GraphRAG** capabilities for LLM applications, where retrieved documents and their graph neighborhood feed a language model.

```aql
LET seeds = (
  FOR d IN documents
    SORT APPROX_NEAR_COSINE(d.embedding, @q) DESC
    LIMIT 5
    RETURN d
)
FOR s IN seeds
  FOR v IN 1..2 OUTBOUND s related
    RETURN DISTINCT { source: s._key, context: v.text }
```

### Performance Tips

- Use **`primarySort`** matching your common `SORT` to avoid runtime sorting.
- Use **`storedValues`** so projections are covered by the index.
- Tune **`consolidationPolicy`** and the commit/cleanup intervals to balance freshness against index fragmentation.
- Remember inverted indexes are **eventually consistent** — recent writes may not appear instantly.

### Key Takeaways

- **ArangoSearch** offers full-text search via **Views** or **inverted indexes**, queried with the `SEARCH` operation.
- **Analyzers** control tokenization/normalization; `TOKENS()` mirrors them at query time.
- Rank with **`BM25`** / **`TFIDF`**; use `PHRASE`, `LEVENSHTEIN_MATCH`, and `BOOST` for richer queries; **WAND** (3.12) speeds top-K.
- **Vector search** (3.12.4+) uses a **vector index** with cosine/L2 metrics and `APPROX_NEAR_COSINE`.
- Combining vectors, full-text, and traversals enables **hybrid search** and **GraphRAG** in a single AQL query.
