# Apache Cassandra
## 8. Indexing & Vector Search (SAI, Cassandra 5.0)

For most of its history Cassandra discouraged secondary indexes — they were slow and scaled poorly. **Cassandra 5.0 changes this** with **Storage-Attached Indexing (SAI)** and native **vector search** (approximate nearest neighbor / ANN), turning Cassandra into a viable backend for AI and retrieval-augmented generation (RAG) workloads. This topic covers SAI, when to use indexes vs. query tables, and how to build a vector store.

### A Brief History of Cassandra Indexes

- **Secondary indexes (2i)** — the original index. Built per-node, they could require scatter-gather across the whole cluster; usable only for low-cardinality, narrow cases. Largely discouraged.
- **SASI** — an experimental indexing engine; never became a production standard.
- **SAI (Storage-Attached Index)** — introduced experimentally in 4.x and **production-ready in 5.0** (CEP-7). It is the recommended indexing mechanism today and is the foundation for vector search.

### What Makes SAI Different

**SAI** is a highly scalable, globally distributed secondary index that attaches directly to the storage engine (SSTables). Its advantages over legacy 2i:

- **Lower disk usage** — indexes share common data and are far more compact.
- **Multiple indexes per table** share underlying structures, reducing write-time and storage overhead.
- **Excellent numeric range performance** even at scale.
- Supports **almost any CQL column type**, including `text` (with analyzers), numerics, collections, and **`vector<float, N>`**.
- Enables **vector / ANN search** (via SAI + Lucene-based HNSW), the headline 5.0 feature.

SAI is not a magic "query anything" button — it is best for selective filters and well-modeled access patterns, complementing (not replacing) the query-table approach.

### Creating and Using SAI Indexes

```sql
CREATE TABLE shop.products (
    id        uuid PRIMARY KEY,
    name      text,
    category  text,
    price     decimal
);

-- SAI index on a non-key column
CREATE INDEX IF NOT EXISTS products_category_idx
  ON shop.products (category) USING 'sai';

-- SAI index on a numeric column for range queries
CREATE INDEX products_price_idx
  ON shop.products (price) USING 'sai';
```

Now you can query without `ALLOW FILTERING`:

```sql
SELECT * FROM shop.products WHERE category = 'books';
SELECT * FROM shop.products WHERE price >= 10 AND price <= 50;
SELECT * FROM shop.products
  WHERE category = 'books' AND price < 30;   -- multiple SAI columns
```

#### Text Search with Analyzers

SAI supports case-insensitive and tokenized text matching via analyzers and the `:` operator:

```sql
CREATE INDEX products_name_idx ON shop.products (name) USING 'sai'
  WITH OPTIONS = {
    'index_analyzer': '{"tokenizer":{"name":"standard"},
                        "filters":[{"name":"lowercase"}]}'
  };

SELECT * FROM shop.products WHERE name : 'guide';   -- token match
```

### Vector Search: Storing Embeddings

Cassandra 5.0 adds a native **`vector<float, N>`** type to store fixed-dimension embeddings (e.g., from an LLM/embedding model), plus **ANN** search over a SAI index.

```sql
CREATE TABLE knowledge.chunks (
    id        uuid PRIMARY KEY,
    document  text,
    content   text,
    embedding vector<float, 1536>          -- e.g., OpenAI embedding size
);

-- Build an ANN index on the vector column
CREATE INDEX chunks_ann_idx
  ON knowledge.chunks (embedding) USING 'sai'
  WITH OPTIONS = { 'similarity_function': 'cosine' };
```

Supported similarity functions: **`cosine`** (default, good for normalized text embeddings), **`dot_product`**, and **`euclidean`**.

### Querying Vectors: ANN OF

Vector similarity search uses the special **`ORDER BY ... ANN OF ... LIMIT n`** clause — **not** a `WHERE` filter. It returns the `n` approximate nearest neighbors.

```sql
-- Insert an embedding
INSERT INTO knowledge.chunks (id, document, content, embedding)
VALUES (uuid(), 'manual.pdf', 'How to reset the device...',
        [0.12, -0.04, 0.88, /* ... 1536 floats ... */]);

-- Find the 5 nearest chunks to a query embedding
SELECT id, content
FROM knowledge.chunks
ORDER BY embedding ANN OF [0.10, -0.02, 0.91, /* ...1536 floats... */]
LIMIT 5;
```

#### Combining Filters with ANN (Hybrid Search)

You can pre-filter with SAI-indexed columns and then run ANN — powerful for scoped RAG:

```sql
CREATE INDEX chunks_doc_idx ON knowledge.chunks (document) USING 'sai';

SELECT id, content
FROM knowledge.chunks
WHERE document = 'manual.pdf'
ORDER BY embedding ANN OF [ /* query vector */ ]
LIMIT 5;
```

This finds the nearest neighbors **within** the rows matching `document = 'manual.pdf'`.

### How ANN Works Under the Hood

ANN search is implemented on top of SAI using a **Lucene-based HNSW (Hierarchical Navigable Small World)** graph index per SSTable. Searches traverse the graph for approximate nearest neighbors, integrated with Cassandra's normal write/read/compaction flow so vectors are inserted, updated, and deleted like any other column. "Approximate" means it trades a small amount of recall for large speed gains versus brute-force exact search.

### A Practical RAG Pipeline Shape

1. Chunk documents; generate embeddings with your model.
2. `INSERT` each chunk with its `vector<float, N>` into Cassandra.
3. At query time, embed the user question.
4. Run `ORDER BY embedding ANN OF [...] LIMIT k`, optionally with `WHERE` filters.
5. Feed retrieved `content` to the LLM as context.

### Index Maintenance and Caveats

```bash
nodetool rebuild_index keyspace table index_name   # rebuild an SAI index
```

Guidance:

- Choose the **right dimension** at table creation — it is fixed by the type and cannot be altered later.
- ANN `LIMIT` should be modest; very large limits are expensive.
- SAI indexes add write and storage cost — index only columns you actually query.
- For high-cardinality equality lookups that drive most traffic, a **dedicated query table** can still outperform an index; use SAI for secondary/selective filters and for vectors.
- Indexes do not change the partitioning model — extremely large scans across the whole cluster remain costly.

### When to Use What

| Need | Use |
|------|-----|
| Primary, high-traffic lookup | Query table (partition key) |
| Selective filter on a secondary column | **SAI index** |
| Numeric range filter | **SAI index** |
| Tokenized / case-insensitive text match | **SAI index + analyzer** |
| Similarity / semantic search | **`vector<float,N>` + SAI ANN** |
| Filtered semantic search (RAG) | **SAI filter `WHERE` + `ANN OF`** |

### Key Takeaways

- **SAI** is Cassandra 5.0's production indexing engine — compact, scalable, multi-column, and the base for vector search; it removes most needs for `ALLOW FILTERING`.
- Create indexes with **`CREATE INDEX ... USING 'sai'`**; SAI supports equality, numeric ranges, and analyzed text.
- **Vector search** uses the **`vector<float, N>`** type with a SAI ANN index and **`cosine`/`dot_product`/`euclidean`** similarity.
- Query vectors with **`ORDER BY <col> ANN OF [...] LIMIT n`**, optionally combined with SAI `WHERE` filters for **hybrid/RAG** search.
- ANN uses a **Lucene HNSW** graph and trades a little recall for big speedups.
- Index only what you query; for top-traffic lookups, **query tables still win** — use SAI for selective filters and vectors.
