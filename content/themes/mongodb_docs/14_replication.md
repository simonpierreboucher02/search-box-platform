# MongoDB
## Replication

### The Role of Replication in High Availability

In modern distributed database systems, relying on a single server introduces a single point of failure (SPOF) and risks catastrophic data loss. MongoDB addresses this challenge through native **Replication**, maintaining multiple synchronized copies of the dataset across distinct physical servers [1].

Replication is the architectural foundation of MongoDB's high availability, disaster recovery, and fault tolerance strategies. By distributing redundant copies of data across different availability zones or geographic regions, replication ensures that the database cluster can survive hardware failures, network partitions, and datacenter outages without application downtime.

### Replica Set Topology and Node Roles

A MongoDB **Replica Set** is an active-passive cluster of `mongod` instances that maintain identical datasets. A standard production replica set consists of a minimum of three data-bearing nodes:

```
                  ┌─────────────────┐
                  │     Primary     │  ◄─── Client Writes & Reads
                  └────────┬────────┘
                           │
             Syncs Oplog   │   Syncs Oplog
             Asynchronously│   Asynchronously
             ┌─────────────┴─────────────┐
             ▼                           ▼
    ┌─────────────────┐         ┌─────────────────┐
    │    Secondary    │         │    Secondary    │  ◄─── Optional Reads
    └─────────────────┘         └─────────────────┘
```

#### Primary Node

The replica set has **one and only one** active Primary node at any given time. The Primary is the sole node capable of receiving write operations from client applications. It records all state modifications in its operation log (`oplog`).

#### Secondary Nodes

Secondary nodes replicate the Primary's oplog asynchronously and apply the logged operations to their local datasets, ensuring their state matches the Primary. If the Primary becomes unavailable, the secondaries hold an election to select a new Primary.

#### Arbiter Node

An Arbiter is a lightweight, non-data-bearing node whose sole purpose is to participate in elections to break ties (ensuring a strict majority of votes can be reached). Arbiters are used to save hardware costs when deploying an odd number of data-bearing nodes is not feasible, but they **do not provide data redundancy**.

### The Replication Engine: The Oplog

The core engine of MongoDB replication is the **Oplog** (Operation Log). The oplog is a specialized, capped collection (located in the `local.oplog.rs` namespace) that maintains a rolling, sequential record of all write operations performed on the Primary.

* **Idempotency**: All operations recorded in the oplog are designed to be **idempotent**. This means that applying an oplog entry multiple times to a dataset yields the exact same state as applying it once, which is critical for ensuring consistency across secondaries during network retries or resynchronization.
* **Capped Nature**: The oplog is a capped collection, meaning that once it reaches its pre-allocated size limit, it automatically overwrites the oldest entries. Database administrators must size the oplog carefully to ensure it can hold enough history to cover periods of extended secondary maintenance or replication lag.

### Initial Sync and Data Synchronization Mechanics

When a new secondary node joins a replica set, or when an existing node falls too far behind the oplog history (beyond the "oplog window"), it must undergo **Initial Sync** to rebuild its dataset:

1. **Cloning**: The secondary clones all databases and collections from a healthy sync source (either the Primary or another secondary).
2. **Oplog Application**: While cloning is in progress, the secondary records all new write operations occurring on the sync source. Once cloning is complete, it applies these accumulated oplog entries to catch up to the current state.
3. **Index Building**: The secondary builds all indexes defined on the collections to match the sync source.
4. **Steady-State Replication**: The node transitions to steady-state replication, continuously tailing the sync source's oplog and applying changes in real-time.

### References

[1] [Replication Introduction](https://www.mongodb.com/docs/manual/replication/) - MongoDB documentation on replication fundamentals.
