# MongoDB
## Distributed Architectures

### Distributed Systems and the CAP Theorem

In the field of distributed systems, the **CAP Theorem** states that a distributed data store can simultaneously guarantee at most two of three properties: Consistency, Availability, and Partition Tolerance. In a real-world network, partitions (network failures) are inevitable, meaning distributed databases must choose between Consistency (C) and Availability (A) during a network partition.

MongoDB is fundamentally designed as a **CP (Consistent and Partition-Tolerant)** system. During a network partition, if a replica set cannot establish a strict majority of voting nodes, the Primary node steps down, and write operations are blocked to prevent data divergence. However, MongoDB provides immense flexibility, allowing developers to tune read and write behaviors to achieve **AP-like (Eventually Consistent and Highly Available)** characteristics on a per-query basis.

### Read and Write Concerns

MongoDB allows applications to precisely control the consistency and durability of database operations through tunable **Write Concerns** and **Read Concerns** [1].

#### Write Concerns

Defines the level of acknowledgment requested from the database before a write operation reports success to the client:

* **`w: 1`**: Acknowledged once written to the local memory/journal of the Primary node. High performance, but risks data loss if the Primary fails before replication occurs.
* **`w: majority`**: Acknowledged only after the write is applied to a majority of data-bearing nodes in the replica set. This is the **recommended setting for production** as it guarantees the write cannot be rolled back during a failover.
* **`j: true`**: Ensures the operation is written to the on-disk journal before acknowledgment, guaranteeing durability.

#### Read Concerns

Defines the isolation level and consistency of read operations:

* **`local` / `available`**: Returns the node's most recent local data. Risks reading "dirty" data that might be rolled back if the Primary fails.
* **`majority`**: Returns data that has been acknowledged by a majority of replica set members, guaranteeing that the read data is durable and cannot be rolled back.
* **`linearizable`**: The node performs a real-time round-trip check with a majority of members to confirm it is still the authoritative Primary before returning data, preventing stale reads during transient network partitions.

### Read Preferences

While write operations must always target the Primary node, read operations can be routed to different members of a replica set using **Read Preferences**:

| Read Preference | Description | Primary Use Case |
| :--- | :--- | :--- |
| **`primary`** | Default. All reads target the Primary. | Strict read-after-write consistency. |
| **`primaryPreferred`** | Reads target the Primary; if unavailable, falls back to secondaries. | Maximizing read availability. |
| **`secondary`** | All reads target secondary nodes. | Offloading analytical workloads from the Primary. |
| **`secondaryPreferred`**| Reads target secondaries; falls back to Primary if none are available. | Distributed reporting or background tasks. |
| **`nearest`** | Reads target the node with the lowest network latency, regardless of role. | Minimizing latency in multi-region deployments. |

### Multi-Region Deployments and Disaster Recovery

For global enterprise applications, MongoDB replica sets can be distributed across multiple geographic regions. This architecture provides two major benefits:

1. **Disaster Recovery (DR)**: By placing secondary nodes in a secondary cloud region, the database can survive a complete regional outage. If the primary region goes offline, the secondary region's nodes can form a majority and elect a new Primary.
2. **Data Locality (Zone-Based Sharding)**: In a sharded cluster, administrators can define **Zones** based on geographic regions. By mapping specific ranges of a shard key (e.g., `countryCode`) to regional shards, MongoDB ensures that European users' data is stored on European shards, minimizing latency and satisfying regulatory data residency requirements (such as GDPR).

### References

[1] [Read Concerns and Write Concerns](https://www.mongodb.com/docs/manual/reference/read-concern/) - Official reference on distributed consistency settings.
