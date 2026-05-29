# OpenSearch
## 2. Architecture and Cluster Concepts

OpenSearch is a **distributed system** designed to scale horizontally and tolerate failures. Understanding how clusters, nodes, shards, and replicas fit together is essential for designing a reliable deployment.

### Cluster and Nodes

A **cluster** is a collection of one or more **nodes** (running OpenSearch processes) that share the same `cluster.name` and cooperate to store data and serve requests. Each node holds part of the data and participates in indexing and search.

When a node starts, it discovers and joins peers through the **discovery** mechanism, then the cluster elects a **cluster manager** (formerly "master") node.

### Node Roles

A node can take on one or more roles, configured in `opensearch.yml` via `node.roles`:

| Role | Responsibility |
|------|----------------|
| **cluster_manager** | Manages cluster state: creating/deleting indices, tracking nodes, deciding shard placement. Lightweight but critical. |
| **data** | Stores shards; performs indexing, search, and aggregation work. |
| **ingest** | Runs ingest pipelines that pre-process documents before indexing. |
| **coordinating** (no role) | Routes requests, scatters to shards, gathers/merges results. Every node does this. |
| **ml** | Runs ML Commons workloads (model inference, training). |
| **remote_cluster_client** | Connects to remote clusters for cross-cluster search/replication. |
| **search** | Dedicated search role for searchable snapshots / workload separation. |
| **warm** | Tiered storage node for the searchable-snapshot warm tier. |

```yaml
# opensearch.yml — a dedicated cluster-manager node
node.name: cm-node-1
node.roles: [ cluster_manager ]
```

```yaml
# A dedicated data node
node.name: data-node-1
node.roles: [ data, ingest ]
```

### Cluster Manager Election and Quorum

To avoid **split-brain**, OpenSearch uses a quorum-based election. With a dedicated set of cluster-manager-eligible nodes, you should run an **odd number** (3, 5, 7). A quorum of `(N/2) + 1` manager-eligible nodes must be available to elect a manager and make cluster-state changes.

```yaml
cluster.name: opensearch-prod
discovery.seed_hosts: ["cm-1", "cm-2", "cm-3"]
cluster.initial_cluster_manager_nodes: ["cm-1", "cm-2", "cm-3"]
```

### Indices, Shards, and Replicas

An **index** is split into **shards**. Each shard is a self-contained **Lucene index** that can live on any data node, enabling horizontal scaling.

- **Primary shards** — hold the authoritative copy of the data. Each document lives in exactly one primary shard, chosen by `hash(routing) % number_of_primaries`.
- **Replica shards** — copies of primaries that provide **fault tolerance** and increase **read throughput**.

A primary and its replica are **never placed on the same node**. To support `n` replicas you need at least `n + 1` nodes.

```json
PUT /logs-2026
{
  "settings": {
    "index.number_of_shards": 3,
    "index.number_of_replicas": 1
  }
}
```

This index has 3 primaries + 3 replicas = 6 shards, spread across at least 2 nodes.

> **Shard sizing rule of thumb:** keep shard size between **10–50 GB**. Too many tiny shards waste heap and overhead; too few huge shards limit parallelism and slow recovery.

`number_of_shards` is **fixed at index creation** (you must reindex or use the `_split`/`_shrink` APIs to change it). `number_of_replicas` can be changed dynamically:

```json
PUT /logs-2026/_settings
{ "index.number_of_replicas": 2 }
```

### Cluster State and Health

The **cluster state** is metadata (indices, mappings, shard locations, settings) maintained by the cluster manager and replicated to all nodes. Cluster health is reported as a color:

| Color | Meaning |
|-------|---------|
| **green** | All primary and replica shards allocated |
| **yellow** | All primaries allocated, some replicas unallocated |
| **red** | At least one primary shard unallocated (data unavailable) |

```bash
GET /_cluster/health
GET /_cat/nodes?v
GET /_cat/shards?v
GET /_cat/allocation?v
```

### How a Search Request Flows

1. The client sends a request to any node — that node becomes the **coordinating node**.
2. The coordinating node identifies which shards hold the index and runs the **query phase**, scattering the query to one copy (primary or replica) of each shard.
3. Each shard returns its top matching doc IDs and scores.
4. The coordinating node merges and sorts, then runs the **fetch phase** to retrieve the actual documents.
5. Results are returned to the client.

This **scatter-gather** model means search throughput scales with the number of shards and replicas.

### Segments and the Lucene Layer

Within each shard, data is stored in immutable **segments**. New documents go into a buffer, are written to a new segment on **refresh** (default every 1s, making them searchable), and are eventually combined by **merges**. The **translog** (transaction log) provides durability between flushes. Fewer, larger segments mean faster search; merging is managed automatically.

### Cross-Cluster Replication and Search

- **Cross-cluster replication (CCR):** continuously replicate indices from a leader cluster to follower clusters for disaster recovery or geo-distribution.
- **Cross-cluster search (CCS):** query multiple remote clusters from one coordinating cluster.

### Key Takeaways

- A cluster is nodes sharing a name; an elected cluster manager owns cluster-state changes via quorum (run an odd number of manager-eligible nodes).
- Indices are partitioned into primary shards (fixed at creation) and replica shards (dynamic), and a primary/replica pair never share a node.
- Keep shards in the 10–50 GB range and use node roles to separate manager, data, ingest, and ML workloads.
- Cluster health (green/yellow/red) reflects shard allocation; `_cat` and `_cluster/health` APIs are your first diagnostics.
- Search uses a scatter-gather query+fetch flow; Lucene segments, refresh, merge, and translog underpin durability and performance.
