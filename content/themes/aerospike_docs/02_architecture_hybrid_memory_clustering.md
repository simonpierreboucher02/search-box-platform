# Aerospike
## 2. Architecture: Hybrid Memory, Clustering, and Data Distribution

Aerospike's architecture is a **shared-nothing, distributed** design organized into three conceptual layers: a **client layer** (cluster-aware smart clients), a **distribution layer** (clustering, data distribution, replication), and a **data layer** (the Hybrid Memory Architecture storage engine). This chapter explains how these layers work together to deliver predictable low latency and linear scale.

### 2.1 Hybrid Memory Architecture (HMA)

HMA is the default and signature storage model. The **primary index** lives entirely in **RAM** as an in-memory structure (a red-black tree per partition sprig), while **record data** is stored on **SSD/NVMe**.

```
                 +-----------------------------+
   Read/Write -->|   Primary Index (in RAM)    |  20 bytes/entry (+ overhead)
                 |  digest -> device location  |
                 +--------------+--------------+
                                |
                                v  (at most 1 device read)
                 +-----------------------------+
                 |   Record Data (on SSD/NVMe) |  log-structured, block-based
                 +-----------------------------+
```

Key properties:

- **Reads** consult the in-memory index, then perform **at most one I/O** to fetch the record from device — even for hot, frequently updated records.
- **Writes** are buffered and flushed to device in **write blocks** using a **copy-on-write / log-structured** approach, then the index is updated **in place** to point at the new location.
- This gives **LSM-like write efficiency** with **predictable single-read latency**, avoiding the read amplification of multi-level LSM trees.

The in-memory primary index costs roughly **64 bytes per record** (entry overhead) regardless of record size, which is the main RAM-planning consideration in HMA deployments.

### 2.2 Storage Engine Options

| Engine | Index | Data | Use case |
| --- | --- | --- | --- |
| **Hybrid Memory (`device`)** | RAM | SSD/NVMe | Default; large datasets, cost-efficient, persistent. |
| **All-Flash (`device` + `index-type flash`)** | SSD | SSD | Index too large for RAM; petabyte-scale. |
| **In-Memory (`memory`)** | RAM | RAM | Smallest datasets needing absolute lowest latency. |

> In Database 7.0+, the storage model is configured with `storage-engine device` (data on flash) or `storage-engine memory`, and index placement with `index-type {shmem | pmem | flash}`.

### 2.3 Clustering and Membership

Nodes discover one another and form a **cluster** via heartbeats (mesh or multicast). When the membership changes (a node joins or fails), Aerospike runs a **Paxos-based** protocol to agree on the new node list and recompute the **partition map**.

Crucially, **Paxos consensus runs only on membership changes** — never on individual reads or writes. The read/write hot path uses the agreed partition map directly, which is the core innovation enabling consistent low latency.

```ini
# Heartbeat (mesh) snippet from aerospike.conf
network {
    heartbeat {
        mode mesh
        address any
        port 3002
        mesh-seed-address-port 10.0.0.1 3002
        mesh-seed-address-port 10.0.0.2 3002
        interval 150
        timeout 10
    }
}
```

### 2.4 Smart Partitions and Data Distribution

Every namespace is divided into exactly **4096 logical partitions**. Data placement uses the **Aerospike Smart Partitions** algorithm:

1. The record **key** (any size/type) is hashed with **RIPEMD-160** into a fixed **20-byte digest**.
2. Bits of the digest select one of the **4096 partitions**.
3. Partitions are distributed **evenly** across cluster nodes; with `n` nodes, each node owns roughly `1/n` of partitions (and thus of the data).

Because hashing is uniform and partition count is fixed and large, distribution stays balanced even as the cluster grows. **Replicas** of each partition are placed on different nodes (and, with rack awareness, in different racks).

When the cluster changes, Aerospike **automatically rebalances** by **migrating** partitions to restore even distribution and the configured replication factor — without operator intervention.

### 2.5 Replication and the Master/Replica Model

For each partition, one node is the **master** and `replication-factor - 1` other nodes hold **replicas** (commonly `replication-factor 2`). A write goes to the master, which synchronously replicates to the replica(s) before acknowledging (in standard mode), ensuring durability across node failures.

```ini
namespace ssd {
    replication-factor 2
    # ... storage config ...
}
```

### 2.6 Consistency Modes

| Mode | Guarantee | Trade-off |
| --- | --- | --- |
| **Available (AP)** | High availability; may accept writes during partitions | Possible conflicting versions to reconcile |
| **Strong Consistency (SC)** | Linearizable / sequential consistency, no lost or stale committed writes | Requires `strong-consistency true` and careful roster management |

Strong Consistency (Enterprise) uses a **roster** (the authoritative set of nodes) and refuses to compromise correctness during splits, preferring unavailability of affected partitions over inconsistency.

### 2.7 Rack Awareness

Rack awareness places replicas in different failure domains (racks, availability zones) and lets clients **prefer local-rack reads** to cut latency and cross-AZ traffic.

```ini
namespace ssd {
    replication-factor 2
    rack-id 1            # set per node to its rack/AZ
}
```

### 2.8 The Client's Role

Aerospike clients are **cluster-aware**: they download the **partition map** and the node list, then route each operation **directly to the master node** for that record's partition — a single network hop, no proxy. Clients automatically detect cluster changes and refresh their maps.

### Key Takeaways

- **HMA** keeps the index in RAM and data on SSD, giving at-most-one-I/O reads and log-structured writes.
- The in-memory index costs roughly **64 bytes per record**, the primary RAM-sizing factor.
- **Paxos runs only on membership changes**; reads/writes use the precomputed partition map, keeping latency predictable.
- Each namespace has **4096 partitions**; keys are hashed via **RIPEMD-160** to 20-byte digests and distributed evenly (Smart Partitions).
- The cluster **auto-rebalances and migrates** partitions on change; replication, rack awareness, and optional **Strong Consistency** provide durability and correctness.
- **Smart clients** route operations directly to the master node in one hop.
