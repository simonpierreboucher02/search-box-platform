# ScyllaDB
## 5. Consistency, Replication & Tablets

ScyllaDB is a **distributed, eventually-consistent** database with **tunable consistency** per query. This chapter explains replication strategies, consistency levels, the newer **tablets** distribution model, and the Raft-backed topology coordinator.

### Replication Strategy

Replication is configured at the **keyspace** level. Modern ScyllaDB uses `NetworkTopologyStrategy`, which places replicas with rack/DC awareness:

```cql
CREATE KEYSPACE store
  WITH replication = {
    'class': 'NetworkTopologyStrategy',
    'us-east': 3,     -- 3 replicas in us-east DC
    'eu-west': 3      -- 3 replicas in eu-west DC
  };
```

A **replication factor (RF)** of 3 means every partition is stored on 3 nodes. `NetworkTopologyStrategy` distributes those replicas across **different racks** so a rack failure does not lose a quorum.

### Tunable Consistency Levels

Each read and write specifies a **consistency level (CL)** — how many replicas must respond before the coordinator acknowledges the operation:

| CL            | Meaning                                              |
|---------------|------------------------------------------------------|
| `ONE`         | 1 replica responds                                   |
| `QUORUM`      | majority of all replicas (`RF/2 + 1`)               |
| `LOCAL_QUORUM`| majority within the local DC (avoids cross-DC latency)|
| `EACH_QUORUM` | quorum in *every* DC (writes only)                  |
| `ALL`         | every replica (no fault tolerance)                  |
| `LOCAL_ONE`   | 1 replica in the local DC                            |
| `ANY`         | write succeeds even via hinted handoff (writes only) |

```cql
-- In cqlsh, set the consistency level for subsequent statements
CONSISTENCY LOCAL_QUORUM;
SELECT * FROM store.orders WHERE user_id = 8d...;
```

### The Strong-Consistency Rule

To guarantee read-your-writes consistency:

```
R + W > RF
```

With **RF=3**, writing at `QUORUM` (W=2) and reading at `QUORUM` (R=2) gives `2 + 2 > 3` → strongly consistent reads. `LOCAL_QUORUM`/`LOCAL_QUORUM` is the most common production choice in multi-DC setups: strong within a DC, low latency, DC-failure tolerant.

### How Writes Achieve Durability and Convergence

ScyllaDB keeps replicas in sync with three background mechanisms:

- **Hinted handoff** — if a replica is briefly down, the coordinator stores a "hint" and replays it when the replica returns.
- **Read repair** — on reads, the coordinator compares replica responses and repairs stale ones.
- **Anti-entropy repair** — `nodetool repair` reconciles all replicas (Chapter 9).

Conflicts are resolved by **last-write-wins** using cell timestamps, so accurate clocks (NTP/chrony) are mandatory.

### Tablets: Dynamic Data Distribution

Historically, ScyllaDB (like Cassandra) used **vNodes**: each node statically owned token ranges on a fixed ring. Adding a node meant slow, all-at-once streaming and recalculation.

**Tablets** (default since **2025.1**, extended further in **2025.4**) replace this with dynamic distribution:

- A table is split into many small fragments called **tablets** (the smallest unit of replication and migration).
- Tablets are **independently and dynamically balanced** across nodes and shards based on size and load.
- The **load balancer** continuously migrates tablets to keep the cluster even.

### Why Tablets Matter

| Aspect            | vNodes (old)                  | Tablets (current)                       |
|-------------------|-------------------------------|-----------------------------------------|
| Distribution      | Static token ring             | Dynamic, size/load-based                |
| Adding capacity   | Slow full streaming           | Fast, incremental, parallel             |
| Small tables      | Spread across all nodes       | Placed on a subset of nodes             |
| Elasticity        | Limited                       | Add/remove nodes quickly                |
| Coordination      | Gossip-based                  | Raft-backed, strongly consistent        |

Tablets enable **near-instant elasticity** — you can bootstrap a new node and start serving traffic almost immediately, because only the tablets assigned to it stream in, in parallel. **ScyllaDB X Cloud** uses this for autoscaling.

### Enabling and Inspecting Tablets

```yaml
# scylla.yaml — new keyspaces use tablets by default
tablets_mode_for_new_keyspaces: enabled
```

```cql
-- Optionally set an initial tablet count for a keyspace
CREATE KEYSPACE store
  WITH replication = {'class': 'NetworkTopologyStrategy', 'replication_factor': 3}
  AND tablets = {'enabled': true, 'initial': 128};
```

```cql
-- Inspect tablet placement (system tables)
SELECT * FROM system.tablets;
```

```bash
# Watch the cluster rebalance after adding a node
nodetool status
```

As of **2025.4**, tablets support **materialized views, secondary indexes, CDC, and lightweight transactions**, and the **Alternator** (DynamoDB) API runs on tablets too.

### Raft and Strongly-Consistent Topology

Cluster **metadata** — schema changes, topology, tablet assignments, and Auth — is managed by the **Raft consensus protocol**. This eliminates the old race conditions from concurrent schema changes and makes topology operations safe and serialized. You can run multiple `ALTER TABLE` / node operations without manual coordination.

### Multi-DC Considerations

- Use **`LOCAL_QUORUM`** to keep latency-sensitive reads/writes within a DC.
- Replicate to remote DCs asynchronously; the local DC acknowledges first.
- Run repair regularly to keep DCs converged.

### Key Takeaways

- Replication is per-keyspace via **`NetworkTopologyStrategy`**; spread replicas across racks/DCs.
- **Consistency is tunable per query**; `R + W > RF` (e.g., `LOCAL_QUORUM` reads and writes at RF=3) gives strong consistency.
- **Hinted handoff, read repair, and anti-entropy repair** keep replicas converged; last-write-wins needs synced clocks.
- **Tablets** (default since 2025.1) provide dynamic, fast, elastic data distribution and, as of 2025.4, support MVs, SI, CDC, LWT, and Alternator.
- **Raft** provides strongly-consistent schema, topology, and tablet coordination.
