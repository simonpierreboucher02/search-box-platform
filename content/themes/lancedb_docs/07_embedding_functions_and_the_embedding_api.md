# LanceDB
## 7. Embedding Functions and the Embedding API

One of LanceDB's most productive features is its **embedding API**. Instead of manually calling an embedding model, storing vectors, and re-embedding queries, you can **attach an embedding function to a table's schema**. LanceDB then automatically vectorizes data on ingestion and queries on search. This removes a huge amount of boilerplate and a common source of bugs (mismatched embeddings between ingest and query).

### The Embedding Registry

Embedding functions are accessed through `get_registry()`. The registry knows about many built-in providers and lets you instantiate a configured function.

```python
from lancedb.embeddings import get_registry

registry = get_registry()

# Sentence Transformers (local, no API key)
st = registry.get("sentence-transformers").create(name="all-MiniLM-L6-v2")

# OpenAI (requires OPENAI_API_KEY)
openai_func = registry.get("openai").create(name="text-embedding-3-small")
```

### Supported Providers

LanceDB ships integrations for many embedding providers, including:

| Provider | Registry key | Notes |
|----------|--------------|-------|
| Sentence Transformers | `sentence-transformers` | Local, CPU/GPU, no API key |
| OpenAI | `openai` | `text-embedding-3-small/large` |
| Hugging Face | `huggingface` | Local transformer models |
| Cohere | `cohere` | Hosted embeddings |
| CLIP / OpenCLIP | `open-clip` | Multimodal text + image |
| Instructor | `instructor` | Instruction-tuned embeddings |
| Ollama / others | various | Local and hosted options |

### Attaching an Embedding Function to a Schema

The canonical pattern uses Pydantic `LanceModel` with `SourceField()` and `VectorField()`.

```python
import lancedb
from lancedb.pydantic import LanceModel, Vector
from lancedb.embeddings import get_registry

func = get_registry().get("sentence-transformers").create(name="all-MiniLM-L6-v2")

class Words(LanceModel):
    text: str = func.SourceField()          # input to the embedding model
    vector: Vector(func.ndims()) = func.VectorField()   # output column

db = lancedb.connect("./my_lancedb")
table = db.create_table("words", schema=Words)

# Ingest WITHOUT computing vectors yourself
table.add([{"text": "hello world"}, {"text": "goodbye world"}])
```

- `SourceField()` marks the column whose values feed the model.
- `VectorField()` marks the destination column for embeddings; `func.ndims()` gives the correct dimension.

### Querying with Automatic Embedding

Because the function is stored with the table, you search with **raw text** — LanceDB embeds the query for you.

```python
# No need to embed the query manually
results = table.search("greetings").limit(3).to_pandas()
print(results[["text", "_distance"]])
```

This guarantees the query embedding uses the **same model** as the stored data.

### Multimodal Embeddings (Text + Image)

CLIP-style functions can embed both text and images into a shared space, enabling cross-modal search.

```python
from lancedb.embeddings import get_registry
from lancedb.pydantic import LanceModel, Vector

clip = get_registry().get("open-clip").create()

class Images(LanceModel):
    label: str
    image_uri: str = clip.SourceField()       # path or URL to an image
    vector: Vector(clip.ndims()) = clip.VectorField()

table = db.create_table("images", schema=Images)
table.add([{"label": "cat", "image_uri": "cat.jpg"}])

# Search images with a text query
hits = table.search("a photo of a cat").limit(5).to_pandas()
```

### Custom Embedding Functions

You can register your own function by subclassing the embedding base class and implementing `compute_query_embeddings` and `compute_source_embeddings`.

```python
from lancedb.embeddings import TextEmbeddingFunction, register
from lancedb.embeddings import get_registry

@register("my-embedder")
class MyEmbedder(TextEmbeddingFunction):
    def ndims(self) -> int:
        return 768

    def generate_embeddings(self, texts):
        # return a list of vectors, one per input text
        return [my_model.encode(t) for t in texts]

func = get_registry().get("my-embedder").create()
```

### Where Embeddings Run

- **Local models** (Sentence Transformers, HuggingFace, CLIP) run in your process and can use a GPU.
- **Hosted models** (OpenAI, Cohere) make API calls during ingestion and query — mind rate limits, latency, and cost.
- On **LanceDB Cloud**, embedding functions are persisted with the table so queries embed server-side consistently.

### Best Practices

- Pin the **exact model name/version** so ingest and query stay consistent over time.
- Cache or batch embeddings for hosted providers to reduce cost and latency.
- Normalize vectors if your distance metric expects it (cosine ≈ normalized dot product).
- For very large ingests, consider precomputing embeddings in a distributed pipeline (see Topic 8) and bringing your own vectors.

### Key Takeaways

- The **embedding API** attaches a model to the schema via `SourceField()` / `VectorField()`.
- Data is vectorized **automatically** on ingest and query — no manual embedding mismatch.
- Built-in providers include Sentence Transformers, OpenAI, HuggingFace, Cohere, and CLIP.
- **Multimodal** (CLIP) functions enable text-to-image search.
- Custom functions are added via `@register` and `get_registry()`.

### References

- Embeddings quickstart: https://docs.lancedb.com/embedding/quickstart
- Custom embeddings: https://lancedb.github.io/lancedb/embeddings/custom_embedding_function/
