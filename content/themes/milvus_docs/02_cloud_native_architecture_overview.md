# Milvus
## 2. Cloud-Native Architecture Overview

Milvus is designed as a **cloud-native, distributed system** following the principle of **disaggregated storage and compute**. This separation is the architectural foundation that lets Milvus scale each functional layer independently and elastically.

### The Four Layers

Milvus organizes its components into four logical layers:

| Layer | Responsibility | Components |
|-------|----------------|-----------|
| **Access Layer** | Client entry point, request routing, result aggregation | Proxy |
| **Coordinator Service** | Cluster brain: scheduling, load balancing, metadata | Root/Data/Query coordinators (or a unified coord/mixcoord) |
| **Worker Nodes** | Stateless execution of tasks | Query Node, Data Node, Index Node, Streaming Node |
| **Storage** | Durable persistence and message streaming | Meta store (etcd), Object storage (MinIO/S3), Log broker (Pulsar/Kafka/Woodpecker) |

### Separation of Storage and Compute

In Milvus, **nodes are stateless**: they hold no durable data of their own. All persistent state lives in the storage layer:

- **Metadata** (schemas, segment locations, timestamps) → **etcd**
- **Vector/scalar data and index files** → **object storage** (MinIO, AWS S3, GCS, Azure Blob)
- **Insert/delete logs (WAL)** → a **log broker** (Pulsar, Kafka, or the built-in Woodpecker in 2.6)

Because compute is decoupled from data, you can:

- Scale **query nodes** for read-heavy workloads without touching ingestion.
- Scale **data/index nodes** for write- or index-heavy workloads independently.
- Restart or replace any node without data loss — it simply reloads from storage.

### Log as Data: The Streaming Backbone

Milvus follows a **"log as data"** philosophy borrowed from modern stream processing. Instead of maintaining a physical write-ahead log on each node, Milvus treats the **log broker** as the system of record for recent mutations. Inserts and deletes are first appended to log streams; worker nodes subscribe to those streams and materialize data into segments. This makes the system durable, replayable, and naturally suited to real-time ingestion.

### Massively Parallel Processing (MPP)

Search execution uses an **MPP** model. The **proxy** fans a query out to all relevant **query nodes**; each node searches its locally loaded **segments** in parallel; partial top-*k* results flow back to the proxy, which **reduces** (merges and re-ranks) them into a final answer.

```text
        ┌─────────┐
client →│  Proxy  │── fan-out ──┬──→ Query Node 1 (segments A,B)
        └─────────┘             ├──→ Query Node 2 (segments C,D)
             ▲                   └──→ Query Node 3 (segments E,F)
             └──── reduce ◀──────────── partial top-k
```

### Architectural Evolution in 2.x

- **2.0–2.3** used separate root/data/query/index coordinators plus a mandatory Pulsar/Kafka broker.
- **2.4+** introduced GPU indexing, multi-vector and sparse-vector support.
- **2.5** consolidated coordinators into a single process for simpler operations and added native full-text search.
- **2.6** added the **Streaming Node** and the diskless **Woodpecker WAL**, allowing deployments that no longer require an external message queue, plus **tiered storage** for cost-efficient cold data.

### Benefits of the Design

- **Elasticity** — independent horizontal scaling per layer.
- **Resilience** — stateless nodes recover by reloading from durable storage.
- **Multi-tenancy** — partitions, partition keys, and RBAC isolate workloads.
- **Cloud portability** — runs on any Kubernetes with S3-compatible storage.

### Key Takeaways

- Milvus separates storage from compute; worker nodes are stateless.
- Four layers: access (proxy), coordinator, worker nodes, storage.
- The log broker is the durable system of record ("log as data").
- Search uses MPP fan-out/reduce across query nodes.
- The architecture has steadily simplified, culminating in 2.6's message-queue-free Woodpecker WAL.
