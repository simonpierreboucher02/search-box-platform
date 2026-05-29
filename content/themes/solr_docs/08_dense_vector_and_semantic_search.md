# Apache Solr
## 8. Dense Vector and Semantic Search

Modern relevance increasingly combines traditional lexical (BM25) matching with **semantic** matching based on **dense vector embeddings**. Solr supports dense vector indexing and **k-Nearest-Neighbor (kNN)** retrieval via Lucene's HNSW implementation, and Solr 10 expands this with quantization and GPU acceleration. This chapter covers the field type, indexing vectors, the kNN query parser, hybrid search, and tuning.

### Concept: Embeddings and Vector Similarity

An **embedding model** (e.g. a sentence-transformer or a hosted embedding API) maps text (or images) into a fixed-length vector of floats. Semantically similar items end up close together in vector space. Solr stores these vectors and, at query time, finds the **nearest** vectors to a query embedding using a similarity function—enabling matches on *meaning* rather than exact keywords (a search for "laptop" can retrieve "notebook computer").

### The DenseVectorField Type

Vectors are stored in a `DenseVectorField`. You declare the dimensionality and similarity function; Solr builds an **HNSW** (Hierarchical Navigable Small World) graph at index time for fast approximate kNN.

```xml
<fieldType name="knn_vector" class="solr.DenseVectorField"
           vectorDimension="384"
           similarityFunction="cosine"
           knnAlgorithm="hnsw"
           hnswMaxConnections="16"
           hnswBeamWidth="100"/>

<field name="vector" type="knn_vector" indexed="true" stored="true"/>
```

Key attributes:

| Attribute | Meaning |
|-----------|---------|
| `vectorDimension` | Length of the vector (must match your embedding model, e.g. 384, 768, 1536). |
| `similarityFunction` | `cosine`, `dot_product`, or `euclidean`. |
| `knnAlgorithm` | `hnsw` (approximate, default). |
| `hnswMaxConnections` | Lucene's **M**: neighbors connected per node in the graph (higher = better recall, more memory). |
| `hnswBeamWidth` | Lucene's **efConstruction**: candidate breadth while building the graph (higher = better graph, slower indexing). |

> For `dot_product`, vectors must be normalized to unit length. `cosine` is the most common general-purpose choice.

### Indexing Vectors

Send the embedding as a numeric array alongside other fields:

```bash
curl -X POST 'http://localhost:8983/solr/products/update?commit=true' \
  -H 'Content-Type: application/json' \
  --data-binary '[
    {
      "id": "P001",
      "title": "Wireless Mouse",
      "vector": [0.0123, -0.0456, 0.0789, ... ]   // 384 floats
    }
  ]'
```

You compute embeddings in your ingestion pipeline (or via a Solr text-to-vector update processor / LTR integration) and index the resulting array.

### Querying with the knn Parser

The `{!knn}` query parser retrieves the `topK` nearest documents to a query vector:

```text
q={!knn f=vector topK=10}[0.011, -0.044, 0.080, ... ]
```

- `f` — the dense vector field.
- `topK` — number of nearest neighbors to return.
- The bracketed array is the **query embedding** (same model/dimension as indexed vectors).

You typically generate the query vector by embedding the user's query text with the same model used at index time.

### Filtering kNN

Combine kNN with filter queries. There are two modes—**pre-filtering** (restrict the candidate set before the graph search) and **post-filtering**:

```text
# Pre-filter: only search vectors among in-stock products
q={!knn f=vector topK=10}[...]&fq=in_stock:true

# As a filter clause itself
q=*:*&fq={!knn f=vector topK=50}[...]
```

### Hybrid Search (Lexical + Semantic)

The strongest relevance usually blends BM25 keyword matching with vector similarity. A common pattern unions a lexical query and a kNN query, optionally re-ranking:

```text
# Combine an eDisMax keyword query with a vector query
q=(_query_:"{!edismax qf='title^3 description'}wireless mouse") OR ({!knn f=vector topK=20}[...])
```

Or use the **rerank** query parser to take the top lexical results and re-score them by vector similarity, controlling cost:

```text
q=wireless mouse&defType=edismax&qf=title^3 description
&rq={!rerank reRankQuery=$rqq reRankDocs=100 reRankWeight=2}
&rqq={!knn f=vector topK=100}[...]
```

This keeps recall high (lexical) while letting semantic similarity refine ranking of the top candidates.

### Solr 10 Enhancements

Solr 10 (built on Lucene 10.3) significantly expands vector search:

- **Quantization** — compressed vector representations that keep more of the index in fast memory at the cost of some precision. Scalar quantization maps 32-bit floats down to 8-bit integers per dimension.
- **`BinaryQuantizedDenseVectorField`** — a new field type that quantizes vectors down to a single bit per dimension, dramatically reducing memory for large vector indexes.
- **`efSearch` / `efSearchScaleFactor`** — new kNN parameters to tune the breadth of the HNSW search at query time, trading recall against latency.
- **GPU acceleration** — **cuVS-Lucene** integration enables GPU-accelerated vector operations for very large vector workloads.
- **PatienceKnnVectorQuery** — early termination when the HNSW candidate queue saturates, making approximate kNN faster.

```text
# Tune query-time search breadth (Solr 10)
q={!knn f=vector topK=10 efSearch=200}[...]
```

### Tuning Guidance

| Goal | Lever |
|------|-------|
| Higher recall | Increase `hnswMaxConnections` (M), `hnswBeamWidth` (efConstruction), and query-time `efSearch`/`topK`. |
| Lower memory | Use scalar or **binary quantization**; reduce dimensionality with a smaller embedding model. |
| Lower latency | Lower `efSearch`/`topK`; use quantization; enable GPU (cuVS) for large indexes. |
| Better ranking | Use **hybrid** lexical + vector with `rerank`. |

Practical notes: match the query embedding's **model and dimension** exactly to the indexed vectors; vectors are memory-hungry, so size your heap and OS page cache accordingly; and benchmark recall (against an exact-kNN baseline) when tuning HNSW parameters.

### Key Takeaways

- Use **`DenseVectorField`** with the right `vectorDimension` and `similarityFunction` (usually `cosine`) to store embeddings; Solr builds an **HNSW** graph for approximate kNN.
- Index vectors as float arrays and query with the **`{!knn f=... topK=...}`** parser using a query embedding from the **same model**.
- **Combine kNN with `fq`** filters and prefer **hybrid** lexical + semantic search (often via **rerank**) for the best relevance.
- **Solr 10** adds **scalar and binary quantization**, `efSearch` tuning, **GPU (cuVS)** acceleration, and patience-based early termination.
- Tune HNSW (`M`, `efConstruction`, `efSearch`) to balance **recall, memory, and latency**, and validate against an exact-kNN baseline.
