# Apache Solr
## 2. Architecture and SolrCloud

This chapter dives into how Solr is structured internally and how **SolrCloud** turns a set of independent Solr nodes into a fault-tolerant, horizontally scalable distributed search cluster coordinated by **Apache ZooKeeper**.

### Single-Node Anatomy

A standalone Solr node is a Java process (Jetty-based servlet container) that hosts one or more **cores**. Each core contains:

- An **index directory** — the Lucene index segments on disk.
- A **config set** — `solrconfig.xml` (handlers, caches, commit policy) and `managed-schema.xml` (fields and types).
- A **transaction log** (tlog) — durability for recent updates before they are committed to segments.

Inside the process, requests pass through **request handlers** → **query parsers** → Lucene → **search components** → **response writers**, as introduced in Chapter 1.

### Cluster Types: User-Managed vs. SolrCloud

Modern Solr documents two cluster types:

- **User-managed (standalone)** — you create cores and replicate them manually with the legacy leader/follower replication. You own coordination and failover.
- **SolrCloud** — Solr manages distribution automatically. Configuration is centralized in ZooKeeper, shards and replicas are placed and tracked by the cluster, and failover is automatic.

The rest of this chapter focuses on SolrCloud, the production-grade mode.

### SolrCloud Building Blocks

```
Collection "products"
├── Shard1
│   ├── Replica (leader)   on node A
│   └── Replica (follower) on node B
└── Shard2
    ├── Replica (leader)   on node B
    └── Replica (follower) on node A
```

- **Collection** — the logical index; the entity you query and index against. A single logical index is split across nodes as shards.
- **Shard** — a partition holding a subset of the collection's documents. The number of shards is the **degree of horizontal partitioning**.
- **Replica** — a physical copy of a shard. The **replication factor** is how many copies each shard has; replicas provide both high availability and read throughput.
- **Leader** — exactly one replica per shard is elected leader and coordinates indexing for that shard. Leaders are elected automatically; if one fails, another replica is promoted.

### The Role of ZooKeeper

ZooKeeper is the cluster's **coordination and configuration brain**. It is not optional for SolrCloud. ZooKeeper:

- **Stores configuration** — config sets (schema, solrconfig) live in ZooKeeper, *not* on each node's local disk. When you change config, you upload it to ZooKeeper and every node sees the change.
- **Maintains cluster state** — which collections, shards, replicas exist and which nodes host them (`state.json`).
- **Runs leader election** — first-come-first-served initially, then ZooKeeper-coordinated re-election on failure.
- **Routes requests** — any node can receive a query or update; the cluster uses ZooKeeper state to route it to an appropriate replica/leader.

Run ZooKeeper as an **ensemble** of an **odd number** of nodes (typically 3 or 5) so it can tolerate failures while keeping a quorum. A 3-node ensemble tolerates 1 failure; a 5-node ensemble tolerates 2.

```bash
# Point Solr nodes at an external ZooKeeper ensemble
bin/solr start -c -z "zk1:2181,zk2:2181,zk3:2181/solr" -p 8983
```

The trailing `/solr` is a ZooKeeper **chroot**, namespacing Solr's znodes so the ensemble can be shared.

### Document Routing and Indexing Flow

When a document is sent to *any* node for indexing:

1. The receiving node hashes the document's `id` (default **compositeId** router) to determine its **shard**.
2. It looks up the **current leader** for that shard.
3. The document is forwarded to that leader, which writes it locally and to its transaction log.
4. The leader forwards the update to all other replicas of the shard in parallel.

The **compositeId** router supports routing keys (`tenant!docid`) so all documents for a tenant land on the same shard—useful for multi-tenant co-location. The alternative **implicit** router lets you choose the target shard explicitly.

### Replica Types

SolrCloud offers three replica types so you can trade indexing cost against query capacity:

| Type | Tlog? | Indexes locally? | Can be leader? | Use case |
|------|-------|------------------|----------------|----------|
| **NRT** (default) | Yes | Yes | Yes | Near-real-time search; balanced read/write. |
| **TLOG** | Yes | No (replicates index from leader) | Yes | Lower indexing CPU; eligible to lead. |
| **PULL** | No | No (only pulls index from leader) | No | Read scaling; cheapest query-only replicas. |

A common high-throughput pattern: one or two **TLOG** replicas per shard (leader-eligible) plus several **PULL** replicas to scale reads cheaply.

### Creating Collections

```bash
# Create a 2-shard, replication-factor-2 collection from an uploaded configset
bin/solr create -c products --shards 2 --replication-factor 2 -n products_config

# Or via the Collections API
curl 'http://localhost:8983/solr/admin/collections?action=CREATE&name=products&numShards=2&replicationFactor=2&collection.configName=products_config'
```

Inspect cluster state:

```bash
curl 'http://localhost:8983/solr/admin/collections?action=CLUSTERSTATUS'
```

### Distributed Query Execution (Scatter-Gather)

A query against a multi-shard collection runs in two phases:

1. **Scatter** — the coordinating node fans the query out to one replica of *each* shard.
2. **Gather** — partial results (top N IDs + scores) are merged; a second round fetches the stored fields for the final result set.

This means latency is bounded by the **slowest shard**, which is why balanced shard sizes matter.

### Shard Splitting and Rebalancing

As data grows you can split shards online without downtime:

```bash
curl 'http://localhost:8983/solr/admin/collections?action=SPLITSHARD&collection=products&shard=shard1'
```

Replica placement is governed by **placement plugins** (e.g. affinity rules) so replicas spread across nodes/availability zones.

### Running on Kubernetes

For cloud-native deployments, the **Apache Solr Operator** manages SolrCloud and ZooKeeper as Kubernetes custom resources (`SolrCloud`), handling provisioning, scaling, rolling upgrades, and TLS. It is the recommended path for running Solr on Kubernetes in 2026.

### Key Takeaways

- A **collection** is split into **shards** (partitioning) that each have **replicas** (availability + throughput); one replica per shard is the **leader**.
- **ZooKeeper** centralizes configuration, cluster state, leader election, and request routing — run it as an odd-sized **ensemble**.
- Indexing always flows **through the shard leader**, which fans updates out to followers.
- Choose **NRT / TLOG / PULL** replica types to balance indexing cost against read scaling.
- Queries are **scatter-gather**; keep shards balanced so the slowest shard does not dominate latency.
- Use the **Solr Operator** for Kubernetes-native SolrCloud deployments.
