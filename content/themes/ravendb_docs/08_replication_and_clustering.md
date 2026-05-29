# RavenDB
## 8. Replication & Clustering (Raft)

RavenDB is a **distributed database**. A cluster of nodes provides high availability, automatic failover, and horizontal scale. This chapter explains the **cluster layer (Rachis/Raft)**, **database groups**, **multi-master replication**, **conflict resolution**, **cluster-wide transactions**, **external replication**, and **sharding**.

### Two Layers: Cluster and Database

RavenDB cleanly separates concerns into two consensus models:

| Layer            | Mechanism                | Consistency        | What Flows Through It                         |
|------------------|--------------------------|--------------------|-----------------------------------------------|
| **Cluster**      | **Raft** (called **Rachis**) | Strong (majority)  | Topology, database records, indexes, ongoing tasks, cluster-wide transactions, identities, compare-exchange. |
| **Database (data)** | **Multi-master replication** | Eventual          | Documents, attachments, counters, time series (CRUD). |

This is the key design insight: **configuration/coordination is strongly consistent via Raft**, while **document writes are fast and highly available via gossip-style master-master replication** — they do **not** go through Raft on the hot path.

### Rachis: RavenDB's Raft Implementation

**Rachis** is RavenDB's implementation of the **Raft consensus algorithm**. Cluster nodes **elect a leader**; the leader coordinates cluster-wide decisions and monitors node health. Decisions require a **majority** (quorum) of nodes to commit, guaranteeing consistency even during failures.

The leader is responsible for:

- Distributing **database records** and **index definitions**.
- Assigning **preferred nodes** for each database and rebalancing on failure.
- Committing **cluster-wide transactions** and **compare-exchange** values.
- Managing **ongoing tasks** (ETL, subscriptions, backups) responsibility across nodes.

A cluster needs an **odd number** of nodes (3, 5, 7) to maintain quorum tolerance: a 3-node cluster tolerates 1 failure, a 5-node cluster tolerates 2.

Each node has a **node tag** (`A`, `B`, `C`, ...) which appears in document IDs (e.g. `orders/1-A`).

### Database Groups and Replication Factor

A database can live on multiple nodes. The set of nodes hosting the same database is a **Database Group**, and the number of members is the **replication factor**.

```csharp
var record = new DatabaseRecord("Northwind");
store.Maintenance.Server.Send(new CreateDatabaseOperation(record, replicationFactor: 3));
```

Within a database group, RavenDB uses **master-to-master (multi-master) replication**: **every node accepts writes** and propagates changes to the others. There is no read-only replica restriction — clients can read and write any node.

### Client-Side Cluster Awareness

The client learns the full topology on initialization and automatically:

- **Load-balances / fails over** between nodes.
- Routes reads to the closest/fastest node.
- Reconnects to a healthy node if one goes down.

```csharp
store.Conventions.ReadBalanceBehavior = ReadBalanceBehavior.RoundRobin;
// or FastestNode, or None (use preferred node)
store.Conventions.LoadBalanceBehavior = LoadBalanceBehavior.UseSessionContext;
```

This means application code does not need to know which node is up — the client handles failover transparently.

### Conflict Resolution

Because any node accepts writes, concurrent edits to the same document on different nodes can **conflict**. RavenDB detects conflicts using **change vectors** (vector clocks). Resolution strategies:

| Strategy                      | Behavior                                                          |
|-------------------------------|------------------------------------------------------------------|
| **Latest wins** (default-able)| Keep the version with the newest timestamp.                       |
| **Resolve by script**         | A JavaScript function decides/merges the winning document.        |
| **Store conflicts**           | Keep all conflicting versions for manual resolution.             |

```javascript
// Conflict resolution script: merge by keeping the higher version number
if (docs[0].Version > docs[1].Version) return docs[0];
return docs[1];
```

### Cluster-Wide Transactions

Standard `SaveChanges` is ACID **on one node** then replicates. When you need **cluster-wide atomicity and uniqueness** (e.g. a globally unique username), open a **cluster-wide transaction**, which commits through **Raft** (strong consistency across the majority):

```csharp
using (var session = store.OpenSession(new SessionOptions
{
    TransactionMode = TransactionMode.ClusterWide
}))
{
    session.Store(new User { Email = "jane@example.com" }, "users/jane");

    // Compare-exchange enforces cluster-wide uniqueness
    session.Advanced.ClusterTransaction
        .CreateCompareExchangeValue("emails/jane@example.com", "users/jane");

    session.SaveChanges(); // committed via Raft across the cluster
}
```

**Compare-exchange** values are strongly-consistent cluster-wide key/value entries — perfect for distributed locks, unique constraints, and reservations.

### External Replication

Within a cluster, replication is automatic. To replicate **between separate clusters** (e.g. across regions, or to a DR site), configure **External Replication** as an ongoing task:

```csharp
store.Maintenance.Send(new UpdateExternalReplicationOperation(
    new ExternalReplication("Northwind-DR", "DR-Connection")
    {
        Name = "ReplicateToDR"
    }));
```

**Filtered replication** (replication with filtering) can selectively replicate a subset of documents, and **hub/sink** topologies support edge scenarios where many sinks pull from a central hub.

### Sharding (Horizontal Scale)

For datasets too large for a single node, **sharding** (generally available since 6.0) partitions a database's documents across multiple **shards**, each itself replicated across nodes for HA. Queries are **scatter-gathered** across shards transparently. A document's shard is determined by a **bucket** derived from its ID (you can influence placement with ID prefixes for data locality).

```csharp
var record = new DatabaseRecord("BigData")
{
    Sharding = new ShardingConfiguration
    {
        Shards = new Dictionary<int, DatabaseTopology>
        {
            { 0, new DatabaseTopology() },
            { 1, new DatabaseTopology() },
            { 2, new DatabaseTopology() }
        }
    }
};
store.Maintenance.Server.Send(new CreateDatabaseOperation(record));
```

Use **replication** for HA and **sharding** for scaling data volume; the two compose.

### Adding and Removing Nodes

Cluster membership is managed in Studio (**Manage Server > Cluster**) or via operations. Adding a node:

```csharp
store.Maintenance.Server.Send(
    new AddClusterNodeOperation("https://b.example.ravendb.community"));
```

New members can join as **full voting members** or as **watchers** (non-voting, don't count toward quorum) for read scale-out without affecting consensus.

### Key Takeaways

- RavenDB splits consistency into two layers: **Rachis (Raft)** for strongly-consistent **cluster coordination**, and **multi-master replication** for **eventually-consistent document data**.
- A **Database Group** hosts a database on N nodes (**replication factor**); **every node accepts writes**, and clients **fail over automatically**.
- Conflicts are detected via **change vectors** and resolved by **latest-wins, script, or stored conflicts**.
- Use **cluster-wide transactions** + **compare-exchange** for global atomicity/uniqueness; use **external replication** across clusters.
- **Sharding** (6.0+) scales data volume horizontally; combine it with replication for both **scale and HA**.
