# Weaviate
## 14. Keyword (BM25) Search

While vector search excels at meaning, **keyword search** still matters for exact terms, codes, names, and rare tokens that embeddings may miss. Weaviate implements **BM25F**, a field-aware variant of the classic BM25 ranking function, over its **inverted index**.

### What Is BM25?

**BM25 (Best Matching 25)** is a probabilistic ranking function that scores documents by **term frequency** and **inverse document frequency**, with saturation so repeated terms have diminishing returns. **BM25F** extends this to weight multiple fields differently (e.g., title more than body).

### Basic BM25 Query

```python
import weaviate
from weaviate.classes.query import MetadataQuery

client = weaviate.connect_to_local()
docs = client.collections.use("Doc")

res = docs.query.bm25(
    query="vector database benchmark",
    limit=5,
    return_metadata=MetadataQuery(score=True),
)
for o in res.objects:
    print(o.properties["title"], "score:", o.metadata.score)

client.close()
```

### Restricting and Weighting Fields

Search specific properties, and boost individual fields with the `^` weight syntax.

```python
res = docs.query.bm25(
    query="neural network",
    query_properties=["title^3", "body"],   # title weighted 3x
    limit=5,
)
```

### Tokenization Matters

How text is tokenized at import determines what BM25 can match. Set it per property:

| Tokenization | Behavior | Use case |
|--------------|----------|----------|
| `WORD` (default) | Split on non-alphanumerics, lowercased. | Natural-language prose |
| `LOWERCASE` | Split on whitespace, lowercased. | Mixed text |
| `WHITESPACE` | Split on whitespace, case-sensitive. | Case-sensitive tokens |
| `FIELD` | Entire value as one token. | IDs, SKUs, emails, exact match |

```python
from weaviate.classes.config import Property, DataType, Tokenization

Property(name="sku", data_type=DataType.TEXT, tokenization=Tokenization.FIELD)
Property(name="body", data_type=DataType.TEXT, tokenization=Tokenization.WORD)
```

### Tuning BM25 Parameters

Weaviate exposes the BM25 `b` and `k1` parameters at the collection level via the inverted index config.

```python
from weaviate.classes.config import Configure

client.collections.create(
    "Doc",
    vector_config=Configure.Vectors.text2vec_openai(),
    inverted_index_config=Configure.inverted_index(
        bm25_b=0.75,    # length normalization (0–1)
        bm25_k1=1.2,    # term-frequency saturation
    ),
)
```

- **`k1`** controls term-frequency saturation (higher = repeated terms count more).
- **`b`** controls document-length normalization (1 = full normalization).

### Combining BM25 with Filters

```python
from weaviate.classes.query import Filter

res = docs.query.bm25(
    query="climate",
    filters=Filter.by_property("year").greater_than(2020),
    limit=10,
)
```

### GraphQL Equivalent

```graphql
{
  Get {
    Doc(
      bm25: { query: "vector database", properties: ["title^3", "body"] }
      limit: 5
    ) {
      title
      _additional { score }
    }
  }
}
```

### Stopwords

Weaviate maintains a configurable **stopword list** (default: English `en`). Stopwords are ignored during BM25 scoring. You can use a preset, add additions, or specify removals.

```python
inverted_index_config=Configure.inverted_index(
    stopwords_preset="en",
    stopwords_additions=["foo", "bar"],
    stopwords_removals=["a", "the"],
)
```

### When to Use Keyword Search

- Exact identifiers, product codes, names, acronyms.
- Domain jargon or rare tokens poorly captured by embeddings.
- As one half of **hybrid search** (topic 15) for best overall recall.

### Key Takeaways

- BM25F is Weaviate's field-aware keyword ranking over the inverted index.
- Boost fields with `^` and restrict with `query_properties`.
- Tokenization (especially `FIELD`) determines what can be matched.
- Tune `b` and `k1`; manage stopwords for better lexical relevance.

### References

- BM25 search: https://docs.weaviate.io/weaviate/search/bm25
- Inverted index config: https://docs.weaviate.io/weaviate/config-refs/indexing/inverted-index
