# Chroma
## 5. Persistent Client And Storage

The **Persistent client** stores Chroma data on the **local filesystem** so it survives process restarts. It is the recommended choice for **local development** and for **single-node production** deployments. This topic covers how to use it and what it writes to disk.

### Creating a Persistent Client

```python
import chromadb

client = chromadb.PersistentClient(path="./chroma_data")
```

The `path` is a directory Chroma will create (if needed) and populate. Reopening a client at the same path restores all collections and data.

### A Durable Workflow

```python
import chromadb

client = chromadb.PersistentClient(path="./chroma_data")

col = client.get_or_create_collection("knowledge_base")
col.add(
    ids=["k1", "k2"],
    documents=[
        "The Eiffel Tower is in Paris.",
        "The Great Wall is in China.",
    ],
    metadatas=[{"type": "landmark"}, {"type": "landmark"}],
)

# Restart your program, reconnect to the same path:
client = chromadb.PersistentClient(path="./chroma_data")
col = client.get_collection("knowledge_base")
print(col.count())   # -> 2  (data persisted)
```

### Instant Persistence — No persist() Needed

Since **Chroma 0.4.0**, all writes are saved to disk immediately. There is no `persist()` call and no risk of losing data because you forgot to flush. (Older tutorials referencing `client.persist()` are out of date.)

### On-Disk Storage Layout

A persistent directory has a recognizable structure:

```
chroma_data/
├── chroma.sqlite3              # metadata: collections, ids, documents, metadata, WAL
├── <collection-uuid-1>/        # per-collection vector index data
│   ├── data_level0.bin         # HNSW graph data
│   ├── header.bin
│   ├── length.bin
│   └── link_lists.bin
└── <collection-uuid-2>/
    └── ...
```

- **`chroma.sqlite3`** — a single SQLite database holding tenants, databases, collections, record IDs, documents, metadata, and the write-ahead log.
- **Per-collection UUID directories** — contain the **HNSW** index files for that collection's vectors.

### The Write-Ahead Log and Vacuuming

Chroma uses a **write-ahead log (WAL)** inside SQLite for durability. In modern versions the WAL is pruned automatically. If you upgrade from an older version, run a one-time compaction to shrink the database and enable continuous pruning:

```bash
chroma utils vacuum --path ./chroma_data
```

Run this only when no Chroma process is using the directory. It can substantially reduce `chroma.sqlite3` size on databases created by older versions.

### Backing Up a Persistent Store

Because the data is a directory tree, backups are straightforward:

```bash
# Stop or quiesce writers first, then:
tar -czf chroma_backup_$(date +%F).tar.gz ./chroma_data
```

Copy the entire directory (the SQLite file *and* the collection index folders). Restoring is just extracting the archive and pointing a `PersistentClient` at it.

### Tenant and Database With Persistent Client

`PersistentClient` supports non-default tenants and databases:

```python
import chromadb
from chromadb import DEFAULT_TENANT, DEFAULT_DATABASE

client = chromadb.PersistentClient(
    path="./chroma_data",
    tenant=DEFAULT_TENANT,
    database=DEFAULT_DATABASE,
)
```

This lets a single local store organize collections into logical groupings.

### Disabling Telemetry

```python
import chromadb
from chromadb.config import Settings

client = chromadb.PersistentClient(
    path="./chroma_data",
    settings=Settings(anonymized_telemetry=False),
)
```

### Operational Considerations

- **Single process at a time.** A persistent directory should be opened by one Chroma process. Multiple concurrent writers against the same SQLite file can cause locking errors — use the **client/server** mode for concurrent access.
- **Memory.** Active collections load their HNSW index into RAM for fast queries; size your host accordingly.
- **Disk.** Plan capacity for both the SQLite file and the index directories.

### When to Move Beyond Persistent

Move to **client/server** (`HttpClient`) or **Chroma Cloud** when you need concurrent access from multiple application processes, horizontal scale, high availability, or managed operations.

### Key Takeaways

- `chromadb.PersistentClient(path=...)` stores data durably on local disk.
- Writes are saved **instantly**; no manual `persist()` is needed.
- Storage = one **`chroma.sqlite3`** file plus per-collection **HNSW** index directories.
- Back up by archiving the whole directory; run `chroma utils vacuum` after upgrades.
- Use one process per directory; switch to server/cloud mode for concurrency and scale.
