# Vespa
## 20. Data Distribution And Content Clusters

A **content cluster** stores documents and serves matching and ranking. How documents are distributed across its nodes — and how that distribution adapts to failures and topology changes — determines the cluster's availability, balance, and elasticity. Vespa automates distribution with a deterministic algorithm so operators rarely manage placement manually.

### Content Cluster Processes

| Process | Role |
|---------|------|
| **distributor** | Owns bucket metadata; routes documents and queries to the right storage nodes; orchestrates replica maintenance. |
| **proton** | The search core on each node: stores documents, builds memory + disk indexes, holds attributes, runs matching/ranking. |
| **cluster controller** | Monitors node health; computes and publishes the cluster **state**; drives transitions (up/down/retired/maintenance). |

### Buckets: The Unit Of Distribution

Documents are not placed individually; they are grouped into **buckets** by a hash of the document ID. Buckets are the granularity at which Vespa replicates, moves, and splits/joins data. Bucket count adjusts automatically as data grows (buckets **split** when too large, **join** when small), keeping per-bucket size manageable.

### The Distribution Algorithm (CRUSH Variant)

Vespa computes an **ideal state**: for each bucket, which nodes should hold its replicas. This uses a **variant of the CRUSH algorithm**, which is:

- **Deterministic**: given the topology and a bucket, every distributor independently computes the same placement — no central placement table to keep in sync.
- **Minimal-movement**: adding or removing a node moves only the buckets that *must* move to rebalance, not the whole dataset.
- **Weight-aware**: nodes with greater capacity can be assigned proportionally more buckets.

### Redundancy And Searchable Copies

```xml
<content id="main" version="1.0">
  <redundancy>3</redundancy>            <!-- total replicas stored -->
  <engine>
    <proton>
      <searchable-copies>2</searchable-copies>  <!-- replicas with a ready index -->
    </proton>
  </engine>
  <documents>
    <document type="product" mode="index"/>
  </documents>
  <nodes>
    <node hostalias="n0" distribution-key="0"/>
    <node hostalias="n1" distribution-key="1"/>
    <node hostalias="n2" distribution-key="2"/>
  </nodes>
</content>
```

- **`redundancy`** = how many copies of each document are stored (durability).
- **`searchable-copies`** = how many of those copies keep a fully-built, query-ready index. Non-searchable copies are durable backups that can be made searchable quickly on failure, trading memory/CPU for faster recovery.

### Grouped Distribution (Topology)

Nodes can be organized into **groups**, each holding a full copy of the corpus. Queries dispatch to **one group at a time**, cutting per-query fan-out while every group provides full recall. Groups are also a fault-isolation and capacity-scaling unit.

```xml
<group>
  <distribution partitions="1|*"/>
  <group name="g0" distribution-key="0">
    <node hostalias="n0" distribution-key="0"/>
    <node hostalias="n1" distribution-key="1"/>
  </group>
  <group name="g1" distribution-key="1">
    <node hostalias="n2" distribution-key="2"/>
    <node hostalias="n3" distribution-key="3"/>
  </group>
</group>
```

### Cluster State And Health

The **cluster controller** continuously evaluates node liveness and publishes a versioned **cluster state**. Node states include `up`, `down`, `initializing`, `retired` (draining data before removal), and `maintenance` (temporarily excluded without redistribution). Distributors act on the published state to keep replica counts at the configured redundancy.

```bash
# Inspect cluster state
vespa-get-cluster-state
curl http://localhost:19071/cluster/v2/main
```

### Background Maintenance

Proton runs continuous background work: merging replicas to consistency, splitting/joining buckets, compacting attribute and document stores, and flushing memory indexes to disk. These run at controlled priority so they don't starve query traffic.

### Selecting Where Documents Live

Document **selection** expressions can route or filter documents (used in feeding, visiting, and garbage collection):

```xml
<documents garbage-collection="true">
  <document type="event" mode="index" selection="event.timestamp &gt; now() - 2592000"/>
</documents>
```

Here, events older than 30 days are automatically garbage-collected.

### Key Takeaways

- A content cluster runs **distributor**, **proton**, and **cluster controller** processes.
- Documents are grouped into **buckets**, placed by a **deterministic CRUSH-variant** algorithm with **minimal movement** on topology change.
- **`redundancy`** sets stored copies; **`searchable-copies`** sets how many keep a ready index.
- **Groups** hold full corpus copies and reduce query fan-out; the **cluster controller** publishes node state and drives recovery.

### References

- Content nodes: https://docs.vespa.ai/en/content/content-nodes.html
- Elasticity: https://docs.vespa.ai/en/elasticity.html
- Architecture: https://vespa.ai/architecture/
