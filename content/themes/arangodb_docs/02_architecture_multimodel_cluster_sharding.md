# ArangoDB
## 2. Architecture: Multi-Model, Cluster, and Sharding

ArangoDB's architecture lets you run the same database engine as a **single server** for development and small workloads, or as a **distributed cluster** for scale-out and high availability — without changing your application code or AQL queries. This chapter explains the storage engine, the multi-model core, the cluster roles, and how sharding distributes data.

### The Storage Engine: RocksDB

Since version 3.4, ArangoDB uses **RocksDB** as its sole storage engine. RocksDB is a log-structured merge-tree (LSM) key-value store from which ArangoDB derives important properties:

- **Document-level locking** — writers do not block readers; concurrency is high.
- **Datasets larger than RAM** — only hot data must fit in memory; cold data lives on disk.
- **Persistent indexes** — indexes are stored on disk and do not need rebuilding on restart.
- **Write-ahead log (WAL)** — durability and crash recovery.
- **Compression** — LSM compaction keeps storage compact.

You tune RocksDB through the `--rocksdb.*` startup options, the most important being `--rocksdb.block-cache-size` (the read cache) and `--rocksdb.total-write-buffer-size`.

### The Multi-Model Core

All three data models are projections of one underlying JSON document store:

- A **document collection** holds plain JSON documents.
- An **edge collection** holds documents that also carry `_from` and `_to`. ArangoDB automatically maintains an **edge index** on these fields, making both inbound and outbound traversals fast.
- **Key-value** access is simply primary-key lookup via the always-present primary index on `_key`.

Because the optimizer, transactions, and AQL operate on this single representation, a query can filter documents, traverse a graph, and run a full-text search in one execution plan.

### Single Server vs. Cluster

```
Single Server                Cluster
+-------------+              +-------------+  +-------------+
|  arangod    |              | Coordinator |  | Coordinator |
|  (all roles)|              +------+------+  +------+------+
+-------------+                     |                |
                              +-----+----------------+-----+
                              |        Agency (Raft)       |
                              +-----+----------------+-----+
                                    |                |
                              +-----+-----+    +-----+-----+
                              | DB-Server |    | DB-Server |
                              |  (shards) |    |  (shards) |
                              +-----------+    +-----------+
```

### Cluster Roles

An ArangoDB cluster is built from three server roles, all running the same `arangod` binary with different roles:

| Role | Responsibility | State |
|------|----------------|-------|
| **Agent (Agency)** | Stores cluster configuration using the **Raft** consensus algorithm; provides reliable, conflict-free coordination | Stateful, run in odd numbers (typically 3) |
| **Coordinator** | Entry point for clients; parses and plans AQL, dispatches work to DB-Servers, runs Foxx | **Stateless**, scale freely |
| **DB-Server** | Stores the actual shards of data; performs synchronous replication as shard leader or follower | Stateful, holds data |

- The **Agency** is the cluster's source of truth. Other servers subscribe to changes in its configuration tree. With 3 agents the cluster tolerates the loss of 1.
- **Coordinators** are stateless, so you add or remove them to handle more client connections and query load. Clients connect only to coordinators (port `8529`).
- **DB-Servers** hold shards. Each shard has one **leader** and zero or more **followers** kept in sync by **synchronous replication**.

ArangoDB follows a **CP** model (from the CAP theorem): in a network partition it favors **consistency** over availability. Failover is automatic — if a shard leader fails, a synchronized follower is promoted by the Agency.

### Sharding

A **shard** is a horizontal partition of a collection. When you create a sharded collection you choose:

- **`numberOfShards`** — how many partitions the collection is split into (fixed at creation; data is distributed across DB-Servers).
- **`replicationFactor`** — how many copies of each shard exist (e.g., `2` means one leader plus one follower).
- **`shardKeys`** — the document attribute(s) whose hash determines which shard a document lands in. Default is `["_key"]`.
- **`writeConcern`** — minimum number of in-sync replicas required to accept a write.

```js
// arangosh: create a sharded collection
db._create("orders", {
  numberOfShards: 9,
  replicationFactor: 2,
  writeConcern: 1,
  shardKeys: ["customerId"]
});
```

Choosing a good **shard key** is critical. Documents that are queried together should share a shard key value so that queries can be answered on a single DB-Server, minimizing cross-server network hops. A poorly chosen key causes **scatter-gather** queries that touch every shard.

### OneShard Deployments (Enterprise)

For workloads that need cluster resilience and failover but whose data fits on a single DB-Server, the **OneShard** option places all collections of a database on one DB-Server. This gives:

- **ACID transactions** with the same guarantees as a single server.
- **Local query execution** with no cross-shard network overhead.
- **High availability** via synchronous replication to followers.

```js
db._createDatabase("shop", { sharding: "single" }); // OneShard
```

### SatelliteCollections (Enterprise)

A **SatelliteCollection** is fully replicated to **every** DB-Server. Small, frequently-joined reference tables (e.g., currencies, categories) become satellites so that joins and graph traversals can run locally without shipping data between servers.

### Deployment via the Starter and Kubernetes

- The **arangodb starter** binary bootstraps single servers, active failover, and clusters with sane defaults and TLS certificate generation.
- **kube-arangodb** (the ArangoDB Kubernetes Operator) deploys and manages clusters declaratively via `ArangoDeployment` custom resources, handling rolling upgrades, scaling, and persistent volumes.

### Key Takeaways

- ArangoDB uses **RocksDB** as its storage engine, enabling document-level locking and datasets larger than RAM.
- A cluster has three roles: **Agents** (Raft-based config via the Agency), stateless **Coordinators** (query entry points), and **DB-Servers** (data shards).
- Data is partitioned into **shards** controlled by `numberOfShards`, `replicationFactor`, `writeConcern`, and `shardKeys`.
- A well-chosen **shard key** keeps queries local and avoids costly scatter-gather.
- **OneShard** and **SatelliteCollections** (Enterprise) reduce network hops while preserving high availability.
