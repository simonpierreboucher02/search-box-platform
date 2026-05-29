# Qdrant
## Distributed Architectures

Qdrant is designed from the ground up to support highly scalable, distributed deployments. As vector search applications grow from proof-of-concept to production scale, managing millions or billions of high-dimensional embeddings requires a robust distributed architecture. In a distributed deployment, multiple Qdrant nodes communicate to distribute data, balance query loads, and provide high availability and fault tolerance [1]. This chapter provides an exhaustive overview of Qdrant's distributed architecture, covering consensus mechanisms, sharding strategies, replication, consistency guarantees, and operational best practices for AI infrastructure.

### The Raft Consensus Protocol

At the core of Qdrant's distributed architecture is the Raft consensus protocol. Raft is utilized to maintain strong consistency regarding the cluster topology and the structure of collections across all nodes [1]. This ensures that operations modifying the schema—such as creating collections, updating parameters, or altering indexing configurations—are durable and eventually executed by all nodes in the cluster.

> "Operations on collections, on the contrary, are part of the consensus which guarantees that all operations are durable and eventually executed by all nodes. In practice it means that a majority of nodes agree on what operations should be applied before the service will perform them." [1]

However, to maintain high throughput and low latency for data ingestion, operations on individual points (vectors and payloads) bypass the Raft consensus infrastructure. Qdrant does not enforce strong distributed transaction guarantees for point operations, allowing it to perform updates with minimal overhead [1]. Instead, users can wait for the operation to complete to observe the results of their writes, balancing performance with eventual consistency.

### Sharding Strategies

A collection in Qdrant is composed of one or more shards. A shard is an independent storage unit capable of performing all operations provided by collections, including indexing and searching [1]. Distributing points across shards allows Qdrant to scale horizontally. When a search request is sent to any node in the cluster, that node acts as a coordinator, querying all other relevant nodes to aggregate and return the full search result [1].

Qdrant supports two primary methods for distributing points across shards:

1. **Automatic Sharding**: By default, points are distributed among shards using a consistent hashing algorithm. This ensures that shards manage non-intersecting subsets of points, providing an even distribution of data without manual intervention [1].
2. **User-Defined Sharding**: Introduced in version 1.7.0, this method allows developers to specify the exact shard for each point during upload. This is particularly useful for multi-tenant architectures where data isolation is required, enabling operations to target only the specific shards they need, thereby significantly improving performance in large clusters [1].

#### Choosing the Right Number of Shards

The number of shards (`shard_number`) is defined at collection creation and cannot be changed without recreating the collection (unless using the resharding feature available in Qdrant Cloud) [1]. To ensure even utilization, the number of shards should be a multiple of the number of nodes in the cluster.

| Strategy | Recommendation | Use Case |
| :--- | :--- | :--- |
| **Node Count Matching** | `shard_number` = number of nodes | Optimal throughput for stable clusters where each node manages exactly one shard. |
| **Future Expansion** | `shard_number` = 12 | Provides flexibility to scale from 1 node up to 2, 3, 6, or 12 nodes without resharding. Recommended for anticipated growth [1]. |

```json
PUT /collections/{collection_name}
{
    "vectors": {
      "size": 300,
      "distance": "Cosine"
    },
    "shard_number": 6
}
```

### Replication and High Availability

Replication increases the reliability and read throughput of a Qdrant cluster by maintaining multiple copies of a shard across different nodes. The `replication_factor` determines how many copies of each shard exist [1].

For production systems, a replication factor of at least 2 is strongly recommended [2]. This configuration ensures that data remains available during single-node failures, allows read operations to benefit from load balancing, and enables zero-downtime rolling updates [2]. A replication factor greater than 2 can further optimize read-heavy workloads by distributing queries across more nodes, albeit at the cost of increased storage and write overhead [2].

```json
PUT /collections/{collection_name}
{
    "vectors": {
        "size": 300,
        "distance": "Cosine"
    },
    "shard_number": 6,
    "replication_factor": 2
}
```

In Qdrant Cloud, replication factor changes and shard rebalancing are handled automatically. In self-hosted environments, administrators must manually create or drop replicas and move shards between nodes as the cluster scales [2].

### Consistency Guarantees

Qdrant provides granular control over consistency guarantees to accommodate various application requirements, balancing availability, throughput, and strict consistency.

#### Write Consistency Factor

The `write_consistency_factor` defines the number of replicas that must acknowledge a write operation before responding to the client [1]. By default, it is set to 1. Increasing this value makes write operations more tolerant to network partitions but requires more active replicas. Setting the `write_consistency_factor` equal to the `replication_factor` ensures that unreplicated updates are rejected, preventing the need for resource-intensive synchronization when offline nodes recover [1].

#### Read Consistency

Read consistency ensures that search results are consistent across cluster nodes. It can be configured per request:
- `all`: Queries all nodes and returns points present on all of them.
- `majority`: Queries all nodes and returns points present on the majority.
- `quorum`: Queries a randomly selected majority of nodes and returns points present on all of them.
- `integer`: Queries a specified number of randomly selected nodes [1].

```json
POST /collections/{collection_name}/points/query?consistency=majority
{
    "query": [0.2, 0.1, 0.9, 0.7],
    "limit": 3
}
```

#### Write Ordering

Write ordering serializes write requests to prevent data inconsistency during concurrent updates to the same documents:
- `weak` (default): No additional guarantees; operations can be reordered.
- `medium`: Serializes operations through a dynamically elected leader.
- `strong`: Serializes operations through a permanent leader, providing strong consistency but risking unavailability if the leader is down [1].

### Advanced Deployment Configurations

#### Listener Mode

Listener mode allows a Qdrant node to accumulate data without participating in search operations. This is useful for backup purposes or synchronizing data to another region while serving local searches [1]. Listener nodes process write requests with `wait=false`, minimizing upsert latency during parallel snapshotting.

#### Shard Transfer Methods

When moving or replicating shards, Qdrant offers different transfer methods:
- `stream_records` (default): Transfers records in batches. It does not transfer HNSW index or quantization data, requiring re-optimization on the target node [1].
- `snapshot`: Transfers the shard via an automatically created snapshot, including index and quantized data, ensuring immediate readiness and strong ordering guarantees [1].
- `wal_delta`: Transfers only the Write-Ahead Log (WAL) difference. It is extremely fast but limited to existing shards and recent operations [1].

### AI Infrastructure Integration

In modern AI architectures, Qdrant serves as the foundational memory layer for Large Language Models (LLMs), Retrieval-Augmented Generation (RAG) pipelines, and autonomous AI agents. The distributed architecture ensures that as the embedding space grows—driven by high-dimensional models and complex hybrid retrieval (combining dense semantic vectors with sparse lexical vectors)—the system maintains low-latency Top-K retrieval [2].

Payload indexes extend the HNSW graph, allowing metadata filtering criteria to be applied during the semantic search phase in a single-pass traversal [2]. This is critical for AI agents that require context-aware retrieval, such as filtering memories by time, user ID, or specific entity tags before performing semantic similarity matching.

### References

[1] Qdrant Documentation: Distributed Deployment. Available at: https://qdrant.tech/documentation/distributed_deployment/
[2] Qdrant Documentation: Overview and Scaling Considerations. Available at: https://qdrant.tech/documentation/overview/
