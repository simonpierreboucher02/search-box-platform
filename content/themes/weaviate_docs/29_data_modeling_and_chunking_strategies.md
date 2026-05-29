# Weaviate
## 29. Data Modeling and Chunking Strategies

How you model and **chunk** your data has as much impact on search quality as any index parameter. Good data modeling makes retrieval precise; poor chunking dilutes embeddings and produces vague, low-relevance results. This topic covers practical modeling decisions for vector and RAG workloads.

### Collection Modeling Decisions

When designing a collection, decide:

1. **What is one searchable unit?** A chunk, a paragraph, a product, a ticket?
2. **Which properties carry meaning** (vectorized) vs. metadata (filters only)?
3. **One vector or named vectors?** Different facets may deserve separate vectors.
4. **One collection or several?** Group by access pattern and lifecycle.

```python
from weaviate.classes.config import Configure, Property, DataType

client.collections.create(
    "Chunk",
    vector_config=Configure.Vectors.text2vec_openai(
        source_properties=["text"],          # embed only the chunk text
    ),
    properties=[
        Property(name="text", data_type=DataType.TEXT),          # vectorized
        Property(name="doc_id", data_type=DataType.TEXT,
                 skip_vectorization=True),                       # metadata
        Property(name="chunk_index", data_type=DataType.INT,
                 skip_vectorization=True),
        Property(name="source", data_type=DataType.TEXT,
                 skip_vectorization=True, tokenization=None),
        Property(name="created", data_type=DataType.DATE,
                 skip_vectorization=True),
    ],
)
```

### Why Chunking Matters

Embedding models produce one vector per input. If a chunk is **too large**, the vector becomes an "average" of many topics and matches nothing well. If **too small**, it loses context. The goal is chunks that each express **one coherent idea**.

### Chunking Strategies

| Strategy | Description | Best for |
|----------|-------------|----------|
| **Fixed-size** | N tokens/characters per chunk. | Simple, uniform text. |
| **Sentence/paragraph** | Split on natural boundaries. | Prose, articles. |
| **Recursive** | Split by structure (headings → paragraphs → sentences). | Structured docs, markdown. |
| **Semantic** | Split where topic shifts (embedding-based). | Heterogeneous long docs. |
| **Overlapping windows** | Chunks share boundary tokens. | Preserving cross-boundary context. |

### Practical Chunking Example

```python
def chunk_text(text, size=512, overlap=64):
    words = text.split()
    chunks, start = [], 0
    while start < len(words):
        end = start + size
        chunks.append(" ".join(words[start:end]))
        start = end - overlap     # overlap preserves context
    return chunks

with client.collections.use("Chunk").batch.dynamic() as batch:
    for i, ch in enumerate(chunk_text(document, size=400, overlap=50)):
        batch.add_object({
            "text": ch, "doc_id": doc_id, "chunk_index": i, "source": source,
        })
```

### Chunk Size Guidance

- **256–512 tokens** is a common sweet spot for RAG passages.
- Add **10–20% overlap** so ideas spanning boundaries stay retrievable.
- Respect the **embedding model's max input**; truncation silently drops content.
- Store **`doc_id` and `chunk_index`** so you can reassemble or cite source documents.

### Metadata for Filtering

Attach rich metadata (date, author, source, category, language) as non-vectorized properties so you can combine semantic search with precise filters (topic 16). This enables queries like "passages about pricing, from 2025 docs, in English."

### One Collection vs. Many

- **One collection** with a `type` property + filters: simplest, good when schemas are similar.
- **Multiple collections**: better isolation, independent vectorizers/indexes, separate lifecycles.
- **Multi-tenancy**: when data partitions by customer (topic 19).

### Denormalization vs. References

Vector search favors **denormalized** documents: put the text you want to match (and frequently displayed metadata) directly on the searchable object. Use cross-references (topic 20) for relationships, but avoid relying on deep traversals in hot query paths.

### Named Vectors for Multi-Aspect Objects

A product might be searched by title, by description, or by image. Model each as a **named vector** so users can target the most relevant facet:

```python
vector_config=[
    Configure.Vectors.text2vec_openai(name="title_vec", source_properties=["title"]),
    Configure.Vectors.text2vec_openai(name="desc_vec",  source_properties=["description"]),
]
```

### Common Pitfalls

- Vectorizing IDs, URLs, and boilerplate (adds noise) — use `skip_vectorization`.
- Chunks that mix multiple topics — embeddings become unfocused.
- No overlap — losing context at boundaries.
- Forgetting source metadata — cannot cite or reassemble.
- Over-normalizing — too many references slow hot queries.

### Key Takeaways

- Model one searchable unit; vectorize meaningful text, keep metadata for filters.
- Chunk into coherent, single-idea passages (~256–512 tokens) with overlap.
- Store `doc_id`/`chunk_index` for citation and reassembly.
- Denormalize for search; use named vectors for multi-aspect objects.

### References

- Schema design: https://docs.weaviate.io/weaviate/starter-guides/managing-collections
- RAG starter guide: https://docs.weaviate.io/weaviate/starter-guides/generative
