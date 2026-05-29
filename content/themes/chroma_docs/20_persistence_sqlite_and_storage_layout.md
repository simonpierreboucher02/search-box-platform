# Chroma
## 20. Persistence SQLite And Storage Layout

This topic dives deep into **how Chroma persists data** on a single node: the **SQLite** metadata store, the **HNSW** index files, the **write-ahead log**, and maintenance via **vacuum**. Understanding the layout helps with backups, troubleshooting, and capacity planning.

### Unified SQLite Backend

Modern Chroma uses **SQLite** as the metadata store across both **local (PersistentClient)** and **single-node client/server** deployments. SQLite holds the relational data: tenants, databases, collections, record IDs, documents, metadata, and the write-ahead log entries. The embeddings themselves are stored in the HNSW index files alongside SQLite.

### The Storage Directory Layout

When you point a `PersistentClient` (or `chroma run`) at a path, Chroma builds:

```
chroma_data/
├── chroma.sqlite3              # all metadata + WAL
├── 1f2c.../                    # collection UUID directory (vector index)
│   ├── data_level0.bin         # HNSW node data
│   ├── header.bin              # index header
│   ├── length.bin              # vector lengths
│   └── link_lists.bin          # HNSW graph edges
└── 9a7b.../                    # another collection's index
    └── ...
```

- **`chroma.sqlite3`** — created immediately; contains everything except the raw vector index.
- **Per-collection UUID directories** — created when a collection receives data; hold the HNSW binary files.

### Instant Durability

Since v0.4.0, writes are flushed to disk immediately — there is **no `persist()` call**. A crash after a successful `add` will not lose that data because it is already written (via SQLite and the WAL).

### The Write-Ahead Log (WAL)

Chroma records mutations in a **write-ahead log** for durability and to batch index updates efficiently. Historically the WAL could grow large. In modern versions:

- The WAL is **pruned automatically** as data is committed into the index.
- After upgrading from an older version, run a **one-time vacuum** to compact and enable continuous pruning:

```bash
chroma utils vacuum --path ./chroma_data
```

Run vacuum only when no process is using the directory. It can dramatically shrink `chroma.sqlite3` on databases created before automatic pruning.

### Inspecting the SQLite File

The SQLite file is a standard database you can inspect (read-only) for debugging:

```bash
sqlite3 chroma_data/chroma.sqlite3 ".tables"
```

You will see internal tables (collections, segments, embeddings metadata, etc.). Do **not** modify it directly — always go through the Chroma client to keep SQLite and the index files consistent.

### Capacity Planning

| Component | Grows with |
|-----------|-----------|
| `chroma.sqlite3` | Number of records, document text size, metadata size, WAL |
| Index directories | Number of vectors × dimensionality × `max_neighbors` |
| RAM | Active collections' HNSW indexes loaded for queries |

Rules of thumb:

- Provision disk for both the SQLite file and index directories, plus headroom for the WAL.
- Provision RAM to hold the HNSW indexes of collections you actively query.
- Use SSDs for low-latency reads/writes.

### Concurrency Constraints

A persistent directory should be opened by a **single process**. Multiple processes writing the same SQLite file can hit lock contention and corruption risks. For concurrent access, run the **client/server** mode so one server owns the files.

### SQLite Version Requirements

Chroma requires a sufficiently recent SQLite. On systems with an old bundled SQLite you may see errors; the common fix is to install a newer SQLite binding:

```bash
pip install pysqlite3-binary
```

and shim it at import time per Chroma's documented workaround.

### Distributed / Cloud Storage

In distributed Chroma and Chroma Cloud, the picture differs: data is persisted to **object storage** (S3-style) with distributed caching for query performance, separating compute from storage. The single-node SQLite layout described here applies to local and self-hosted single-node servers.

### Key Takeaways

- Local Chroma persists metadata in **`chroma.sqlite3`** and vectors in **per-collection HNSW index directories**.
- Writes are durable **instantly**; the **WAL** is pruned automatically (run `chroma utils vacuum` after upgrades).
- Back up by copying the entire data directory; never edit `chroma.sqlite3` directly.
- One process per directory locally; use server mode for concurrency.
- Plan disk and RAM around record counts, vector dimensionality, and active indexes.
