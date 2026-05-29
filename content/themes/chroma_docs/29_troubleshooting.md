# Chroma
## 29. Troubleshooting

Even a developer-friendly database produces errors. This topic catalogs the most common Chroma problems and their fixes, organized by category, so you can diagnose issues quickly.

### Installation and SQLite Issues

**Symptom:** `RuntimeError: Your system has an unsupported version of sqlite3.`

**Cause:** Chroma needs a recent SQLite; some OS/Python builds ship an old one.

**Fix:** Install a newer SQLite binding and shim it before importing chromadb:

```bash
pip install pysqlite3-binary
```

```python
__import__("pysqlite3")
import sys
sys.modules["sqlite3"] = sys.modules.pop("pysqlite3")
import chromadb   # now uses the newer SQLite
```

### Dimension Mismatch

**Symptom:** `Embedding dimension X does not match collection dimensionality Y`.

**Cause:** Adding/querying vectors of a different size than the collection was created with, or switching embedding models mid-collection.

**Fix:** Use one embedding model per collection. To change models, create a **new** collection and re-ingest. Ensure `query_embeddings` match the collection dimension.

### Batch Size Exceeded

**Symptom:** `Cannot submit more than 5,461 embeddings at once.`

**Cause:** A single `add`/`upsert`/`update`/`delete` exceeded the SQLite-derived `max_batch_size`.

**Fix:** Chunk the operation below `client.get_max_batch_size()`:

```python
for i in range(0, len(ids), 5000):
    collection.add(ids=ids[i:i+5000], documents=docs[i:i+5000])
```

### Empty or Wrong Query Results

**Possible causes and fixes:**

- **Wrong distance space.** Default is `l2`; for text embeddings recreate with `metadata={"hnsw:space": "cosine"}`.
- **Over-restrictive filters.** A strict `where`/`where_document` removed all neighbors — relax filters or raise `n_results`.
- **Embedding function mismatch.** Query embedded with a different model than the data. Ensure `get_collection` resolves the same embedding function.
- **Empty collection.** Check `collection.count()`.

### Duplicate IDs / Data Not Updating

**Symptom:** Re-adding records does not change them; warnings about existing IDs.

**Cause:** `add` skips existing IDs.

**Fix:** Use `upsert` to overwrite, with stable deterministic IDs.

### Connection Errors (Client/Server)

**Symptom:** `Could not connect to a Chroma server` / timeouts.

**Checklist:**

```python
client = chromadb.HttpClient(host="localhost", port=8000)
print(client.heartbeat())   # should return a number
```

- Server actually running? (`chroma run ...` / container up)
- Correct `host`/`port`/`ssl`?
- Firewall/security group allows the port?
- Behind a proxy — is the path/timeout correct?

### Authentication Failures

**Symptom:** `401 Unauthorized`.

**Fix:** Ensure the client sends the matching header:

```python
client = chromadb.HttpClient(
    host="...", port=443, ssl=True,
    headers={"Authorization": "Bearer <token>"},
)
```

Verify server env (`CHROMA_SERVER_AUTHN_PROVIDER`, `CHROMA_SERVER_AUTHN_CREDENTIALS`) matches the token/header (including any `CHROMA_AUTH_TOKEN_TRANSPORT_HEADER`).

### SQLite Database Locked

**Symptom:** `database is locked`.

**Cause:** Multiple processes opening the same `PersistentClient` directory.

**Fix:** Use exactly one process per directory, or switch to **client/server** mode so a single server owns the files.

### Database Growing Too Large / Slow After Upgrade

**Fix:** Run a one-time vacuum to compact and enable WAL pruning:

```bash
chroma utils vacuum --path ./chroma_data
```

### High Memory Usage / OOM

**Cause:** HNSW index too large for host RAM.

**Fixes:** Add RAM; use smaller-dimension embeddings; split into multiple collections so only active ones are hot; move to Chroma Cloud / distributed.

### Collection Not Found

**Symptom:** `Collection X does not exist.`

**Fix:** Use `get_or_create_collection`, verify the **tenant/database** scope matches where it was created, and check the exact name.

### Diagnostic Snippet

```python
import chromadb
client = chromadb.PersistentClient(path="./chroma_data")
print("version:", client.get_version())
print("collections:", [c.name for c in client.list_collections()])
col = client.get_or_create_collection("kb")
print("count:", col.count())
print("sample:", col.peek(limit=2))
print("max_batch:", client.get_max_batch_size())
```

### Where to Get Help

- Official docs and the community **Chroma Cookbook** for recipes and FAQs.
- The GitHub repository issues/releases for known bugs and migration notes.
- Check your installed version (`chromadb.__version__`) against the latest release.

### Key Takeaways

- Most issues fall into: **SQLite version**, **dimension mismatch**, **batch size**, **filter/space misconfig**, **duplicate IDs**, **connection/auth**, **locking**, and **memory**.
- Fixes: shim newer SQLite, one model per collection, chunk below `max_batch_size`, use `cosine` + `upsert`, run one process per dir, set matching auth headers, and size RAM.
- Use the **diagnostic snippet** (version, collections, count, peek, max_batch) to triage fast, and run **vacuum** after upgrades.
