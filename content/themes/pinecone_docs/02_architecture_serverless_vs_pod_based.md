# Pinecone
## 2. Architecture: Serverless vs Pod-Based

Pinecone offers two index architectures. **Serverless** is the modern, default architecture introduced to decouple storage from compute and remove capacity planning. **Pod-based** is the legacy architecture where you sized and paid for fixed compute units. Understanding both clarifies why serverless is recommended for all new workloads.

### The Serverless Architecture

Serverless indexes are built on a foundational idea: **separation of storage, reads, and writes**. Vectors are persisted in cheap, durable, distributed **object storage** (e.g. cloud blob storage). Compute is **ephemeral**: relevant portions of an index are paged on demand into compute nodes only when needed to serve a query or write.

```
            +---------------------------+
            |   Object Storage (blobs)  |  <- durable, cheap, virtually unlimited
            |   immutable "slabs"       |
            +-------------+-------------+
                          |
        page-in on demand |
                          v
   +----------+    +----------+    +----------+
   | Write    |    | Index    |    | Read     |
   | nodes    |    | builders |    | nodes    |
   +----------+    +----------+    +----------+
   (ingest)        (build geometric  (serve queries)
                    partitions)
```

#### Slabs and Geometric Partitions

For each namespace, records are organized into immutable files called **slabs**. Slabs are indexed for query performance and stored in object storage. **Index builders** cluster vectors into geometric partitions *within* a namespace. At query time, the read path narrows the search to the relevant partitions and namespaces, dramatically reducing the work per query and keeping latency low even at billions of vectors.

#### Benefits

- **No capacity planning.** No pods, replicas, or shards to size up front.
- **Cost efficiency.** You pay for storage, reads (read units), and writes (write units) — not idle compute.
- **Independent scaling.** Reads, writes, and storage scale separately.
- **Massive multitenancy.** Each namespace is stored separately, enabling huge numbers of namespaces per index with physical isolation.

#### Dedicated Read Nodes (optional)

For latency-sensitive or high-throughput query workloads, serverless indexes can be backed by **dedicated read nodes**, which provide consistent, provisioned read capacity and are not subject to read-unit rate limits for query/fetch/list.

### The Pod-Based Architecture (Legacy)

In the pod-based model you choose a **pod type** and **pod size**, and you scale by adding **replicas** (for throughput/availability) and **pods/shards** (for capacity). Compute runs continuously, so you pay whether or not the index is queried.

| Pod type | Optimized for |
|----------|---------------|
| `s1` | Storage (large datasets, lower QPS) |
| `p1` | Balanced performance |
| `p2` | High throughput / low latency |

Pod-based indexes expose **`index_fullness`**, a metric used to decide when to scale up or down. Capacity management was a continuous operational responsibility.

### Side-by-Side Comparison

| Dimension | Serverless | Pod-Based (legacy) |
|-----------|-----------|--------------------|
| Capacity planning | None | Choose pod type/size/replicas |
| Billing | Storage + read units + write units | Per-pod-hour, always on |
| Scaling | Automatic | Manual (add pods/replicas) |
| Storage/compute | Decoupled | Coupled |
| Multitenancy | Millions of namespaces | Limited |
| Status (2026) | Default, actively developed | Legacy, maintained |

### Creating Each Type

```python
from pinecone import Pinecone, ServerlessSpec, PodSpec

pc = Pinecone(api_key="YOUR_API_KEY")

# Serverless (recommended)
pc.create_index(
    name="serverless-index",
    dimension=1536,
    metric="cosine",
    spec=ServerlessSpec(cloud="aws", region="us-east-1"),
)

# Pod-based (legacy)
pc.create_index(
    name="pod-index",
    dimension=1536,
    metric="cosine",
    spec=PodSpec(environment="us-east-1-aws", pod_type="p1.x1", pods=1),
)
```

### Choosing an Architecture

For new projects, choose **serverless**. It is cheaper for bursty and large workloads, requires no tuning, and receives all new features (integrated inference, backups, BYOC, etc.). Choose pod-based only if you have an existing deployment you have not yet migrated; see the migration chapter to move to serverless.

### Key Takeaways

- Serverless decouples storage (object storage slabs) from ephemeral compute.
- Records are clustered into geometric partitions within each namespace for fast search.
- Pod-based is legacy: always-on compute, manual capacity planning.
- Serverless bills on storage + read units + write units; pod-based bills per pod-hour.
- Use serverless for all new indexes.

### References

- Pinecone Database architecture: https://docs.pinecone.io/reference/architecture/serverless-architecture
- Reimagining the vector database: https://www.pinecone.io/blog/serverless-architecture/
