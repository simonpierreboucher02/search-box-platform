# Chroma
## 11. Custom And Bring Your Own Embeddings

Sometimes the built-in embedding functions are not enough — you may have a proprietary model, a specialized pipeline, or precomputed vectors. Chroma supports two approaches: writing a **custom embedding function** or **bringing your own embeddings** directly. This topic covers both.

### Approach 1: Bring Your Own Embeddings (BYOE)

The simplest path is to compute vectors yourself and pass them via the `embeddings` argument. Chroma stores them as-is and never calls an embedding function.

```python
import chromadb

client = chromadb.PersistentClient(path="./chroma_data")
collection = client.create_collection(name="byoe")   # no embedding_function needed

# Vectors you computed with any model:
collection.add(
    ids=["1", "2"],
    embeddings=[
        [0.10, 0.22, -0.51, 0.07],   # all rows must be the same length
        [0.33, -0.14, 0.62, -0.08],
    ],
    documents=["text one", "text two"],
    metadatas=[{"src": "a"}, {"src": "b"}],
)
```

At query time you must also supply a **query embedding** (since there is no embedding function to embed text):

```python
results = collection.query(
    query_embeddings=[[0.11, 0.20, -0.49, 0.06]],
    n_results=2,
)
```

BYOE is ideal when embeddings are produced by a separate service or batch job, or when you want full control over the model and version.

### Approach 2: Custom Embedding Function

If you want Chroma to embed automatically using your own model, implement the embedding function interface. In modern Chroma the interface uses `__call__(self, input)` and returns a list of vectors.

```python
from chromadb import Documents, EmbeddingFunction, Embeddings

class MyEmbeddingFunction(EmbeddingFunction):
    def __init__(self, model):
        self.model = model

    def __call__(self, input: Documents) -> Embeddings:
        # input is a list of strings; return a list of float vectors
        return [self.model.encode(text).tolist() for text in input]
```

Attach it like any built-in function:

```python
ef = MyEmbeddingFunction(model=my_loaded_model)
collection = client.create_collection(name="custom", embedding_function=ef)

collection.add(ids=["1"], documents=["embedded by my model"])
results = collection.query(query_texts=["a question"], n_results=1)
```

The custom function is called on both writes and queries, keeping vectors consistent.

### Making Custom Functions Persist and Reload

For a custom embedding function to be auto-resolved when you later call `get_collection`, it must be **serializable** by implementing the registration hooks Chroma uses for configuration:

```python
class MyEmbeddingFunction(EmbeddingFunction):
    def __call__(self, input: Documents) -> Embeddings:
        ...

    @staticmethod
    def name() -> str:
        return "my_custom_ef"

    def get_config(self) -> dict:
        return {"model_path": self.model_path}

    @staticmethod
    def build_from_config(config: dict) -> "MyEmbeddingFunction":
        return MyEmbeddingFunction(model_path=config["model_path"])
```

If your function cannot be serialized this way, simply pass it explicitly each time you retrieve the collection:

```python
collection = client.get_collection("custom", embedding_function=ef)
```

### Calling an External Embedding API in a Custom Function

```python
import requests
from chromadb import Documents, EmbeddingFunction, Embeddings

class InternalAPIEmbedding(EmbeddingFunction):
    def __init__(self, endpoint: str):
        self.endpoint = endpoint

    def __call__(self, input: Documents) -> Embeddings:
        resp = requests.post(self.endpoint, json={"texts": list(input)})
        resp.raise_for_status()
        return resp.json()["embeddings"]
```

This pattern is useful for centralizing embedding generation behind your own microservice.

### Dimensionality and Consistency

- Every vector in a collection must have the **same dimensionality**, fixed by the first records added.
- The query vector dimension must match the collection's dimension, or Chroma raises an error.
- Do not mix vectors from different models/versions in one collection; create separate collections instead.

### BYOE vs Custom Function

| Criterion | Bring Your Own Embeddings | Custom Embedding Function |
|-----------|---------------------------|----------------------------|
| Who embeds | You, before calling Chroma | Chroma, by calling your function |
| Query input | `query_embeddings` | `query_texts` |
| Best for | Batch/precomputed pipelines | Live embedding inside the app |
| Persistence | N/A | Implement `get_config`/`build_from_config` |

### Key Takeaways

- **BYOE**: pass `embeddings` on `add` and `query_embeddings` on `query`; no embedding function needed.
- **Custom function**: subclass `EmbeddingFunction` and implement `__call__(self, input)`.
- Implement `name`, `get_config`, and `build_from_config` so a custom function persists and auto-reloads.
- All vectors in a collection must share dimensionality and originate from the same model.
