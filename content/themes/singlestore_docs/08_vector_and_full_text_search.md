# SingleStore
## 8. Vector and Full-Text Search

SingleStore is increasingly used as a database for **AI applications** because it combines structured SQL filtering, **full-text search**, and **vector similarity search** in one engine — no separate vector database required. This chapter covers both search modalities and how to fuse them.

### The VECTOR Data Type

SingleStore has a native **`VECTOR`** type. The default element type is 32-bit float (**F32**); supported element types are `I8, I16, I32, I64, F32, F64`.

```sql
CREATE TABLE documents (
    id        BIGINT,
    title     TEXT,
    body      TEXT,
    category  VARCHAR(40),
    embedding VECTOR(1536, F32) NOT NULL,   -- e.g., OpenAI text-embedding dim
    SHARD KEY (id),
    SORT KEY (id)
);

-- Insert a vector as a JSON array string
INSERT INTO documents (id, title, body, category, embedding)
VALUES (1, 'Intro', '...', 'guide', '[0.012, -0.044, 0.91, ...]');
```

### Distance Functions

SingleStore provides built-in vector distance/similarity functions:

```sql
-- Dot product (higher = more similar for normalized vectors)
SELECT id, title, embedding <*> :qvec AS score   -- <*> = DOT_PRODUCT
FROM documents
ORDER BY score DESC
LIMIT 10;

-- Euclidean distance (lower = more similar)
SELECT id, embedding <-> :qvec AS dist           -- <-> = EUCLIDEAN_DISTANCE
FROM documents
ORDER BY dist ASC
LIMIT 10;
```

`DOT_PRODUCT()` and `EUCLIDEAN_DISTANCE()` (with the `<*>` and `<->` infix operators) are the primary similarity measures. Without an index, these run **exact kNN** — a full scan computing distance to every row.

### Indexed ANN Search

For large collections, build a **vector index** for **Approximate Nearest Neighbor (ANN)** search, which can be orders of magnitude faster than exact kNN. Constraints:

- Vector indexes can only be built on **columnstore** tables.
- The index is on a **single** `VECTOR(<N>, F32)` column.
- Supported index types: **FLAT, IVF_FLAT, IVF_PQ, HNSW_FLAT, HNSW_PQ**.

```sql
ALTER TABLE documents ADD VECTOR INDEX ivf_idx (embedding)
INDEX_OPTIONS '{
    "index_type": "IVF_PQFS",
    "nlist": 4096,
    "metric_type": "DOT_PRODUCT"
}';

-- HNSW alternative
ALTER TABLE documents ADD VECTOR INDEX hnsw_idx (embedding)
INDEX_OPTIONS '{
    "index_type": "HNSW_FLAT",
    "M": 16,
    "efConstruction": 200,
    "metric_type": "DOT_PRODUCT"
}';
```

Querying with an index uses the same operators; the optimizer applies the ANN index when an `ORDER BY <distance> LIMIT k` pattern matches:

```sql
SET @qvec = '[0.01, -0.02, ...]' :> VECTOR(1536, F32);

SELECT id, title, embedding <*> @qvec AS score
FROM documents
ORDER BY score DESC
LIMIT 10;
```

You can tune recall vs latency per query (e.g., `nprobe` for IVF, `ef`/`efSearch` for HNSW) via `SET` session variables or query options. 9.x adds a **vector index cache** to bound the memory used by indexes, and a **fallback to full scan** when an indexed search plus filters returns fewer than `LIMIT` rows — preserving correctness.

### Hybrid Search: Vectors + SQL Filters

The big advantage over a standalone vector DB is **filtering with full SQL**:

```sql
SELECT id, title, embedding <*> @qvec AS score
FROM documents
WHERE category = 'guide'             -- structured prefilter
  AND created_at >= '2026-01-01'
ORDER BY score DESC
LIMIT 10;
```

### Full-Text Search (FTS v2)

SingleStore has a built-in, Lucene-based **full-text search** (**version 2** is the current, richer engine) on columnstore tables:

```sql
ALTER TABLE documents ADD FULLTEXT USING VERSION 2 ft_body (title, body);

-- BM25-style relevance with MATCH ... AGAINST
SELECT id, title,
       MATCH (TABLE documents) AGAINST ('vector search tutorial') AS relevance
FROM documents
WHERE MATCH (TABLE documents) AGAINST ('vector search tutorial')
ORDER BY relevance DESC
LIMIT 10;
```

FTS v2 supports phrase queries, boolean operators, wildcards, fuzzy matching, and field boosting via the underlying Lucene query syntax.

### Hybrid Semantic + Keyword (RAG Pattern)

A common Retrieval-Augmented Generation pattern fuses keyword relevance and vector similarity, often with a weighted score:

```sql
SET @qvec = '[...]' :> VECTOR(1536, F32);

WITH scored AS (
    SELECT id, title,
           MATCH (TABLE documents) AGAINST ('singlestore vector') AS kw,
           embedding <*> @qvec AS sem
    FROM documents
    WHERE category = 'guide'
)
SELECT id, title, (0.4 * kw + 0.6 * sem) AS hybrid
FROM scored
ORDER BY hybrid DESC
LIMIT 10;
```

This single-engine hybrid search — structured filter + keyword relevance + semantic similarity — is SingleStore's signature AI capability.

### Operational Notes

- Build vector indexes **after** bulk loading for faster construction.
- Normalize embeddings if using dot product as cosine similarity.
- Monitor memory: HNSW indexes are memory-resident; use the vector index cache to cap usage.
- Choose IVF (`IVF_PQ`/`IVF_PQFS`) for very large, memory-constrained sets; HNSW for highest recall at moderate scale.

### Key Takeaways

- SingleStore has a **native `VECTOR` type** (default F32) with `DOT_PRODUCT` (`<*>`) and `EUCLIDEAN_DISTANCE` (`<->`).
- **Indexed ANN** (FLAT, IVF_FLAT, IVF_PQ, HNSW_FLAT, HNSW_PQ) on **columnstore** gives order-of-magnitude faster similarity search than exact kNN.
- The killer feature is **hybrid search**: combine vector similarity, **FTS v2** keyword relevance, and ordinary **SQL filters** in one query.
- 9.x adds a **vector index cache** and a **full-scan fallback** so filtered ANN still returns enough rows.
- You can run full RAG retrieval — prefilter, keyword, semantic, fused scoring — without a separate vector database.
