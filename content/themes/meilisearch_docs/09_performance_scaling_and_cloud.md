# Meilisearch
## 9. Performance, Scaling & Meilisearch Cloud

This chapter covers how to keep Meilisearch fast under load: indexing performance, search latency,
vertical and horizontal scaling, and the managed **Meilisearch Cloud** with **sharding and
replication**.

### Understanding the Two Workloads

Meilisearch has two distinct resource profiles:

- **Indexing** (writing documents / changing settings) is CPU- and memory-intensive and benefits
  from many cores and ample RAM. Modern Meilisearch (v1.12+) ships a rewritten indexer that is
  several times faster and more memory-efficient, with further large gains (~7x on big payloads) in
  recent releases.
- **Searching** is extremely fast (single-digit ms) thanks to memory-mapped LMDB indexes, and scales
  with **CPU cores** and **available page cache** (RAM).

### Indexing Performance

- **Batch documents** into large requests (tens of thousands per call) and prefer **NDJSON** for
  large/streamed imports.
- **Configure settings before** the initial bulk import where possible; changing
  `searchableAttributes`, `filterableAttributes`, or `rankingRules` triggers a reindex.
- Cap indexing memory with `--max-indexing-memory` to leave headroom for the OS page cache.
- Let Meilisearch **auto-batch** enqueued tasks — sending many small writes is less efficient than
  fewer large ones.

```bash
meilisearch \
  --master-key="aSampleMasterKey" \
  --max-indexing-memory="4 GiB" \
  --max-indexing-threads=8
```

### Search Performance

- The **query cache** (enabled by default) markedly reduces tail latency under sustained load.
- Keep `searchableAttributes` and `filterableAttributes` **minimal** — every extra one costs index
  size and indexing time.
- Add a **`searchCutoffMs`** so slow queries return partial results within a bound rather than
  hanging:

```bash
curl -X PATCH 'http://localhost:7700/indexes/movies/settings/search-cutoff-ms' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '150'
```

- Request only needed fields with `attributesToRetrieve` and keep `limit` reasonable.

### Right-Sizing: RAM and Disk

- Provision enough **RAM** so that the working set of the index fits in the OS page cache — this is
  the single biggest lever for low, stable latency.
- Ensure **disk space** of roughly 2–3x the raw dataset size to accommodate index structures and
  task processing headroom; SSD/NVMe storage is strongly recommended.

### Vertical Scaling

The simplest scaling path is a **bigger machine**: more CPU cores for concurrent queries and
indexing, and more RAM for the page cache. A single well-provisioned instance handles a large amount
of traffic and data.

### Horizontal Scaling: Sharding & Replication

When one instance can no longer meet latency or capacity targets, scale out:

- **Replication**: keep multiple **read replicas** with identical data for higher query throughput
  and high availability. Distribute search traffic across replicas behind a load balancer.
- **Sharding**: split a large index across multiple **shard nodes**, each holding a portion of the
  data. A search **fans out** to all shards; each searches its slice in parallel, and a leader node
  **merges and ranks** the partial results (federated search). Latency impact is minimal because the
  shards work concurrently.

Modern Meilisearch supports **adding shards dynamically** as data and traffic grow, so you scale
horizontally without re-architecting.

```
                    ┌──────────────┐
   search ────────► │  leader node │ ── merge & rank ──► results
                    └──────┬───────┘
            fan out  ┌─────┼─────┐
                     ▼     ▼     ▼
                  shard1 shard2 shard3   (each searches its slice in parallel)
```

### Federated / Multi-Search

The **multi-search** endpoint runs several queries (across one or many indexes) in a single request,
and **federated search** merges them into one ranked list — useful for cross-index search and the
underlying mechanism for sharded queries.

```bash
curl -X POST 'http://localhost:7700/multi-search' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer aSampleMasterKey' \
  --data-binary '{
    "federation": {},
    "queries": [
      { "indexUid": "movies", "q": "batman" },
      { "indexUid": "series", "q": "batman" }
    ]
  }'
```

### Meilisearch Cloud

**Meilisearch Cloud** is the managed offering that removes operational burden:

- One-click **provisioning** and region selection.
- Built-in **sharding and replication** — scale horizontally and stay available during updates while
  serving users from the nearest node.
- Automatic **backups/snapshots** and version upgrades.
- An **Infrastructure tab** to monitor CPU, memory, and storage usage live, with suggested
  optimizations (config/data-model tips first, then scaling guidance) and resource alerts.
- **Resource-based pricing** so cost tracks actual usage rather than fixed tiers.

The Cloud API is identical to self-hosted, so you can develop locally and deploy to Cloud unchanged.

### Backups: Snapshots vs. Dumps

- **Snapshots** are fast, exact copies of the database for **disaster recovery** (same version).
- **Dumps** are portable exports of documents and settings used for **migrations and version
  upgrades** (reimported to rebuild indexes).

```bash
# Trigger a dump (asynchronous task)
curl -X POST 'http://localhost:7700/dumps' \
  -H 'Authorization: Bearer aSampleMasterKey'
```

### Monitoring

- Poll `GET /health` for liveness and `GET /stats` for index sizes and document counts.
- Watch the **task queue** (`GET /tasks`) for backlog and failures.
- On Cloud, use the Infrastructure dashboard and alerts; self-hosted, scrape metrics/logs into your
  observability stack.

### Key Takeaways

- Separate the two workloads: **indexing** is CPU/RAM-heavy; **searching** is fast and scales with
  cores and page cache.
- Optimize indexing with **large batches/NDJSON**, settings-before-import, and memory caps; optimize
  search with the **query cache**, **`searchCutoffMs`**, and minimal attributes.
- Scale **vertically** first; then **horizontally** via **replication** (throughput/HA) and
  **sharding** (large datasets), with **dynamic shard addition** and **federated** fan-out search.
- **Meilisearch Cloud** provides managed sharding/replication, monitoring, backups, and
  resource-based pricing with an API identical to self-hosted.
- Use **dumps** for migrations/upgrades and **snapshots** for fast disaster recovery.
