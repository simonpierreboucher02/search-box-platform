# Weaviate
## 6. Vectorizers and Embedding Modules

A **vectorizer** is a Weaviate module that automatically converts your data into vector embeddings, both at **import time** and at **query time**. This means you can store and search plain text (or images) and let Weaviate call the embedding model for you.

### How Vectorization Works

1. At **import**, Weaviate concatenates the vectorizable properties of an object and sends them to the embedding model.
2. The returned vector is stored and indexed.
3. At **query**, a `near_text` request embeds the query string with the **same** model so the comparison is meaningful.

### Major Vectorizer Modules

| Module | Provider | Typical models |
|--------|----------|----------------|
| `text2vec-openai` | OpenAI | `text-embedding-3-small`, `text-embedding-3-large` |
| `text2vec-cohere` | Cohere | `embed-english-v3.0`, `embed-multilingual-v3.0` |
| `text2vec-google` | Google Vertex/AI | `text-embedding-005`, Gemini embeddings |
| `text2vec-huggingface` | Hugging Face | any inference-API model |
| `text2vec-voyageai` | Voyage AI | `voyage-3`, `voyage-large-2` |
| `text2vec-aws` | AWS Bedrock | Titan, Cohere on Bedrock |
| `text2vec-ollama` | Ollama (local) | `nomic-embed-text`, etc. |
| `text2vec-transformers` | local container | sentence-transformers |
| `multi2vec-clip` | local CLIP | text + image |
| `multi2vec-cohere` | Cohere | multimodal embeddings |
| `img2vec-neural` | local | image-only embeddings |
| `text2vec-weaviate` | Weaviate Embeddings | Snowflake Arctic models (WCD) |

### Enabling a Module

Modules are enabled with the `ENABLE_MODULES` environment variable; API keys are supplied via environment or per-request headers.

```yaml
environment:
  ENABLE_MODULES: 'text2vec-openai,text2vec-cohere'
  OPENAI_APIKEY: '${OPENAI_APIKEY}'    # optional; can pass per-request
```

```python
import weaviate, os

client = weaviate.connect_to_local(
    headers={"X-OpenAI-Api-Key": os.environ["OPENAI_APIKEY"]}
)
```

### Configuring on a Collection

```python
from weaviate.classes.config import Configure

client.collections.create(
    "Document",
    vector_config=Configure.Vectors.text2vec_openai(
        model="text-embedding-3-large",
        dimensions=1024,           # Matryoshka truncation supported
        vectorize_collection_name=False,
    ),
)
```

### Controlling What Gets Vectorized

By default Weaviate vectorizes all `text` properties plus, optionally, the collection name. Fine-tune with:

- `source_properties=["title", "body"]` on a named vector — only embed these.
- `skip_vectorization=True` on a property — exclude it.
- `vectorize_property_name=False` — do not prepend the property name to the text.
- `vectorize_collection_name=False` — do not prepend the collection name.

```python
from weaviate.classes.config import Configure, Property, DataType

client.collections.create(
    "Document",
    vector_config=Configure.Vectors.text2vec_cohere(
        source_properties=["title", "summary"],
    ),
    properties=[
        Property(name="title", data_type=DataType.TEXT),
        Property(name="summary", data_type=DataType.TEXT),
        Property(name="internal_id", data_type=DataType.TEXT,
                 skip_vectorization=True),
    ],
)
```

### Multimodal Vectorization

`multi2vec-clip` and `multi2vec-cohere` embed text and images into a shared space, enabling text-to-image search.

```python
from weaviate.classes.config import Configure

vector_config=Configure.Vectors.multi2vec_clip(
    image_fields=["poster"],
    text_fields=["title", "description"],
)
```

### Choosing a Vectorizer

- **Quality vs. cost**: larger models (e.g., `text-embedding-3-large`) improve recall but cost more and use more memory.
- **Local vs. API**: `text2vec-transformers`/`text2vec-ollama` keep data on-prem; API modules offload compute.
- **Multilingual**: Cohere multilingual and Voyage models handle many languages.
- **Consistency**: never change the vectorizer of a populated collection — vectors from different models are not comparable.

### Key Takeaways

- Vectorizers auto-embed data at import and queries at search time.
- Enable modules via `ENABLE_MODULES`; pass API keys via env or headers.
- Control input with `source_properties`, `skip_vectorization`, and name flags.
- Multimodal modules embed text and images together.
- Keep the vectorizer consistent for the life of a collection.

### References

- Model providers: https://docs.weaviate.io/weaviate/model-providers
- text2vec-openai: https://docs.weaviate.io/weaviate/model-providers/openai/embeddings
