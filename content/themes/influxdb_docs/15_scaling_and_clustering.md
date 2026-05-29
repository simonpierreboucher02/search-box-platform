# InfluxDB
## 15. Scaling and Clustering

### Scaling Options Across Products

| Product | Scaling model |
|---------|---------------|
| InfluxDB 3 Core | **Single node** (vertical scaling only) |
| InfluxDB 3 Enterprise | **Multi-node** clusters with role separation |
| InfluxDB Cloud Serverless | Fully managed, auto-scaled (shared) |
| InfluxDB Cloud Dedicated | Managed, dedicated cluster |
| InfluxDB Clustered | Self-managed Kubernetes cluster (enterprise on-prem cloud architecture) |

**InfluxDB 3 Core is single-node by design.** For horizontal scale and high availability, use **InfluxDB 3 Enterprise** or a Cloud product.

### Compute/Storage Separation Enables Scale

Because InfluxDB 3 persists data as **Parquet in shared object storage**, compute can scale independently of data. Multiple query nodes can read the same Parquet files, and ingest/compaction can scale separately. This decoupling is the foundation of v3 horizontal scaling.

### Enterprise Node Modes

InfluxDB 3 Enterprise lets each node run in one or more **modes**, so you scale workloads independently:

| Mode | Responsibility |
|------|----------------|
| **ingest** | Handle incoming writes without read contention |
| **query** | Serve reads, optimized for query latency |
| **compact** | Run compaction to optimize stored Parquet |
| **process** | Run Processing Engine plugins/triggers |

A single node can combine modes (e.g., `ingest,query`), or you can dedicate nodes to one mode each.

### Reference Cluster Topologies

InfluxData documents three canonical Enterprise topologies:

**1. High Availability (2+ nodes)** — basic HA. Both nodes read and write; one also runs compaction.

```bash
# Node A and Node B share cluster-id and object-store bucket
influxdb3 serve --node-id nodeA --mode ingest,query,compact \
  --cluster-id prod --object-store s3 --bucket influx-prod ...

influxdb3 serve --node-id nodeB --mode ingest,query \
  --cluster-id prod --object-store s3 --bucket influx-prod ...
```

**2. Dedicated Compactor (3+ nodes)** — isolate compaction on its own node so it never contends with ingest/query.

**3. Workload Isolation (5+ nodes)** — fully separate ingest, query, and compaction nodes for predictable performance at scale.

### The Single-Compactor Constraint

An important rule: **only one node in the cluster may run in `compact` mode** at a time. This avoids two compactors racing on the same partitions. Scale the compactor **vertically** (more CPU/RAM on that one node) to handle heavier compaction loads.

### Shared Cluster Identity

Nodes join a cluster by sharing:

- The same **`--cluster-id`**
- The same **object store / `--bucket`**
- A common **catalog**

This shared state lets any query node read data written by any ingest node, with the catalog coordinating which Parquet files exist.

### Horizontal Scaling Patterns

- **Scale ingest:** add more `ingest` nodes behind a load balancer to absorb higher write rates.
- **Scale query:** add more `query` nodes to serve more concurrent reads / dashboards.
- **Scale compaction:** vertically scale the single compactor node.
- **Scale storage:** object storage scales on its own — add no nodes, just retain more.

### Cloud Dedicated and Clustered

For teams that don't want to operate clusters:

- **Cloud Dedicated** — InfluxData runs a single-tenant v3 cluster for you in the cloud.
- **Clustered** — you run the v3 cluster architecture yourself on **Kubernetes**, with the same ingester/querier/compactor/catalog components, typically backed by S3-compatible storage and a Postgres-backed catalog.

### Managed Cloud (Timestream for InfluxDB)

AWS offers **Amazon Timestream for InfluxDB**, a managed InfluxDB service. In 2026 it supports creating **InfluxDB 3 clusters**, providing managed multi-node deployments without self-operation.

### Capacity Planning

- Size **ingest** nodes by peak write throughput and the Arrow buffer footprint.
- Size **query** nodes by concurrency and query complexity (CPU-bound, vectorized).
- Size the **compactor** by daily data volume and file counts.
- Ensure the **object store** and network can sustain compaction reads/writes plus query reads.

### Key Takeaways

- **Core is single-node**; horizontal scale and HA require **Enterprise** or a **Cloud** product.
- v3's **compute/storage separation** (Parquet in object storage) is what makes horizontal scaling possible.
- Enterprise nodes run in **ingest/query/compact/process** modes; scale each workload independently.
- Only **one compactor** is allowed per cluster — scale it vertically; nodes join via shared **cluster-id**, **object store**, and **catalog**.
