# Typesense
## 2. Architecture & High Availability

Understanding how Typesense is built internally clarifies why it is fast, how it stays consistent, and how to deploy it reliably. This chapter covers the single-node architecture, the in-memory index, durability, and the **Raft-based** high-availability cluster model.

### Single-Node Architecture

A Typesense server is one statically-linked C++ binary. Internally it consists of:

- **HTTP server** — handles REST requests; built on an event-driven I/O loop.
- **In-memory index** — the searchable data structures (inverted index for text, HNSW graph for vectors, sorted structures for numeric/sort fields) live entirely in RAM. This is the primary reason for sub-50ms query latency.
- **Write-Ahead Log (WAL) + on-disk store** — Typesense persists writes to disk (RocksDB-backed) in the `--data-dir`, so the in-memory index can be rebuilt on restart. RAM holds the index; disk holds the durable record.
- **Search queue** — incoming writes are applied to the index asynchronously through an internal queue, decoupling ingestion throughput from query serving.

```
        ┌─────────────────────────────────────────┐
        │             Typesense node               │
        │  HTTP API  ──►  Search Queue  ──► Index   │
        │     │                              (RAM)  │
        │     ▼                                ▲    │
        │  WAL / RocksDB (disk, --data-dir) ───┘    │
        └─────────────────────────────────────────┘
```

**Memory sizing rule of thumb:** since the entire index is in RAM, provision RAM at roughly 2–3× the size of your raw data, depending on field count, faceting, and vector dimensions. Vector indexes (HNSW) are especially memory-hungry.

### Durability

- Writes are committed to the on-disk WAL/store before being acknowledged at the consistency level the cluster requires.
- On restart, Typesense replays its persisted state to rebuild the in-memory index.
- Take snapshots for backup using the snapshot endpoint:

```bash
curl http://localhost:8108/operations/snapshot?snapshot_path=/tmp/ts-snapshot \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}" -X POST
```

### High Availability with Raft

In cluster mode, Typesense uses the **Raft consensus algorithm** to replicate data and elect a leader. Crucially, this is **built in** — no external coordination service is required.

Key properties:

- The full dataset is **replicated to every node** automatically and continuously.
- Raft requires a **quorum (majority)** to commit writes. Therefore cluster sizes are **odd numbers**:
  - **3 nodes** tolerate the failure of **1 node**.
  - **5 nodes** tolerate the failure of **2 nodes** (at the cost of slightly higher write latency).
- **Reads** can be served by any node that receives them.
- **Writes** sent to any node are automatically forwarded to the **leader** internally, then replicated.

```
   client read ─► any node (served locally)
   client write ─► any node ─► forwarded to LEADER ─► replicated to followers (quorum ack)
```

### Configuring a Cluster

Cluster membership is declared in a `nodes` file referenced by `--nodes`. Each line lists `peering_address:peering_port:api_port`.

```text
# /etc/typesense/nodes
192.168.1.10:8107:8108
192.168.1.11:8107:8108
192.168.1.12:8107:8108
```

Start each node pointing at the same nodes file with its own `--peering-address`:

```bash
typesense-server \
  --data-dir=/var/lib/typesense \
  --api-key=${TYPESENSE_API_KEY} \
  --api-port=8108 \
  --peering-port=8107 \
  --peering-address=192.168.1.10 \
  --nodes=/etc/typesense/nodes
```

`8107` is the internal Raft/peering port (node-to-node); `8108` is the client-facing API port. Open `8107` only between nodes, never publicly.

### Client Configuration for HA

Point your SDK at all nodes. The client load-balances reads and retries on failover.

```javascript
const client = new Typesense.Client({
  nodes: [
    { host: 'node1.example.com', port: 443, protocol: 'https' },
    { host: 'node2.example.com', port: 443, protocol: 'https' },
    { host: 'node3.example.com', port: 443, protocol: 'https' },
  ],
  apiKey: process.env.TYPESENSE_API_KEY,
  numRetries: 3,
  connectionTimeoutSeconds: 2,
});
```

### Multi-Region / Search Delivery Network

For globally distributed read latency, Typesense Cloud offers a Search Delivery Network (SDN): a geo-distributed set of nodes where reads are served from the closest region while writes flow to the cluster. Self-hosted equivalents place read replicas near users.

### Failure Scenarios

| Scenario | Behavior |
|----------|----------|
| Leader fails | Remaining nodes elect a new leader (Raft election); brief write pause |
| Follower fails (quorum intact) | Cluster keeps serving reads & writes; failed node re-syncs on return |
| Quorum lost (e.g., 2 of 3 down) | Cluster becomes read-only / unavailable for writes until quorum returns |
| Network partition | Minority side cannot commit writes; majority side continues |

### Cluster Health & Status

```bash
# Cluster-wide health
curl http://localhost:8108/health

# Per-node status: leader/follower, committed index, queued writes
curl http://localhost:8108/stats.json \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"

# Debug: shows this node's state (e.g., "state":"LEADER")
curl http://localhost:8108/debug \
  -H "X-TYPESENSE-API-KEY: ${TYPESENSE_API_KEY}"
```

### Key Takeaways

- Each node keeps the **entire index in RAM**; disk (WAL/RocksDB in `--data-dir`) provides durability and restart recovery.
- High availability uses the **Raft consensus algorithm built into the binary** — no ZooKeeper/etcd.
- Run an **odd number** of nodes: **3 tolerates 1 failure, 5 tolerates 2**; the full dataset is replicated to every node.
- **Reads** are served by any node; **writes** are forwarded to the **leader** and replicated to a quorum.
- Configure clusters with a shared **nodes file**; `8107` is the internal peering port, `8108` the client API port.
- Point SDK clients at **all nodes** with retries so failover is transparent; losing quorum makes the cluster write-unavailable.
