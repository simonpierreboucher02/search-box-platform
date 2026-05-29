# Chroma
## 10. Embedding Functions Builtin And Providers

An **embedding function** turns text (or other inputs) into vectors. Chroma can attach one to a collection so that `add`, `update`, `upsert`, and `query` automatically embed your documents and query texts. This topic surveys the **built-in default** and the major **provider-backed** embedding functions.

### How Embedding Functions Attach to Collections

```python
from chromadb.utils import embedding_functions

ef = embedding_functions.DefaultEmbeddingFunction()
collection = client.create_collection(name="docs", embedding_function=ef)

collection.add(ids=["1"], documents=["embedded automatically"])
results = collection.query(query_texts=["a query"], n_results=1)
```

The same `ef` is used on writes and queries, guaranteeing consistency. Since recent versions, the embedding function is **persisted server-side** in the collection configuration, so a later `get_collection` auto-resolves it.

### The Default Embedding Function

If you do not specify one, Chroma uses **`all-MiniLM-L6-v2`** (a Sentence Transformers model, 384 dimensions) running locally via ONNX. This requires no API key and works offline:

```python
collection = client.create_collection(name="docs")   # uses all-MiniLM-L6-v2
```

This is excellent for getting started, prototypes, and many production workloads where a small local model is sufficient.

### OpenAI Embedding Function

```python
from chromadb.utils.embedding_functions import OpenAIEmbeddingFunction

openai_ef = OpenAIEmbeddingFunction(
    api_key="sk-...",                     # or set OPENAI_API_KEY
    model_name="text-embedding-3-small",  # 1536 dims; -large is 3072
)

collection = client.create_collection(
    name="docs_openai",
    embedding_function=openai_ef,
)
collection.add(ids=["1"], documents=["hello"])   # calls OpenAI to embed
```

### Sentence Transformers (Local, More Models)

```python
from chromadb.utils.embedding_functions import SentenceTransformerEmbeddingFunction

st_ef = SentenceTransformerEmbeddingFunction(
    model_name="all-mpnet-base-v2",   # 768 dims, higher quality than MiniLM
)
collection = client.create_collection(name="docs_st", embedding_function=st_ef)
```

This runs locally and lets you choose any Sentence Transformers model.

### Other Built-in Provider Functions

Chroma ships embedding functions for many providers. Common ones include:

| Function | Provider / Model family |
|----------|--------------------------|
| `OpenAIEmbeddingFunction` | OpenAI `text-embedding-3-*` |
| `CohereEmbeddingFunction` | Cohere embeddings |
| `HuggingFaceEmbeddingFunction` | Hugging Face Inference API |
| `GoogleGenerativeAiEmbeddingFunction` | Google Gemini embeddings |
| `JinaEmbeddingFunction` | Jina AI |
| `VoyageAIEmbeddingFunction` | Voyage AI |
| `OllamaEmbeddingFunction` | Local Ollama models |
| `InstructorEmbeddingFunction` | Instructor models |

Example with Cohere:

```python
from chromadb.utils.embedding_functions import CohereEmbeddingFunction

cohere_ef = CohereEmbeddingFunction(api_key="...", model_name="embed-english-v3.0")
collection = client.create_collection(name="docs_cohere", embedding_function=cohere_ef)
```

### Ollama (Fully Local LLM Embeddings)

```python
from chromadb.utils.embedding_functions import OllamaEmbeddingFunction

ollama_ef = OllamaEmbeddingFunction(
    url="http://localhost:11434",
    model_name="nomic-embed-text",
)
collection = client.create_collection(name="docs_ollama", embedding_function=ollama_ef)
```

### JavaScript Embedding Packages

In the JS client, embedding functions ship as separate packages, for example:

```javascript
import { OpenAIEmbeddingFunction } from "@chroma-core/openai";

const ef = new OpenAIEmbeddingFunction({
  apiKey: process.env.OPENAI_API_KEY,
  modelName: "text-embedding-3-small",
});
const collection = await client.getOrCreateCollection({
  name: "docs",
  embeddingFunction: ef,
});
```

### Consistency Rule: One Function Per Collection

A collection's vectors must all come from the **same embedding model** (same dimensionality and semantics). Mixing models within one collection produces meaningless distances. If you change models, create a new collection and re-ingest.

### Choosing an Embedding Function

| Priority | Recommended choice |
|----------|--------------------|
| Zero setup, offline | Default `all-MiniLM-L6-v2` |
| Higher local quality | `all-mpnet-base-v2` via Sentence Transformers |
| Best managed quality | OpenAI `text-embedding-3-large`, Voyage, Cohere |
| Fully private / on-prem | Ollama / Sentence Transformers |

### Key Takeaways

- An **embedding function** is attached to a collection and used on `add`/`query` automatically.
- The **default** is `all-MiniLM-L6-v2` (384-dim, local, no API key).
- Provider functions exist for OpenAI, Cohere, Hugging Face, Google, Jina, Voyage, Ollama, and more.
- The embedding function is now **persisted** and auto-resolved on `get_collection`.
- Never mix embedding models within one collection — re-ingest into a new collection if you switch.
