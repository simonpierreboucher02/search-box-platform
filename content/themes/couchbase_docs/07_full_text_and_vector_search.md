# Couchbase
## 7. Full-Text & Vector Search

Couchbase provides both **Full-Text Search (FTS)** for natural-language and lexical queries, and—since Couchbase 8.0—**billion-scale vector search** for AI/semantic retrieval. This chapter covers FTS indexes, vector indexing options, hybrid search, and RAG patterns.

### Full-Text Search (FTS)

The **Search Service** builds an inverted index over document fields, enabling relevance-ranked text queries with analyzers, stemming, fuzziness, and faceting. In version 8.0 you can choose the scoring model—**tf-idf or BM25**—in the index settings.

**Create a search index (JSON definition, applied via REST or UI):**

```json
{
  "name": "hotel_fts",
  "type": "fulltext-index",
  "sourceName": "travel-sample",
  "params": {
    "mapping": {
      "default_analyzer": "standard",
      "types": {
        "inventory.hotel": {
          "properties": {
            "name":        { "fields": [{ "name": "name", "type": "text", "analyzer": "en" }] },
            "description": { "fields": [{ "name": "description", "type": "text" }] }
          }
        }
      }
    },
    "scoring": "bm25"
  }
}
```

**Query FTS from an SDK (Python):**

```python
from couchbase import search

result = cluster.search_query(
    "hotel_fts",
    search.MatchQuery("luxury beach spa"),
    search.SearchOptions(limit=10, fields=["name"])
)
for row in result.rows():
    print(row.id, row.score, row.fields)
```

**Common query types:** `MatchQuery`, `MatchPhraseQuery`, `PrefixQuery`, `WildcardQuery`, `FuzzyQuery`, `BooleanQuery` (must/should/must_not), `NumericRangeQuery`, `GeoDistanceQuery`, and `ConjunctionQuery`/`DisjunctionQuery`.

### Vector Search (Couchbase 8.0)

Couchbase 8.0 introduced a unified data platform for AI with **three distinct vector indexing approaches**, supporting **billion-scale** vector search with millisecond latency.

| Index Type | Engine | Best For |
|------------|--------|----------|
| **Hyperscale Vector Index** | GSI; DiskANN + Vamana graph (IVF + Vamana hybrid) | >1 billion vectors, scale-first |
| **Composite Vector Index** | GSI; IVF, single vector column + scalar keys | Pre-filter scalars, then ANN |
| **Search Vector Index** | Search Service | Hybrid lexical + semantic retrieval |

Supported features across these: **quantization** (PQ and SQ variants), **distance metrics** (Cosine, Dot Product, L2/Euclidean), and **partitioned indexes** for multi-billion scale.

### Composite Vector Index (GSI) — Pre-Filter + ANN

A **Composite Vector Index** is a GSI with a single vector column plus scalar/array keys. The scalar keys **pre-filter** the dataset before the vector similarity search runs—ideal for "find similar items *where* category = X".

```sql
-- Create a composite vector index: scalar pre-filter (category) + vector column
CREATE INDEX idx_prod_vec ON `app_data`.catalog.products(category, embedding VECTOR)
WITH {
  "dimension": 1536,
  "similarity": "cosine",
  "description": "IVF,SQ8"
};
```

**Query with the vector search function in SQL++:**

```sql
SELECT META().id AS id, name,
       APPROX_VECTOR_DISTANCE(embedding, $query_vec) AS dist
FROM `app_data`.catalog.products
WHERE category = "footwear"                      -- scalar pre-filter
ORDER BY APPROX_VECTOR_DISTANCE(embedding, $query_vec)
LIMIT 10;
```

`$query_vec` is the query embedding (an array of floats) passed as a parameter.

### Hyperscale Vector Index — Beyond a Billion Vectors

The **Hyperscale Vector Index** is built on the **DiskANN** nearest-neighbor algorithm using the **Vamana** directed-graph construction, scaling past a billion records without sacrificing latency. It is created similarly via GSI with `WITH` options selecting the hyperscale build, and uses partitioning to spread across index nodes.

### Search Vector Index — Hybrid Lexical + Semantic

The **Search vector index** lives in the Search Service and combines **lexical (keyword)** with **semantic (vector)** retrieval for context-rich results. Define a vector field in the search index mapping:

```json
{
  "name": "products_hybrid",
  "type": "fulltext-index",
  "sourceName": "app_data",
  "params": {
    "mapping": {
      "types": {
        "catalog.products": {
          "properties": {
            "description": { "fields": [{ "name": "description", "type": "text" }] },
            "embedding":   { "fields": [{
              "name": "embedding", "type": "vector",
              "dims": 1536, "similarity": "dot_product" }]
            }
          }
        }
      }
    }
  }
}
```

**Hybrid query (combine text + vector) via SDK:**

```python
from couchbase import search
from couchbase.vector_search import VectorQuery, VectorSearch

req = search.SearchRequest.create(
    search.MatchQuery("waterproof hiking")          # lexical part
).with_vector_search(
    VectorSearch.from_vector_query(
        VectorQuery("embedding", query_embedding, num_candidates=20)
    )
)
result = cluster.search("products_hybrid", req,
                        search.SearchOptions(limit=10))
```

### RAG Pattern with Couchbase

1. **Embed** documents (e.g., with an embedding model) and store vectors alongside the source JSON.
2. **Index** the vector field (Composite/Hyperscale GSI or Search Vector Index).
3. At query time, **embed the user question**, run vector (or hybrid) search to retrieve top-k chunks.
4. **Pass retrieved context** to an LLM to generate a grounded answer.

Because vectors live next to operational data, you can **pre-filter by scalars** (tenant, language, recency) before similarity search—improving relevance and cutting cost.

### Choosing the Right Vector Index

- **Need >1B vectors, scale-first?** → Hyperscale Vector Index.
- **Need scalar pre-filtering + SQL++ integration?** → Composite Vector Index (GSI).
- **Need keyword + semantic hybrid relevance?** → Search Vector Index.

### Key Takeaways

- **FTS** (Search Service) provides inverted-index text search with analyzers, fuzziness, facets, and **BM25 or tf-idf** scoring (selectable in 8.0).
- **Couchbase 8.0** delivers **three vector index types**: **Hyperscale** (DiskANN/Vamana, >1B), **Composite** (GSI with scalar pre-filter), and **Search** (hybrid lexical+semantic).
- Vector indexes support **quantization (PQ/SQ)**, **Cosine/Dot/L2** metrics, and **partitioning** for billion-scale.
- Query vectors in SQL++ with `APPROX_VECTOR_DISTANCE(...)` plus scalar `WHERE` pre-filters, or via the SDK's hybrid `VectorSearch` API.
- Co-locating vectors with operational JSON enables **filtered, low-latency RAG** without a separate vector store.
