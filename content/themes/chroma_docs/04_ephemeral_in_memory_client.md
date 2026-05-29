# Chroma
## 4. Ephemeral In-Memory Client

The **Ephemeral client** is the simplest way to run Chroma. It keeps all data in **RAM** and writes nothing to disk, which makes it ideal for **tests**, **notebooks**, **demos**, and **fast prototyping**. This topic covers how it works, when to use it, and its limitations.

### Creating an Ephemeral Client

There are two equivalent ways to obtain an in-memory client in Python:

```python
import chromadb

client = chromadb.Client()           # convenience constructor (in-memory)
# or, more explicit:
client = chromadb.EphemeralClient()
```

Both create a non-persistent instance. The moment the Python process ends, the database disappears.

In JavaScript/TypeScript the closest equivalent is connecting to a transient in-process/server instance, but the canonical ephemeral workflow lives in Python.

### A Complete Ephemeral Session

```python
import chromadb

client = chromadb.EphemeralClient()

collection = client.create_collection(name="demo")

collection.add(
    ids=["1", "2", "3"],
    documents=[
        "Chroma is an open-source embedding database.",
        "Vectors capture semantic meaning.",
        "RAG combines retrieval with generation.",
    ],
)

result = collection.query(query_texts=["What is Chroma?"], n_results=1)
print(result["documents"][0][0])
# -> "Chroma is an open-source embedding database."
```

No directory is created, no files are touched.

### Why Use Ephemeral Mode?

| Use case | Why ephemeral fits |
|----------|--------------------|
| Unit / integration tests | Fresh, isolated state every run; no cleanup of files |
| Jupyter notebooks | Experiment freely without polluting disk |
| CI pipelines | Deterministic, no leftover artifacts |
| Teaching / demos | Reset simply by restarting the process |

### Ephemeral Mode in Tests

A common pytest pattern uses a fixture that yields a fresh client per test:

```python
import pytest
import chromadb

@pytest.fixture
def client():
    return chromadb.EphemeralClient()

def test_similarity(client):
    col = client.create_collection("t")
    col.add(ids=["a", "b"], documents=["cats and dogs", "stock market news"])
    res = col.query(query_texts=["pets"], n_results=1)
    assert res["ids"][0][0] == "a"
```

Because nothing is persisted, each test starts completely clean.

### Settings and Configuration

You can pass a `Settings` object to control behavior such as telemetry:

```python
import chromadb
from chromadb.config import Settings

client = chromadb.EphemeralClient(
    settings=Settings(anonymized_telemetry=False)
)
```

Disabling anonymized telemetry is common in test and offline environments.

### Resetting State

If you enable the reset capability, you can wipe an in-memory database programmatically:

```python
from chromadb.config import Settings

client = chromadb.EphemeralClient(settings=Settings(allow_reset=True))
# ... do work ...
client.reset()   # clears all collections and data
```

`reset()` is destructive and must be explicitly allowed via `allow_reset=True`.

### Limitations

- **No durability** — data is lost on process exit, restart, or crash. Never use ephemeral mode for anything you need to keep.
- **Memory-bound** — the entire dataset and its HNSW index live in RAM; large datasets can exhaust memory.
- **Single process** — the in-memory store is not shared across processes; other processes cannot see its data.

### Migrating From Ephemeral to Persistent

Because the API is identical, graduating a prototype to a durable store is a one-line change:

```python
# Before (ephemeral):
client = chromadb.EphemeralClient()

# After (persistent):
client = chromadb.PersistentClient(path="./chroma_data")
```

All your `create_collection`, `add`, and `query` calls remain unchanged.

### Key Takeaways

- The **Ephemeral client** (`chromadb.Client()` / `EphemeralClient()`) keeps everything in RAM.
- Ideal for **tests, notebooks, CI, and demos** where durability is not needed.
- Pass `Settings(anonymized_telemetry=False)` and `allow_reset=True` when appropriate.
- Data vanishes when the process ends — switch to `PersistentClient` to keep it.
