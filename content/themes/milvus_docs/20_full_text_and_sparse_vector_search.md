# Milvus
## 20. Full-Text and Sparse Vector Search

Milvus 2.5 introduced **native full-text search** built on **sparse vectors** and the **BM25** algorithm, letting you combine keyword relevance with semantic search in one system. This topic covers sparse vectors, the BM25 function, and full-text search.

### Dense vs Sparse Vectors

| Aspect | Dense vector | Sparse vector |
|--------|--------------|---------------|
| Dimensions | Fixed (e.g., 768), mostly nonzero | Very high (vocabulary), mostly zero |
| Source | Neural embedding models | BM25, SPLADE, learned sparse |
| Strength | Semantic meaning | Exact term / keyword match |
| Index | HNSW, IVF, DiskANN | `SPARSE_INVERTED_INDEX` |

### Defining a Sparse Vector Field

```python
from pymilvus import MilvusClient, DataType

schema = client.create_schema()
schema.add_field("id", DataType.INT64, is_primary=True, auto_id=True)
schema.add_field("text", DataType.VARCHAR, max_length=8192, enable_analyzer=True)
schema.add_field("sparse", DataType.SPARSE_FLOAT_VECTOR)
```

### Built-In Full-Text Search with BM25

Milvus can generate sparse vectors **from raw text automatically** via a **BM25 function** plus a built-in **analyzer/tokenizer** (powered by Tantivy). You insert plain text; Milvus tokenizes it and maintains BM25 statistics in real time.

```python
from pymilvus import Function, FunctionType

# Map raw text -> sparse BM25 vector
bm25 = Function(
    name="text_to_sparse",
    function_type=FunctionType.BM25,
    input_field_names=["text"],
    output_field_names=["sparse"],
)
schema.add_function(bm25)

# Index the sparse output with BM25 metric
index_params = client.prepare_index_params()
index_params.add_index(field_name="sparse",
                       index_type="SPARSE_INVERTED_INDEX",
                       metric_type="BM25")
client.create_collection("docs", schema=schema, index_params=index_params)
```

### Inserting and Searching Text Directly

```python
# Insert raw text — Milvus produces the sparse vector internally
client.insert("docs", data=[
    {"text": "Milvus is an open-source vector database."},
    {"text": "Full-text search uses BM25 ranking."},
])

# Search with a text query string (no manual embedding!)
results = client.search(
    collection_name="docs",
    data=["vector database search"],     # raw text query
    anns_field="sparse",
    limit=5,
    output_fields=["text"],
    search_params={"params": {"drop_ratio_search": 0.2}},
)
```

### Tuning Full-Text Search

| Param | Meaning |
|-------|---------|
| `drop_ratio_search` | Drops the lowest-weight query terms to speed search (2.6) |
| `dim_max_score_ratio` | Precision/speed tuning for scoring (2.6) |

### Performance

Milvus's Sparse-BM25 implementation is highly optimized: in benchmarks 2.5 returned results in single-digit milliseconds where Elasticsearch took ~200ms on a million vectors, and 2.6 achieves several times the throughput of Elasticsearch at comparable recall.

### Why Combine Sparse and Dense?

- **Sparse/BM25** excels at exact keyword, names, codes, and rare terms.
- **Dense** captures meaning, synonyms, and paraphrase.
- Together (via hybrid search, topic 22) they cover each other's blind spots — "the best of both worlds."

### Analyzers

The **analyzer** controls tokenization, lowercasing, stop-word removal, and stemming. Enable it on text fields (`enable_analyzer=True`) and configure language-specific behavior as needed.

```python
schema.add_field("text", DataType.VARCHAR, max_length=8192,
                 enable_analyzer=True,
                 analyzer_params={"type": "english"})
```

### Key Takeaways

- Sparse vectors enable exact keyword matching; dense vectors capture semantics.
- Milvus 2.5+ offers native full-text search: a BM25 Function turns raw text into sparse vectors automatically.
- Index sparse fields with `SPARSE_INVERTED_INDEX` and the `BM25` metric; search with raw text strings.
- Sparse BM25 is far faster than Elasticsearch in Milvus benchmarks; tune with `drop_ratio_search` (2.6).
