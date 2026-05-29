# MongoDB
## Sharding

### Horizontal Scaling via Sharding

As database datasets grow exponentially, they eventually hit the physical limits of a single server's vertical scaling capacity (such as maximum RAM or disk I/O throughput). MongoDB addresses this scalability challenge through **Sharding**, a method for distributing data across multiple physical machines [1].

Sharding partitions a database's collections horizontally, allowing the workload and storage requirements to be distributed across a cluster of independent servers. This architecture enables linear scalability: as data volume or query throughput increases, organizations can simply add more shards to the cluster, expanding storage capacity and processing power without application-level modifications.

### Sharded Cluster Components

A MongoDB sharded cluster is composed of three distinct architectural components, each serving a specialized role:

```
                          ┌──────────────────┐
                          │  Client Driver   │
                          └────────┬─────────┘
                                   │
                                   ▼
                          ┌──────────────────┐
                          │     mongos       │
                          │  (Query Router)  │
                          └────┬────────┬────┘
                               │        │
                     ┌─────────┘        └─────────┐
                     ▼                            ▼
            ┌──────────────────┐        ┌──────────────────┐
            │  Config Servers  │        │      Shards      │
            │  (Metadata CSRS) │        │  (Replica Sets)  │
            └──────────────────┘        └──────────────────┘
```

#### Shards

Each Shard contains a unique subset of the cluster's sharded data. In production environments, **each shard must be deployed as a replica set** to guarantee high availability and data redundancy.

#### Config Servers (`CSRS`)

A dedicated replica set that stores the authoritative metadata and configuration settings for the entire cluster. This includes the routing table, which maps specific ranges of shard key values (known as **chunks**) to their hosting shards.

#### `mongos` (Query Router)

A stateless routing process that acts as the single point of entry for client applications. `mongos` instances cache the metadata from the Config Servers and route client CRUD operations to the appropriate shards. It merges query results from multiple shards before returning them to the application.

### Shard Keys and Data Distribution Strategies

The choice of **Shard Key** is the most critical design decision in a sharded architecture. The shard key consists of one or more fields present in every document of a sharded collection, dictating how documents are distributed across the shards.

#### Ranged Sharding

Data is partitioned into contiguous ranges based on the shard key values.

* **Pros**: Highly efficient for range-based queries (e.g., finding orders created between two dates), as the `mongos` can target the query to a single shard.
* **Cons**: Risk of hotspots if the shard key is monotonically increasing (e.g., an auto-incrementing ID or timestamp), as all new write operations will target the same "max" range shard.

#### Hashed Sharding

MongoDB computes an MD5 hash of the shard key value to determine its chunk assignment.

* **Pros**: Guarantees an even distribution of write operations across all shards, eliminating hotspots.
* **Cons**: Inefficient for range-based queries, as `mongos` must perform a broadcast query (scatter-gather) across all shards in the cluster.

### Chunks, Splits, and the Balancer

MongoDB partitions sharded data into logical segments called **Chunks**. Each chunk represents a specific range of shard key values.

* **Chunk Splits**: By default, chunks have a maximum size of 64 Megabytes. When a chunk grows beyond this limit due to new inserts or updates, MongoDB automatically splits it into two smaller chunks, adjusting the metadata on the Config Servers.
* **The Balancer**: The Balancer is a background process running on the Config Server replica set. It monitors the distribution of chunks across the shards. If the chunk count on any single shard exceeds a threshold relative to other shards, the Balancer automatically migrates chunks between shards to restore an even distribution of data, minimizing disk space and I/O imbalances.

### References

[1] [Sharding Introduction](https://www.mongodb.com/docs/manual/sharding/) - Official MongoDB manual on sharding and distributed scaling.
