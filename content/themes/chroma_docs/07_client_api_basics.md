# Chroma
## 7. Client API Basics

The **client** object is your handle to a Chroma instance. Before working with collections and records, it is worth knowing the client-level methods for connectivity, organization, and lifecycle. This topic surveys the **client API** common to all run modes.

### Obtaining a Client

```python
import chromadb

client = chromadb.Client()                                   # ephemeral
client = chromadb.PersistentClient(path="./chroma_data")     # on disk
client = chromadb.HttpClient(host="localhost", port=8000)    # remote
client = chromadb.CloudClient(api_key="ck-...",              # managed
                              tenant="t", database="d")
```

### Health and Version

```python
client.heartbeat()      # returns a server timestamp (ns); confirms reachability
client.get_version()    # server/library version string
```

`heartbeat()` is the canonical "is it up?" check for remote servers.

### Collection Lifecycle Methods

The client manages collections:

```python
# Create (errors if the name already exists)
col = client.create_collection(name="docs")

# Get an existing collection (errors if it does not exist)
col = client.get_collection(name="docs")

# Get if present, otherwise create — idempotent and very common
col = client.get_or_create_collection(name="docs")

# List collections
client.list_collections()

# Count collections
client.count_collections()

# Delete a collection and all its data
client.delete_collection(name="docs")
```

`get_or_create_collection` is the workhorse in application code because it is safe to call repeatedly.

### Creating With Configuration

When creating, you can attach an embedding function, a distance space, metadata, and HNSW configuration:

```python
from chromadb.utils import embedding_functions

col = client.create_collection(
    name="articles",
    embedding_function=embedding_functions.DefaultEmbeddingFunction(),
    metadata={"description": "news articles", "hnsw:space": "cosine"},
)
```

Modern Chroma also accepts a structured `configuration=` argument (covered in topics 16-17).

### Tenants and Databases

The client can manage the organizational hierarchy above collections:

```python
from chromadb import DEFAULT_TENANT, DEFAULT_DATABASE

# Create a new database within the current tenant
client.create_database("analytics")

# Create a tenant
client.create_tenant("team-a")
```

By default, clients operate within `DEFAULT_TENANT` and `DEFAULT_DATABASE`. You select non-default ones at construction time:

```python
client = chromadb.HttpClient(
    host="localhost", port=8000,
    tenant="team-a", database="analytics",
)
```

### Reset

If enabled, `reset()` clears the entire instance:

```python
from chromadb.config import Settings

client = chromadb.PersistentClient(
    path="./chroma_data",
    settings=Settings(allow_reset=True),
)
client.reset()   # destructive: deletes all tenants/databases/collections
```

`allow_reset=True` (or env `ALLOW_RESET=TRUE`) is required; this guard prevents accidental data loss.

### Settings Object

The `Settings` object configures client and server behavior:

```python
from chromadb.config import Settings

settings = Settings(
    anonymized_telemetry=False,   # opt out of usage telemetry
    allow_reset=False,            # disallow reset() by default
)
client = chromadb.PersistentClient(path="./chroma_data", settings=settings)
```

### The max_batch_size Property

The client exposes the maximum number of records you can submit in a single `add`/`upsert`/`update` call, derived from the underlying SQLite limits:

```python
print(client.get_max_batch_size())   # e.g., 5461 on many systems
```

Use this to chunk large ingests (see topic 21).

### A Typical Bootstrap

```python
import chromadb
from chromadb.config import Settings

client = chromadb.PersistentClient(
    path="./chroma_data",
    settings=Settings(anonymized_telemetry=False),
)

assert client.heartbeat() > 0
collection = client.get_or_create_collection("app_data")
```

### Key Takeaways

- The **client** manages connectivity (`heartbeat`, `get_version`), collections, tenants, and databases.
- Use `get_or_create_collection` for idempotent application code.
- `Settings` controls telemetry and the `reset()` guard.
- Clients operate in a tenant/database context, defaulting to `DEFAULT_TENANT` / `DEFAULT_DATABASE`.
- `get_max_batch_size()` tells you how large a single write may be.
