# OpenSearch
## 7. Vector, k-NN, and Neural Search

OpenSearch is a full-featured **vector database**. Through the bundled **k-NN**, **ML Commons**, and **Neural Search** plugins, it powers semantic search, recommendations, image similarity, and retrieval-augmented generation (RAG).

### Why Vector Search

Traditional lexical search matches tokens. **Vector (semantic) search** represents text, images, or other data as high-dimensional **embeddings** and finds the **nearest neighbors** by similarity (cosine, dot product, L2). This captures meaning — "automobile" matches "car" even with no shared tokens.

### The knn_vector Field

Vectors are stored in a `knn_vector` field. Enable k-NN on the index and define the dimension and method.

```json
PUT /my-vectors
{
  "settings": { "index.knn": true },
  "mappings": {
    "properties": {
      "embedding": {
        "type": "knn_vector",
        "dimension": 768,
        "space_type": "l2",
        "method": {
          "name": "hnsw",
          "engine": "faiss",
          "parameters": { "ef_construction": 256, "m": 16 }
        }
      },
      "text": { "type": "text" }
    }
  }
}
```

### Engines and Methods

OpenSearch supports two vector engines (as of 3.x; **NMSLIB was deprecated in 2.16 and removed in 3.0**):

| Engine | Algorithms | Notes |
|--------|-----------|-------|
| **Faiss** (default) | HNSW, IVF | Best for large-scale; supports product quantization & filters |
| **Lucene** | HNSW | Native, smallest indexes, excellent latency/recall up to a few million vectors, strong filtering |

**HNSW** (Hierarchical Navigable Small World) is a graph-based approximate-nearest-neighbor algorithm. Key parameters: `m` (graph connectivity), `ef_construction` (build-time quality), `ef_search` (query-time accuracy/latency tradeoff).

**Space types** define the distance metric: `l2` (Euclidean), `cosinesimil` (cosine), `innerproduct` (dot product), `l1`, `linf`, `hamming`.

### Indexing Vectors

```json
POST /my-vectors/_doc
{
  "text": "OpenSearch supports semantic search",
  "embedding": [0.12, -0.04, 0.88, "...768 floats..."]
}
```

### Approximate k-NN Search

The most common, scalable mode uses the `knn` query:

```json
GET /my-vectors/_search
{
  "size": 5,
  "query": {
    "knn": {
      "embedding": {
        "vector": [0.10, -0.02, 0.91, "...768 floats..."],
        "k": 5
      }
    }
  }
}
```

`k` is the number of nearest neighbors to return per shard. Tune recall with `ef_search` at search time.

### Filtered (Efficient) k-NN

Combine vector search with metadata filters. Faiss (HNSW from 2.9, IVF from 2.10) and Lucene support **efficient filtering**, applying the filter during graph traversal rather than pre/post:

```json
GET /my-vectors/_search
{
  "size": 5,
  "query": {
    "knn": {
      "embedding": {
        "vector": [0.10, -0.02, 0.91],
        "k": 5,
        "filter": {
          "bool": {
            "must": [ { "term": { "category": "docs" } },
                      { "range": { "year": { "gte": 2024 } } } ]
          }
        }
      }
    }
  }
}
```

### Exact k-NN (Brute Force) with Script Score

For small datasets or guaranteed exact results, use `script_score` instead of the ANN graph:

```json
GET /my-vectors/_search
{
  "query": {
    "script_score": {
      "query": { "match_all": {} },
      "script": {
        "source": "knn_score",
        "lang": "knn",
        "params": { "field": "embedding", "query_value": [0.1, -0.02, 0.91], "space_type": "cosinesimil" }
      }
    }
  }
}
```

### Neural Search: Automatic Embedding Generation

With the **Neural Search** plugin and **ML Commons**, OpenSearch generates embeddings for you at ingest and query time, so you store and search **raw text** instead of vectors.

1. Register a model (local or a remote connector to e.g. SageMaker, Bedrock, OpenAI, Cohere) and deploy it:

```json
POST /_plugins/_ml/models/_register
{
  "name": "huggingface/sentence-transformers/all-MiniLM-L6-v2",
  "version": "1.0.1",
  "model_format": "TORCH_SCRIPT"
}
```

2. Create an **ingest pipeline** with a `text_embedding` processor:

```json
PUT /_ingest/pipeline/nlp-pipeline
{
  "processors": [
    { "text_embedding": { "model_id": "<model_id>",
                          "field_map": { "text": "embedding" } } }
  ]
}
```

3. Create the index with the pipeline as default, then index plain text:

```json
PUT /neural-index
{
  "settings": { "index.knn": true, "default_pipeline": "nlp-pipeline" },
  "mappings": { "properties": {
    "text":      { "type": "text" },
    "embedding": { "type": "knn_vector", "dimension": 384, "method": { "engine": "lucene", "name": "hnsw" } }
  } }
}
```

4. Query with a `neural` clause — text is embedded automatically:

```json
GET /neural-index/_search
{
  "query": {
    "neural": {
      "embedding": {
        "query_text": "how do I scale a search cluster",
        "model_id": "<model_id>",
        "k": 5
      }
    }
  }
}
```

### Hybrid Search

Combine lexical (BM25) and semantic (vector) relevance using a **search pipeline** with the `normalization-processor` to fuse scores:

```json
PUT /_search/pipeline/hybrid-pipeline
{
  "phase_results_processors": [
    { "normalization-processor": {
        "normalization": { "technique": "min_max" },
        "combination": { "technique": "arithmetic_mean", "parameters": { "weights": [0.3, 0.7] } }
    } }
  ]
}

GET /neural-index/_search?search_pipeline=hybrid-pipeline
{
  "query": {
    "hybrid": {
      "queries": [
        { "match": { "text": "scale search cluster" } },
        { "neural": { "embedding": { "query_text": "scale search cluster", "model_id": "<model_id>", "k": 5 } } }
      ]
    }
  }
}
```

### Memory and Quantization

Vector indexes are memory-hungry. Reduce footprint with **product quantization (PQ)**, **scalar quantization** (`fp16`, `byte`), and **binary quantization**, plus disk-based / memory-optimized vector modes. Estimate Faiss HNSW memory as roughly `1.1 * (4 * dimension + 8 * m) * num_vectors` bytes.

### Key Takeaways

- OpenSearch is a vector database: store embeddings in `knn_vector` fields with `index.knn: true`.
- Engines are **Faiss** (default, large scale) and **Lucene** (compact, great up to a few million vectors); **HNSW** is the core ANN algorithm and NMSLIB is gone in 3.x.
- Use the `knn` query for approximate search (with efficient filtering) and `script_score` for exact brute force.
- **Neural Search + ML Commons** auto-generate embeddings via ingest pipelines so you can index and query plain text.
- **Hybrid search** fuses BM25 and vector scores via a normalization search pipeline; quantization controls memory cost.
