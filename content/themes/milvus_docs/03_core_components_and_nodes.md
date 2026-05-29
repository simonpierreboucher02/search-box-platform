# Milvus
## 3. Core Components and Nodes

A distributed Milvus cluster is built from a handful of cooperating components. Understanding each one — what it does and how it scales — is essential for operating Milvus in production.

### The Proxy (Access Layer)

The **Proxy** is the **stateless gateway** and single entry point for all clients (SDKs, REST). It:

- **Validates** requests and enforces authentication/authorization (RBAC).
- **Routes** DML/DQL to the correct worker nodes.
- **Assigns timestamps** (via the coordinator) so writes and reads are ordered.
- **Reduces** partial search results from query nodes into the final response.

Multiple proxies sit behind a load balancer; scale proxies to handle more concurrent client connections.

### Coordinator Service (The Brain)

Coordinators schedule work and manage cluster state. Historically split into four roles, they were unified into a single **coordinator (mixcoord)** process in newer releases:

| Coordinator | Responsibility |
|-------------|----------------|
| **Root Coord** | Handles DDL/DCL (create/drop collection), global timestamp (TSO), metadata |
| **Data Coord** | Manages segment allocation, flushing, and compaction |
| **Query Coord** | Manages segment load/release, query node balancing, replicas |
| **Index Coord** | Schedules and tracks index-building jobs |

### Worker Nodes

Worker nodes are **stateless** and horizontally scalable. They do the actual work.

- **Query Node** — loads sealed segments and growing data into memory, executes ANN search and scalar queries within its local segments, and returns partial results. Scale these for read throughput.
- **Data Node** — consumes the insert/delete log stream, builds **growing segments**, flushes them to object storage as **sealed segments**, and runs **compaction**.
- **Index Node** — builds vector and scalar indexes asynchronously on sealed segments, writing index files to object storage.
- **Streaming Node** (2.6+) — owns the write path and WAL, processing streaming inserts/deletes and replacing the external message queue.

### Component Topology

```text
            Clients (PyMilvus / Java / Go / REST)
                          │
                    ┌─────▼─────┐
                    │   Proxy   │   (access layer, stateless)
                    └─────┬─────┘
        ┌─────────────────┼───────────────────┐
   ┌────▼─────┐     ┌─────▼─────┐        ┌─────▼─────┐
   │  Query   │     │   Data    │        │   Index   │   worker nodes
   │  Node(s) │     │  Node(s)  │        │  Node(s)  │
   └────┬─────┘     └─────┬─────┘        └─────┬─────┘
        └──────── Coordinator (brain) ─────────┘
                          │
        etcd (meta)  |  MinIO/S3 (data)  |  Pulsar/Kafka/Woodpecker (log)
```

### Checking Component Health

```bash
# In a Kubernetes deployment, list Milvus pods by role
kubectl get pods -n milvus -l app.kubernetes.io/instance=my-release

# Each component exposes Prometheus metrics on port 9091
curl http://<query-node-host>:9091/metrics | head
```

### Scaling Guidance

| Symptom | Scale this component |
|---------|----------------------|
| High query latency / QPS ceiling | Query nodes |
| Slow ingestion / flush backlog | Data nodes (or streaming nodes in 2.6) |
| Index build queue growing | Index nodes |
| Connection saturation | Proxies |

### Key Takeaways

- The proxy is the stateless front door; coordinators are the cluster brain.
- Query, data, index, and (2.6) streaming nodes are stateless workers you scale independently.
- All durable state lives in etcd, object storage, and the log broker.
- Match scaling to the bottleneck: query nodes for reads, data/index nodes for writes and indexing.
