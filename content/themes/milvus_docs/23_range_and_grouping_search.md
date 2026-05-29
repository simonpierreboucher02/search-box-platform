# Milvus
## 23. Range Search and Grouping Search

Beyond plain top-k ANN, Milvus offers **range search** (return everything within a distance band) and **grouping search** (return diverse results grouped by a field). Both refine *what* and *how many* results you get.

### Range Search

Range search returns all vectors whose distance to the query falls within a **`radius`** (and optional inner bound `range_filter`), rather than a fixed top-k. Useful when "similar enough" matters more than "exactly k."

```python
results = client.search(
    collection_name="articles",
    data=[[...]],
    limit=100,                       # upper cap on returned hits
    search_params={
        "metric_type": "COSINE",
        "params": {
            "radius": 0.5,           # outer boundary of the distance band
            "range_filter": 0.8,     # inner boundary (more similar)
            "ef": 64,
        },
    },
    output_fields=["title"],
)
```

### Interpreting radius and range_filter

The meaning of the bounds depends on whether the metric is a **distance** (smaller = closer) or a **similarity** (larger = closer):

| Metric kind | Rule | Returned region |
|-------------|------|-----------------|
| L2 (distance) | `range_filter <= dist < radius` | distance below `radius`, above `range_filter` |
| IP / COSINE (similarity) | `radius < score <= range_filter` | score above `radius`, up to `range_filter` |

In short: `range_filter` is the **closer** bound, `radius` the **farther** bound. Tune them so the band captures "good enough" matches while excluding noise.

### Grouping Search

Grouping search returns results **grouped by a scalar field**, returning the best hit(s) per group. This prevents one document (with many chunked vectors) from dominating results — essential for RAG over chunked documents.

```python
results = client.search(
    collection_name="doc_chunks",
    data=[[...]],
    limit=10,                        # 10 groups
    group_by_field="doc_id",         # one representative per document
    output_fields=["doc_id", "chunk_text"],
)
```

Each returned hit represents the **most similar chunk** within a distinct `doc_id`, giving you 10 different documents rather than 10 chunks that might all come from one document.

### Multiple Hits Per Group

You can return several top hits per group with `group_size`:

```python
results = client.search(
    collection_name="doc_chunks",
    data=[[...]],
    limit=5,                # 5 groups
    group_by_field="doc_id",
    group_size=3,           # up to 3 chunks per document
    strict_group_size=True, # enforce exactly group_size where available
    output_fields=["doc_id", "chunk_text"],
)
```

### Use Cases

| Feature | Use case |
|---------|----------|
| Range search | "Find all near-duplicates within similarity X"; deduplication; threshold-based recall |
| Grouping search | RAG over chunked docs (diverse sources); per-user/product best match; diversity |

### Combining With Filters

Both range and grouping search work alongside scalar filters:

```python
client.search(
    collection_name="doc_chunks",
    data=[[...]],
    limit=10,
    group_by_field="doc_id",
    filter='lang == "en" and published == true',
    search_params={"params": {"radius": 0.6}},
)
```

### Performance Notes

- **Range search** can return variable result counts; the `limit` still caps output and protects latency.
- **Grouping search** does extra work to deduplicate by group; the `group_by_field` should ideally be indexed.
- For RAG, grouping by document avoids redundant context and improves answer quality.

### Key Takeaways

- Range search returns hits within a distance band defined by `radius` (far bound) and `range_filter` (near bound).
- The bound semantics flip between distance metrics (L2) and similarity metrics (IP/COSINE).
- Grouping search returns the best hit(s) per `group_by_field`, ensuring diversity (e.g., distinct documents).
- Both compose with scalar filters and are key tools for deduplication and chunked-RAG retrieval.
