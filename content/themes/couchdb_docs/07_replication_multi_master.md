# Apache CouchDB
## 7. Replication: Incremental, Multi-Master, and Filtered

Replication is CouchDB's signature feature. The **Couch Replication Protocol** copies changes from a **source** database to a **target** database **incrementally**, **resumably**, and in a way that supports **multi-master (master-master)** topologies and **offline-first** clients. This chapter explains how it works and how to operate it.

### 7.1 The Mental Model

Replication is fundamentally: *"read the source's `_changes` feed, and for every revision the target is missing, copy it over."* It is unidirectional by definition; **bidirectional sync** is simply two replications running in opposite directions. Key properties:

- **Incremental** — only changes since the last **checkpoint** are transferred.
- **Resumable** — interrupted replications restart from the last checkpoint, not the beginning.
- **Conflict-aware** — concurrent edits create conflicts that replicate deterministically and can be resolved later.
- **Topology-agnostic** — works server↔server, server↔mobile (PouchDB/Couchbase Lite), and across the internet.

### 7.2 One-Shot Replication

Trigger a replication by POSTing to `_replicate`:

```bash
curl -X POST http://admin:secret@127.0.0.1:5984/_replicate \
  -H 'Content-Type: application/json' \
  -d '{
    "source": "http://admin:secret@source-host:5984/mydb",
    "target": "http://admin:secret@target-host:5984/mydb"
  }'
# {"ok":true, "history":[...], "session_id":"...", "source_last_seq":"42-g1AAA..."}
```

This runs once and returns when complete. Add `"create_target": true` to auto-create the target database.

### 7.3 Continuous and Persistent Replication (`_replicator`)

For production, use the **`_replicator` database**: create a replication *document* and CouchDB manages it persistently, restarting it across reboots via the **scheduler**.

```bash
curl -X POST http://admin:secret@127.0.0.1:5984/_replicator \
  -H 'Content-Type: application/json' \
  -d '{
    "_id": "mydb-to-dr",
    "source": "http://admin:secret@primary:5984/mydb",
    "target": "http://admin:secret@dr:5984/mydb",
    "continuous": true,
    "create_target": true
  }'
```

CouchDB updates the document with a `_replication_state` (`triggered`, `running`, `completed`, `error`, `failed`) and timestamps. Monitor all jobs via the scheduler:

```bash
curl http://admin:secret@127.0.0.1:5984/_scheduler/jobs
curl http://admin:secret@127.0.0.1:5984/_scheduler/docs/_replicator/mydb-to-dr
```

To stop a replication, delete its document from `_replicator`.

### 7.4 The Protocol Step by Step

1. **Compare peers.** The replicator checks both databases exist and reads their `_local/<replication-id>` **checkpoint documents** (the Replication Log).
2. **Find a common checkpoint.** If a shared `recorded_seq` is found, replication resumes from there via `?since=<seq>`; otherwise it starts at `since=0`.
3. **Read the changes feed.** Pull the source `_changes` (in chunks; `feed=continuous` for continuous replication), collecting changed doc IDs and revisions.
4. **Find revs differences.** POST those IDs/revs to the target's **`_revs_diff`** endpoint, which replies with only the revisions the target is **missing**.
5. **Fetch and write.** GET the missing revisions from the source (`?open_revs=...`, with `revs=true` so the target can stitch the revision tree) and write them to the target via `_bulk_docs` with `new_edits=false` (preserving original `_rev` values).
6. **Checkpoint.** Periodically record progress to `_local` checkpoint docs on both ends, so an interruption resumes here.

`_revs_diff` is what keeps replication efficient: instead of resending everything, only genuinely missing revisions cross the wire.

### 7.5 Multi-Master and Conflict Handling

Because any node can accept writes, two replicas may independently update the same document. After replication, that document has **multiple conflicting leaf revisions**. CouchDB does **not** lose data — it stores all conflicting versions and **deterministically picks a winner** (highest revision number; ties broken by comparing the revision hash, identically on every node so all replicas agree).

Detect and resolve conflicts:

```bash
# Find documents with conflicts (via a view or the conflicts param)
curl 'http://admin:secret@127.0.0.1:5984/mydb/user:alice?conflicts=true'
```

```json
{
  "_id": "user:alice", "_rev": "3-winner...",
  "name": "Alice (node A)",
  "_conflicts": ["3-loser..."]
}
```

To resolve: read the winning and conflicting revisions, merge per your business rules, write the merged document, and **delete the losing revision(s)** by PUTting `_deleted:true` with their `_rev`. Resolution is an application responsibility — CouchDB only guarantees that every replica converges on the *same* (possibly conflicted) state.

> **Design tip:** model data to minimize conflicts (e.g., append-only event documents, or one document per logical owner). Don't treat the auto-chosen "winner" as semantically correct; surface and resolve conflicts explicitly.

### 7.6 Filtered Replication

You can replicate a **subset** of documents. Options:

**Server-side filter function** in a design document:

```json
{
  "_id": "_design/repl",
  "filters": {
    "shipped_only": "function(doc, req){ return doc.type === 'order' && doc.status === 'shipped'; }"
  }
}
```

```bash
curl -X POST http://admin:secret@127.0.0.1:5984/_replicator \
  -d '{
    "_id":"orders-shipped",
    "source":"http://admin:secret@a:5984/orders",
    "target":"http://admin:secret@b:5984/orders",
    "continuous": true,
    "filter":"repl/shipped_only"
  }'
```

**Other selectors:**

- **`selector`** — a **Mango selector** as the filter (faster than JS filters, evaluated natively): `"selector": {"type":"order","status":"shipped"}`.
- **`doc_ids`** — replicate only an explicit list of IDs.
- **`_design`** filter — replicate only design documents.

> Even when a filter rejects a document, its **sequence still counts toward the checkpoint**, so filtered replication remains correctly resumable and won't reprocess skipped changes.

### 7.7 Performance and Tuning

| Knob | Effect |
|---|---|
| `worker_processes` | Parallel replication workers (throughput). |
| `worker_batch_size` | Docs fetched per worker batch. |
| `http_connections` | Max simultaneous connections to the peer. |
| `connection_timeout` | Per-request timeout (ms). |
| `use_checkpoints` | Enable/disable checkpointing (keep **true** for resumability). |
| `checkpoint_interval` | How often progress is recorded. |

Set these per-replication in the `_replicator` document, or globally in the `[replicator]` config section.

### 7.8 Common Topologies

- **Hot standby / DR:** continuous replication primary → standby.
- **Multi-region active-active:** bidirectional replication between regions (conflict resolution required).
- **Hub-and-spoke / offline-first:** many mobile clients (PouchDB) sync to a central cluster, each filtered to its own user's data.
- **Aggregation:** many edge databases replicate read-only into a central reporting database.

### Key Takeaways

- Replication copies the source **`_changes`** to a target **incrementally** and **resumably** via **`_local` checkpoint** documents.
- **`_revs_diff`** ensures only **missing revisions** are transferred; writes use `_bulk_docs` with `new_edits=false`.
- Use **one-shot `_replicate`** for ad-hoc jobs and the **`_replicator` database + scheduler** (`_scheduler/jobs`) for persistent/continuous replication.
- **Multi-master** writes create **conflicts**; CouchDB keeps all versions, picks a **deterministic winner**, and leaves resolution to the application.
- **Filter** replication with JS `filters`, a Mango **`selector`** (faster), `doc_ids`, or design-doc filters; skipped docs still advance the checkpoint.
- Tune `worker_processes`, `worker_batch_size`, `http_connections`; keep **`use_checkpoints` true**.
