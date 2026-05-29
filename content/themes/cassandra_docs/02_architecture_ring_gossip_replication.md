# Apache Cassandra
## 2. Architecture: Ring, Partitioning, Gossip & Replication

Cassandra's architecture is what gives it linear scalability and continuous availability. This topic explains how data is distributed (the **ring** and **consistent hashing**), how nodes find and monitor each other (**gossip** and **failure detection**), and how data is copied for resilience (**replication**).

### The Ring and Consistent Hashing

A Cassandra cluster is conceptually a **ring**. The entire range of possible hash values forms a circle. Each node is assigned one or more positions on the ring called **tokens**. A node owns the range of token values from the previous node's token up to (and including) its own token.

When you write a row, Cassandra hashes its **partition key** using a **partitioner** (default **Murmur3Partitioner**, output range -2^63 to +2^63-1). The resulting token determines a point on the ring; ownership is found by walking the ring clockwise to the first node responsible for that token.

```
        token 0
          [A]
       /        \
   [D]            [B]
  token            token
  -4.6e18          4.6e18
       \          /
          [C]
       token 9.2e18  (≈ -9.2e18)
```

**Consistent hashing** is the key trick: when you add or remove a node, only a small fraction of keys must move (those in the affected range), rather than rehashing everything. This is what makes scaling out cheap.

#### Virtual Nodes (vnodes)

Rather than one token per node, modern Cassandra assigns each node **many small token ranges** (virtual nodes). Configured via `num_tokens` in `cassandra.yaml`:

```yaml
num_tokens: 16        # 5.0 default is 16 (down from 256 historically)
allocate_tokens_for_local_replication_factor: 3
```

Vnodes spread ownership more evenly, speed up rebuild/streaming after a failure (many nodes contribute), and remove manual token assignment. A lower `num_tokens` (e.g., 16) with the token allocation algorithm gives better balance and availability than the old 256.

### Partitioning

The **partition key** is the part of the primary key that is hashed to a token. All rows with the same partition key live **together on the same set of nodes** as one **partition**. This is the unit of distribution and the unit of single-query reads.

```sql
-- partition key = (country, city); clustering = sensor_id, ts
CREATE TABLE readings (
    country  text,
    city     text,
    sensor_id uuid,
    ts        timestamp,
    value     double,
    PRIMARY KEY ((country, city), sensor_id, ts)
);
```

A **composite partition key** `((country, city))` hashes the combination together. Good partitioning is essential: keys must have **high cardinality** (to spread load) yet keep partitions **bounded** (ideally under ~100 MB and a few hundred thousand rows). See topic 4.

### Replication

**Replication** copies each partition to multiple nodes so the cluster survives failures. The number of copies is the **replication factor (RF)**, defined per keyspace.

#### Replication Strategies

**SimpleStrategy** — places replicas on the next N nodes clockwise on the ring, ignoring topology. **Use only for single-DC test clusters.**

```sql
CREATE KEYSPACE test
  WITH replication = {'class': 'SimpleStrategy', 'replication_factor': 3};
```

**NetworkTopologyStrategy (NTS)** — topology-aware; places replicas to maximize fault tolerance across **racks** and **data centers**. **Always use this in production**, even with one DC.

```sql
CREATE KEYSPACE prod
  WITH replication = {
    'class': 'NetworkTopologyStrategy',
    'us_east': 3,
    'eu_west': 3
  };
```

With RF=3, NTS tries to put the three replicas on **three different racks** within each DC, so losing a whole rack still leaves data available.

### Snitches: Telling Cassandra About Topology

A **snitch** tells Cassandra which rack and data center each node belongs to, so NTS can place replicas intelligently and the coordinator can route reads to the nearest replica.

```yaml
# cassandra.yaml
endpoint_snitch: GossipingPropertyFileSnitch
```

| Snitch | Use case |
|--------|----------|
| `SimpleSnitch` | Single DC, testing |
| `GossipingPropertyFileSnitch` | **Recommended default**; reads local rack/DC from `cassandra-rackdc.properties` and gossips it |
| `Ec2Snitch` / `Ec2MultiRegionSnitch` | AWS deployments |
| `GoogleCloudSnitch` | GCP |

```properties
# cassandra-rackdc.properties
dc=us_east
rack=rack1
```

### Gossip: How Nodes Learn About Each Other

Cassandra uses the **gossip protocol** for peer-to-peer cluster membership and state dissemination. Once per second, **each node picks up to three other nodes** and exchanges state information about itself and everything it knows about other nodes. Through this epidemic propagation, state about the whole cluster reaches every node within a few rounds, even though each node only ever talks directly to a handful.

Gossiped state includes: node up/down status, load, schema version, tokens owned, and heartbeats. New nodes bootstrap by contacting **seed nodes** (well-known addresses listed in config) to join the gossip.

```yaml
seed_provider:
  - class_name: org.apache.cassandra.locator.SimpleSeedProvider
    parameters:
      - seeds: "10.0.0.1,10.0.0.2,10.0.0.3"
```

Seeds are only a bootstrap convenience — they are not masters and have no special role once a node has joined.

### Failure Detection

Cassandra uses an accrual **Phi (Φ) failure detector**. Instead of a binary up/down, it computes a continuously rising suspicion value based on the time since the last gossip heartbeat from a node. When Φ crosses `phi_convict_threshold` (default 8), the node is marked **DOWN**. This adapts to network conditions and avoids flapping.

### The Write Path (High Level)

1. Client sends a write to any node → that node is the **coordinator**.
2. Coordinator hashes the partition key, finds the RF replica nodes.
3. It forwards the write to all live replicas in parallel.
4. Each replica appends to its **commit log** and **memtable**, then acks.
5. Coordinator returns success once the **consistency level** (e.g., `QUORUM`) is satisfied.
6. If a replica is down, the coordinator may store a **hinted handoff** and replay it when the node returns.

### The Read Path (High Level)

1. Coordinator determines the replicas for the partition key.
2. It contacts enough replicas to satisfy the consistency level. The closest replica returns full data; others return digests (checksums).
3. If digests disagree, a **read repair** reconciles using the latest timestamp and updates stale replicas.

### Tunable Consistency Recap

The coordinator + replication design enables **tunable consistency**: how many replicas must respond is chosen per query (topic 6). The strong-consistency rule of thumb is **R + W > RF** (read CL + write CL > replication factor).

### Multi-Data-Center Operation

With NTS, a write can be acknowledged in the local DC quickly while asynchronously replicating to remote DCs. Use `LOCAL_QUORUM` to keep latency low and avoid cross-DC round trips, while still surviving local node failures.

### Key Takeaways

- Data is distributed on a **ring** using **consistent hashing**; **vnodes** (`num_tokens`) balance ownership and speed recovery.
- The **partition key** is hashed (default **Murmur3Partitioner**) to a **token** that locates the owning nodes.
- **NetworkTopologyStrategy** is the production replication strategy; it spreads replicas across **racks and DCs**.
- **Snitches** supply rack/DC topology; `GossipingPropertyFileSnitch` is the recommended default.
- **Gossip** (3 peers/second) propagates cluster state; the **Phi failure detector** decides node liveness.
- Any node can coordinate; reads use **digests + read repair**, writes use **commit log + memtable + hinted handoff**.
