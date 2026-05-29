# Chroma
## 12. Querying Query And Get

Chroma offers two retrieval methods: **`query`** for **semantic similarity search** and **`get`** for **direct lookup by id or filter**. Understanding when to use each — and how to shape their results — is central to building retrieval applications.

### query vs get at a Glance

| Method | Purpose | Driven by | Returns distances? |
|--------|---------|-----------|--------------------|
| `query` | Find nearest neighbors | Vector similarity | Yes |
| `get` | Fetch specific records | IDs and/or filters | No |

### Semantic Search With query

```python
results = collection.query(
    query_texts=["How do I reset my password?"],
    n_results=3,
)
```

When the collection has an embedding function, `query_texts` are embedded automatically. The result contains the closest records ranked by distance.

#### Querying With Your Own Vector

```python
results = collection.query(
    query_embeddings=[[0.12, -0.04, 0.88, ...]],
    n_results=5,
)
```

Use `query_embeddings` for bring-your-own-embeddings collections or when you already have the query vector.

#### Multiple Queries at Once

```python
results = collection.query(
    query_texts=["billing question", "technical support"],
    n_results=2,
)
# results["ids"] is a list of lists, one inner list per query
```

Batching queries is more efficient than calling `query` repeatedly.

### The Shape of query Results

`query` returns a dictionary of parallel lists, one outer entry per query:

```python
{
  "ids":        [["doc7", "doc2", "doc9"]],
  "documents":  [["...", "...", "..."]],
  "metadatas":  [[{...}, {...}, {...}]],
  "distances":  [[0.12, 0.20, 0.31]],
  "embeddings": None,   # not returned unless requested
}
```

Lower **distance** means more similar (for `l2` and `cosine` distance). Access the top match for the first query as `results["documents"][0][0]`.

### Controlling Returned Fields With include

By default Chroma returns documents, metadatas, and distances but **not** embeddings (which are large). Use `include` to control this:

```python
results = collection.query(
    query_texts=["a query"],
    n_results=3,
    include=["documents", "metadatas", "distances", "embeddings"],
)
```

Valid values: `"documents"`, `"metadatas"`, `"distances"`, `"embeddings"`. Note: `ids` are always returned. Omitting fields you do not need reduces payload size and latency.

### Direct Lookup With get

```python
# By specific IDs
records = collection.get(ids=["doc1", "doc2"])

# By metadata filter
records = collection.get(where={"topic": "biology"})

# By document content filter
records = collection.get(where_document={"$contains": "Paris"})

# Combined, with pagination
records = collection.get(
    where={"year": {"$gte": 2025}},
    limit=100,
    offset=0,
    include=["documents", "metadatas"],
)
```

`get` does **not** rank by similarity and returns no distances; it is exact retrieval by key/filter.

### get Result Shape

`get` returns flat lists (not nested per query):

```python
{
  "ids":       ["doc1", "doc2"],
  "documents": ["...", "..."],
  "metadatas": [{...}, {...}],
}
```

### Filtering During query

`query` also accepts `where` and `where_document` to combine similarity with filtering:

```python
results = collection.query(
    query_texts=["financial outlook"],
    n_results=5,
    where={"public": True, "year": {"$gte": 2025}},
    where_document={"$contains": "revenue"},
)
```

This first restricts the candidate set, then ranks by similarity. Filters are covered in depth in topics 22-24.

### Pagination With get

For exporting or scanning large collections, paginate with `limit` and `offset`:

```python
offset = 0
batch = 1000
while True:
    page = collection.get(limit=batch, offset=offset, include=["documents"])
    if not page["ids"]:
        break
    process(page)
    offset += batch
```

### Practical Tips

- Use `query` for "find similar"; use `get` for "fetch these / fetch matching".
- Always set `n_results` deliberately — too large hurts latency, too small may miss context.
- Trim `include` to only what you use.
- Remember `query` results are **nested per query**; `get` results are **flat**.

### Key Takeaways

- **`query`** performs vector similarity search and returns ranked results with **distances**.
- **`get`** performs exact lookup by `ids` and/or filters with no ranking.
- Use `include` to select which fields are returned; embeddings are excluded by default.
- Both methods accept `where` and `where_document` filters; `get` supports `limit`/`offset` pagination.
