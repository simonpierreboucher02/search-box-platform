# Couchbase
## 2. Architecture: Memory-First, Multi-Dimensional Scaling & Services

Couchbase's architecture rests on three pillars: a **memory-first data engine**, **Multi-Dimensional Scaling (MDS)** that scales services independently, and a **shared-nothing, peer-to-peer cluster** with no single point of failure. Understanding these pillars is essential for designing performant, resilient deployments.

### Memory-First Data Engine

Every Data Service node runs an integrated **managed object cache** in front of persistent storage. Reads and writes hit RAM first; persistence to disk happens asynchronously.

**Write path:**
1. Client sends a write to the node owning the document's active **vBucket**.
2. The mutation is applied in the in-memory cache and acknowledged.
3. The mutation is queued to the **disk write queue** (persistence).
4. The mutation is queued to the **replication queue** (intra-cluster replicas via DCP).

**Read path:**
- If the document is **resident** in cache, it is returned at sub-millisecond latency.
- If it has been ejected (not resident), it is fetched from disk into cache, then returned.

Durability can be tightened per operation with **durability requirements**:

```python
from couchbase.durability import DurabilityLevel, ServerDurability
from couchbase.options import UpsertOptions

collection.upsert(
    "order_123",
    {"total": 42.0},
    UpsertOptions(durability=ServerDurability(DurabilityLevel.MAJORITY))
)
```

Durability levels: `NONE`, `MAJORITY`, `MAJORITY_AND_PERSIST_TO_ACTIVE`, `PERSIST_TO_MAJORITY`.

### vBuckets: How Data Is Distributed

Each bucket's keyspace is hashed into **1024 vBuckets** (virtual buckets / partitions). A CRC hash of the document key maps it to exactly one vBucket. The **cluster map** records which node holds the **active** copy of each vBucket and which nodes hold **replicas** (up to 3).

- Clients are **topology-aware**: the SDK caches the cluster map and connects directly to the node owning a key—no proxy hop.
- On rebalance or failover, vBuckets migrate between nodes and the cluster map updates; SDKs refresh automatically.

### Multi-Dimensional Scaling (MDS)

MDS lets you run each **Service** on a dedicated set of nodes and scale it **independently** of the others. This eliminates resource contention between, say, heavy queries and the data layer.

```
   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
   │  Data nodes  │   │  Query nodes │   │  Index nodes │
   │  (RAM-heavy) │   │  (CPU-heavy) │   │  (SSD-heavy) │
   └──────────────┘   └──────────────┘   └──────────────┘
        scale ↕             scale ↕            scale ↕
```

Benefits:
- **Right-size hardware per service** — RAM for Data, CPU for Query, fast SSD for Index.
- **Isolate workloads** — a runaway query node cannot starve the data layer.
- **Scale only what's hot** — add Query nodes during a reporting spike without touching Data.

### The Services

| Service | Role | Resource Profile | Default Port |
|---------|------|------------------|--------------|
| **Data (KV)** | Stores documents; managed cache; must exist on ≥1 node | RAM | 11210 |
| **Query** | Executes SQL++; stateless; no memory quota | CPU | 8093 |
| **Index (GSI)** | Global Secondary Indexes for the Query Service | SSD + RAM | 9102 |
| **Search (FTS)** | Full-text and search-vector indexes | CPU + RAM | 8094 |
| **Analytics** | Long-running joins/aggregations (columnar) | RAM + CPU | 8095 |
| **Eventing** | Runs JS functions on mutations/timers | CPU + RAM | 8096 |
| **Backup** | Schedules full/incremental backups | Disk | 8097 |

The Data Service is mandatory; all others are optional and independently deployable.

### Cluster Topology: Peer-to-Peer, Shared-Nothing

Couchbase clusters are **homogeneous and masterless**. There is no designated leader for data; every node is a peer. One node is elected the **orchestrator** for cluster-management tasks (rebalance coordination, failover decisions), but this role is not a data bottleneck and is automatically re-elected if the node fails.

### Rebalance

**Rebalance** redistributes vBuckets (and their replicas) across nodes when nodes are added or removed. It is online—the cluster stays available—and moves data in the background using **DCP (Database Change Protocol)** streams.

```bash
# Add a node then rebalance (CLI)
couchbase-cli server-add -c localhost:8091 \
  -u Administrator -p password \
  --server-add 10.0.0.5:8091 \
  --server-add-username Administrator \
  --server-add-password password \
  --services data,query,index

couchbase-cli rebalance -c localhost:8091 -u Administrator -p password
```

### High Availability: Replicas, Failover, Server Groups

- **Replicas** — each bucket can keep 1–3 replica copies of every vBucket on other nodes.
- **Auto-failover** — the orchestrator promotes a replica to active when a node is unreachable beyond a timeout.
- **Server Groups (rack/zone awareness)** — place replicas in a different group than their active so a rack/AZ loss never takes down both copies.

```bash
# Enable auto-failover with a 30s timeout
couchbase-cli setting-autofailover -c localhost:8091 \
  -u Administrator -p password \
  --enable-auto-failover 1 --auto-failover-timeout 30
```

### Storage Engines

- **Couchstore** — the classic per-vBucket storage engine.
- **Magma** — the high-density storage engine for very large datasets with low memory-to-data ratios; default for large buckets and recommended for big workloads.

### Key Takeaways

- Couchbase is **memory-first**: writes hit RAM and are acknowledged, then persisted and replicated asynchronously; durability is tunable per op.
- Data is partitioned into **1024 vBuckets**; **topology-aware SDKs** talk directly to the owning node.
- **MDS** scales Data, Query, Index, Search, Analytics, Eventing, and Backup **independently** on right-sized hardware.
- The cluster is **shared-nothing and peer-to-peer**; an auto-elected orchestrator handles management, not data.
- HA comes from **replicas (1–3)**, **auto-failover**, and **server-group** rack/zone awareness.
- **Magma** is the storage engine for large, dense datasets; **Couchstore** for smaller ones.
