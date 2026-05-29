# Apache CouchDB
## 2. Architecture: B-tree, MVCC, and Append-Only Storage

CouchDB's reliability reputation comes directly from three intertwined design choices: an **append-only** on-disk format, **B+tree** indexes, and **Multi-Version Concurrency Control (MVCC)**. Understanding how they fit together explains nearly every behavior of the database, from crash safety to why you must run compaction.

### 2.1 The Erlang Foundation

CouchDB is implemented in **Erlang/OTP**, a runtime designed for fault-tolerant, massively concurrent telecom systems. Each HTTP request is handled by lightweight Erlang processes, and the supervisor tree restarts failed components ("let it crash"). This is why a CouchDB node tolerates partial failures gracefully and why per-request concurrency scales with available cores rather than OS threads.

### 2.2 Append-Only Storage

Every CouchDB database is a single file (per shard) that is **only ever appended to**. Updates never overwrite existing bytes:

```
[header][doc A v1][doc B v1][doc A v2][btree node][btree node][header]
   ^------------------ old data still present -----------------^   ^ new commit point
```

When a document changes, CouchDB writes the **new revision at the end of the file**, then writes new B-tree nodes (also at the end) leading to a new **root node**, and finally writes a fresh **file header** pointing at that root. The header is written twice (at the start and end of the file in older layouts; modern layout writes header blocks) and verified by checksum.

Consequences:

- **Crash safety.** If a write is interrupted, the last valid header still points at the previous consistent root. The half-written tail is simply ignored on next open. There is no fsck/repair step and no risk of partial corruption to committed data.
- **No in-place mutation.** Readers touching old nodes are never disturbed by writers, enabling lock-free MVCC.
- **File growth.** Because old data lingers, files grow over time and must be **compacted** to reclaim space (see 2.6).

### 2.3 The Power of B+Trees

CouchDB stores everything — the document index, the by-sequence index, and every view — in **B+trees** (specifically append-only B+trees). B+trees give:

- **O(log n)** lookups, inserts, and deletes.
- **Ordered range scans**, which is why view queries support `startkey`/`endkey` and why keys can be complex (arrays/objects) with a defined collation order.
- Shallow, wide nodes that keep disk seeks low.

Each database maintains two primary B-trees:

| B-tree | Key | Purpose |
|---|---|---|
| **by-id (DocID)** | document `_id` | Look up a document by its identifier. |
| **by-seq (sequence)** | monotonically increasing **update sequence** | Power the `_changes` feed and replication. |

Because the storage is append-only, **every update rewrites the path from the changed leaf up to the root** ("copy-on-write"). The new root is appended; old nodes remain until compaction.

### 2.4 The Update Sequence and the Changes Feed

Each write increments a per-shard **update sequence**. The by-seq B-tree is keyed by this sequence, so CouchDB can answer "what changed since sequence X?" with a single ordered range scan. This is the engine behind:

```bash
# Stream all changes since a known checkpoint
curl 'http://127.0.0.1:5984/mydb/_changes?since=0&include_docs=true'
```

```json
{
  "results": [
    {"seq":"3-g1AAAA...", "id":"user:alice", "changes":[{"rev":"2-abc..."}]},
    {"seq":"5-g1AAAA...", "id":"order:42",  "changes":[{"rev":"1-def..."}]}
  ],
  "last_seq": "5-g1AAAA...",
  "pending": 0
}
```

In a cluster, `seq` values are opaque encoded strings (they pack per-shard sequences), not plain integers. Treat them as tokens to pass back as `since`.

### 2.5 MVCC and Optimistic Concurrency

CouchDB uses **Multi-Version Concurrency Control**: readers and writers never block each other. A read sees a **consistent snapshot** corresponding to whatever root was current when the read began. Concurrent writers append new revisions without disturbing that snapshot.

Writes use **optimistic concurrency** keyed on `_rev`:

```bash
# 1. Read current revision
curl http://127.0.0.1:5984/mydb/user:alice
# {"_id":"user:alice","_rev":"2-abc...","name":"Alice"}

# 2. Update — must supply the current _rev
curl -X PUT http://127.0.0.1:5984/mydb/user:alice \
  -H 'Content-Type: application/json' \
  -d '{"_rev":"2-abc...","name":"Alice M."}'
# {"ok":true,"id":"user:alice","rev":"3-def..."}

# 3. Updating with a STALE _rev fails
curl -X PUT http://127.0.0.1:5984/mydb/user:alice \
  -H 'Content-Type: application/json' \
  -d '{"_rev":"2-abc...","name":"Stale write"}'
# HTTP 409 {"error":"conflict","reason":"Document update conflict."}
```

A **409 Conflict** means another writer won the race. The client must re-read, merge, and retry. There are **no locks** — this is intentional and what makes replication possible.

### 2.6 Revisions, Tombstones, and `_revs_limit`

The `_rev` is **not a version-control history you should rely on for data recovery**. It exists primarily for MVCC and conflict detection during replication. CouchDB keeps a bounded list of recent revision *identifiers* (the revision tree), controlled by **`_revs_limit`** (default **1000**):

```bash
# Inspect and set the revision limit
curl http://127.0.0.1:5984/mydb/_revs_limit          # -> 1000
curl -X PUT http://127.0.0.1:5984/mydb/_revs_limit -d '500'
```

Deletes create a **tombstone**: a small revision marking the document deleted (`"_deleted": true`). Tombstones must survive long enough to propagate via replication, then can be removed by purge/compaction.

### 2.7 Compaction

Because of append-only growth, you must reclaim space. **Database compaction** rewrites the file keeping only the latest revision of each document plus the bounded revision tree:

```bash
curl -X POST http://127.0.0.1:5984/mydb/_compact \
  -H 'Content-Type: application/json'
# {"ok":true}

# Views have their own index files; compact them too:
curl -X POST http://127.0.0.1:5984/mydb/_compact/mydesigndoc \
  -H 'Content-Type: application/json'
```

CouchDB can run compaction automatically via the **smoosh** subsystem and the `[compactions]` config; tune it for production (see file 10). Compaction is online — the database stays available throughout.

### 2.8 Pluggable Storage Engines

CouchDB 3.x exposes a **pluggable storage engine** interface (`features` includes `pluggable-storage-engines`). The default engine is the classic append-only B-tree ("couch"). This abstraction lets the project evolve the storage layer (a key motivation behind the long-running CouchDB 4.x / FoundationDB experiments) without changing the HTTP API.

### Key Takeaways

- CouchDB databases are **single append-only files**: updates are written at the end, never in place, giving **crash safety with no repair step**.
- All indexes are **append-only B+trees**, enabling ordered range scans and O(log n) access.
- Two core trees — **by-id** and **by-seq** — power document lookup and the **`_changes`** feed / replication.
- **MVCC** lets readers see a consistent snapshot while writers append; writes use **optimistic concurrency** on `_rev`, returning **409** on conflict.
- Append-only growth requires periodic **compaction**; revisions are bounded by **`_revs_limit`** and deletes leave **tombstones**.
- The storage layer is **pluggable**, with the classic B-tree engine as default.
