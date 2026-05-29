# Vespa
## 21. Elasticity And Scaling

Vespa is designed to **change size while serving**. You can add or remove content and container nodes, and the system rebalances data in the background to the configured redundancy with **minimal document movement** — no downtime, no manual resharding. This chapter covers horizontal/vertical scaling, grouped topologies, and capacity planning.

### Two Dimensions Of Scale

| Resource | Scale by | Bottleneck it relieves |
|----------|----------|------------------------|
| **Query throughput / ranking** | More content nodes **or** more groups | CPU for matching + ranking |
| **Data capacity** | More content nodes within a group | Memory (attributes/HNSW) + disk |
| **Query concurrency / request CPU** | More **container** nodes | Stateless request handling, embedding, global-phase |

Container and content tiers scale **independently** because they are separate clusters.

### Adding/Removing Content Nodes (Self-Hosted)

Edit the node list in `services.xml` and redeploy. When nodes are **added**, the CRUSH-variant algorithm assigns them their share of buckets and proton streams data over in the background. When nodes are **removed**, mark them `retired` so they drain their data to other nodes before going offline.

```xml
<nodes>
  <node hostalias="n0" distribution-key="0"/>
  <node hostalias="n1" distribution-key="1"/>
  <node hostalias="n2" distribution-key="2"/>   <!-- newly added -->
</nodes>
```

The cluster stays queryable throughout; only the rebalancing buckets are temporarily redistributed.

### Scaling Throughput With Groups

Two strategies increase serving capacity:

1. **More nodes per group** — splits the corpus into more partitions, so each node ranks fewer documents per query (lower latency, more data capacity).
2. **More groups** — each group is a full replica; queries hit one group, so adding groups multiplies QPS capacity with constant per-query latency.

```xml
<nodes count="8" groups="2"/>   <!-- 2 groups x 4 nodes (Vespa Cloud) -->
```

Use **more nodes/group** to handle a bigger corpus or cut latency; use **more groups** to handle more queries per second.

### Auto-Scaling On Vespa Cloud

Vespa Cloud auto-scales between bounds you declare as ranges. The platform adds/removes nodes (and resizes) based on observed CPU, memory, and load, then rebalances automatically.

```xml
<content id="main" version="1.0">
  <redundancy>2</redundancy>
  <documents><document type="product" mode="index"/></documents>
  <nodes groups="[1, 3]">
    <resources vcpu="[4, 16]" memory="[16Gb, 64Gb]" disk="[100Gb, 1Tb]"/>
  </nodes>
</content>
```

Container clusters auto-scale similarly. This matches cost to load without manual intervention.

### Vertical Scaling

Increase per-node `vcpu`, `memory`, or `disk` to handle larger attributes/HNSW indexes or heavier ranking. Vertical scaling is simplest for memory-bound vector workloads; horizontal scaling is better for query-throughput growth.

### Capacity Planning Inputs

- **Memory**: attributes + HNSW graphs are RAM-resident. Estimate `num_docs × (attribute_bytes + vector_dims × cell_bytes × searchable_copies)` plus overhead.
- **Disk**: document store + disk indexes; size for redundancy and headroom for compaction.
- **CPU**: dominated by ranking cost × QPS. Phased ranking and bounded `rerank-count` keep this predictable.
- **Redundancy headroom**: keep enough free capacity to absorb a node failure without breaching limits.

### Resource Limits And Feed Blocking

To protect stability, Vespa **blocks feed** when nodes exceed disk/memory limits (`feed-block`), preventing OOM/full-disk crashes. Monitor utilization and scale before hitting these limits; transient block is a safety valve, not a steady state.

### Rebalancing Behavior

- Rebalancing runs at **controlled priority** so query latency is protected.
- Only buckets that must move are moved (minimal movement).
- Progress is observable via metrics (`vds.idealstate.*`) and cluster state.

### Sizing Methodology

Vespa's sizing guides recommend an empirical approach: deploy a representative subset, measure latency/throughput/memory under realistic queries, then extrapolate linearly to target corpus size and QPS, adding redundancy and headroom. Re-measure after major schema or ranking changes.

### Key Takeaways

- Vespa **resizes while serving**; adding/removing nodes triggers **minimal-movement** background rebalancing.
- Scale **content nodes/group** for corpus size and latency; add **groups** for QPS; scale **container** nodes for request CPU.
- **Vespa Cloud auto-scales** within declared `vcpu/memory/disk/groups` ranges.
- Plan RAM for **attributes + HNSW**; respect **feed-block** limits and keep failure headroom.

### References

- Elasticity: https://docs.vespa.ai/en/elasticity.html
- Serving scaling guide: https://docs.vespa.ai/en/performance/sizing-search.html
- Scaling examples: https://docs.vespa.ai/en/performance/sizing-examples.html
