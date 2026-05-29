# Pinecone
## 9. Querying: Top-K Similarity Search

The **query** operation is the heart of Pinecone: given a query vector, it returns the `top_k` most similar records in a namespace, with similarity scores and optional metadata. This chapter covers query parameters, interpreting results, querying by ID, and tuning `top_k`.

### Basic Query

```python
index = pc.Index("products")

res = index.query(
    namespace="catalog",
    vector=[0.12, 0.04, 0.88, "..."],   # query embedding
    top_k=5,
    include_metadata=True,
    include_values=False,
)

for m in res["matches"]:
    print(m["id"], round(m["score"], 4), m.get("metadata"))
```

### Query Parameters

| Parameter | Purpose |
|-----------|---------|
| `vector` | The dense query embedding (same dimension/model as upserts). |
| `top_k` | Number of nearest neighbors to return. |
| `namespace` | Namespace to search (required in practice). |
| `filter` | Metadata filter to restrict candidates. |
| `include_metadata` | Return each match's metadata. |
| `include_values` | Return each match's vector values (larger payload). |
| `id` | Query by an existing record's vector instead of a raw vector. |
| `sparse_vector` | Sparse component for hybrid search (dotproduct index). |

### Interpreting Results

Each match has an `id`, a `score`, and (optionally) `metadata`/`values`. Score meaning depends on the index metric:

| Metric | Score | Best results |
|--------|-------|--------------|
| cosine | ~ -1 to 1 | Highest |
| dotproduct | unbounded | Highest |
| euclidean | distance >= 0 | Lowest |

Scores are only comparable **within the same index/metric**, not across indexes.

### Query by ID

Find items similar to an existing record without re-embedding:

```python
res = index.query(
    namespace="catalog",
    id="p-1",        # use this record's vector as the query
    top_k=10,
    include_metadata=True,
)
```

Note the query item itself is typically returned among the matches; filter it out client-side if undesired.

### Query with a Metadata Filter

```python
res = index.query(
    namespace="catalog",
    vector=query_vec,
    top_k=10,
    filter={"in_stock": True, "price": {"$lte": 50}},
    include_metadata=True,
)
```

### Node / TypeScript

```javascript
const ns = pc.index('products').namespace('catalog');
const res = await ns.query({
  topK: 5,
  vector: queryVec,
  includeMetadata: true,
  filter: { in_stock: { $eq: true } },
});
```

### REST

```bash
curl -s "$INDEX_HOST/query" \
  -H "Api-Key: $PINECONE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"namespace":"catalog","vector":[0.12,0.04,0.88],"topK":5,"includeMetadata":true}'
```

### Choosing top_k

- **Direct answer / display:** small `top_k` (3–10).
- **Reranking pipeline:** retrieve more (e.g. 50–100) then rerank to a smaller final set.
- **RAG context:** enough chunks to cover the answer without bloating the prompt (often 5–20).

Larger `top_k` costs more **read units** and increases latency. Retrieve broadly only when a reranker or downstream filter will trim results.

### Integrated Search (Text Query)

For indexes created with an integrated model, query with text and let Pinecone embed it:

```python
res = index.search(
    namespace="catalog",
    query={"inputs": {"text": "comfortable office chair"}, "top_k": 5},
)
for hit in res["result"]["hits"]:
    print(hit["_id"], hit["_score"], hit["fields"])
```

### Performance Tips

- Apply **metadata filters** to shrink the search space and reduce read units.
- Set `include_values=False` unless you actually need the raw vectors.
- Keep queries in the same region as your application to minimize latency.
- Reuse the `index` handle; do not recreate the client per request.
- For sustained high QPS, consider **dedicated read nodes**.

### Key Takeaways

- `query` returns the `top_k` most similar records with scores and optional metadata.
- Score semantics depend on the index metric and are not cross-index comparable.
- Query by raw vector, by existing ID, or by text (integrated inference).
- Use filters and modest `top_k` to control latency and read-unit cost.
- Retrieve broadly only when a reranker will refine the final ordering.

### References

- Query data: https://docs.pinecone.io/guides/search/search-overview
- Semantic search: https://docs.pinecone.io/guides/search/semantic-search
