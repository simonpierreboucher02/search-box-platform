# Chroma
## 3. Installation And Run Modes

This topic covers how to **install** Chroma and the four ways you can **run** it: **ephemeral (in-memory)**, **persistent (on-disk)**, **client/server**, and **Chroma Cloud**. Each is explored in depth in later topics; here you get the complete map.

### Installing the Python Package

```bash
pip install chromadb
```

The full `chromadb` package includes the server, the embedding utilities, and the default embedding model. To verify:

```python
import chromadb
print(chromadb.__version__)   # e.g. 1.5.x in 2026
```

#### Thin Client

If your application only needs to talk to a remote Chroma server (HTTP or Cloud) and you want a smaller dependency footprint, install the lightweight client:

```bash
pip install chromadb-client
```

This omits the heavy server-side dependencies (e.g., the local index engine and ML libraries) while keeping the `HttpClient` / `CloudClient` API.

### Installing the JavaScript / TypeScript Client

```bash
npm install chromadb
# plus an embeddings provider package if you use one, e.g.:
npm install @chroma-core/default-embed
```

### Using conda

```bash
conda install -c conda-forge chromadb
```

### The Four Run Modes at a Glance

| Mode | Constructor | Data location | Best for |
|------|-------------|---------------|----------|
| Ephemeral / in-memory | `chromadb.Client()` or `EphemeralClient()` | RAM only | Tests, quick prototyping |
| Persistent | `chromadb.PersistentClient(path=...)` | Local disk | Local dev, single-node prod |
| Client/Server | `chromadb.HttpClient(host=..., port=...)` | Remote server | Multi-client, scalable prod |
| Chroma Cloud | `chromadb.CloudClient(api_key=..., tenant=..., database=...)` | Managed cloud | Serverless, zero-ops prod |

### 1. Ephemeral (In-Memory)

```python
import chromadb

client = chromadb.Client()                 # data lives only in RAM
# or, explicitly:
client = chromadb.EphemeralClient()

col = client.create_collection("scratch")
col.add(ids=["a"], documents=["hello world"])
# When the process exits, everything is gone.
```

Use this for unit tests and notebooks where you do not want files left behind.

### 2. Persistent (On-Disk)

```python
import chromadb

client = chromadb.PersistentClient(path="./chroma_data")
col = client.get_or_create_collection("notes")
col.add(ids=["a"], documents=["this survives restarts"])
```

Everything is written to `./chroma_data` (a `chroma.sqlite3` file plus per-collection index directories). Reopening the client at the same path restores all data. Since v0.4.0, writes are saved instantly — there is no manual `persist()` call.

### 3. Client / Server

Start a server (CLI or Docker), then connect:

```bash
chroma run --path ./chroma_data --host 0.0.0.0 --port 8000
```

```python
import chromadb

client = chromadb.HttpClient(host="localhost", port=8000)
print(client.heartbeat())   # confirms the connection
```

This decouples your application processes from the database and supports many concurrent clients.

### 4. Chroma Cloud

```python
import chromadb

client = chromadb.CloudClient(
    api_key="ck-...",          # from your Chroma Cloud dashboard
    tenant="my-tenant-id",
    database="my-database",
)
col = client.get_or_create_collection("prod_docs")
```

`CloudClient` handles authentication, endpoint resolution, and multi-tenancy automatically. It is serverless and billed by usage.

### Choosing a Mode

```
Just testing?            -> Ephemeral
Single app, local data?  -> Persistent
Many apps / a real box?  -> HttpClient + chroma run / Docker
Don't want to run infra? -> CloudClient
```

A powerful property of Chroma is **API symmetry**: the collection methods (`add`, `query`, `get`, `update`, `delete`) are identical across all four modes, so you can develop locally and deploy to the cloud without rewriting application logic.

### System Requirements

- **Python 3.9+** for the Python package.
- A reasonably modern SQLite. Very old SQLite versions can cause errors; Chroma documents workarounds (e.g., using `pysqlite3-binary`).
- Sufficient RAM to hold the HNSW index of active collections in memory for fast queries.

### Key Takeaways

- Install with `pip install chromadb` (full) or `pip install chromadb-client` (thin).
- Four run modes: **Ephemeral**, **Persistent**, **HttpClient**, **CloudClient**.
- The collection-level API is identical across all modes — develop once, deploy anywhere.
- Persistent mode writes to disk instantly; no manual persist step is required.
