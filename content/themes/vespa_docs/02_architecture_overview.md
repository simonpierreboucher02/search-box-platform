# Vespa
## 2. Architecture Overview

A Vespa system is composed of **three cluster types**: stateless **container clusters**, stateful **content clusters**, and the **admin/config clusters** that govern them. Understanding how a request flows through these tiers is the foundation for everything else — schema design, scaling, ranking, and operations.

### The Three Cluster Types

| Cluster | Language | State | Responsibility |
|---------|----------|-------|----------------|
| **Container (JDisc)** | Java | Stateless | Entry point for queries and feed; runs searchers, document processors, embedders, handlers, and the ranking **global phase**. |
| **Content (proton)** | C++ | Stateful | Stores documents; maintains inverted indexes, attributes, and HNSW indexes; runs local **first/second phase** ranking. |
| **Admin / config** | Java | Quorum state | Config servers (ZooKeeper-backed), cluster controller, log/metrics servers, slobrok naming. |

### Request Lifecycle: A Query

```
1. HTTP(S) request hits a container node (/search/ endpoint).
2. Container searcher chain processes & rewrites the query;
   embedders may convert text -> tensors.
3. The query is *dispatched* (scatter) to content clusters.
   Within a content cluster, it goes to all groups / all nodes.
4. Each content node (proton) matches documents, runs
   first-phase and optional second-phase ranking locally,
   and returns its top-N hits.
5. The container *gathers* (merge) results from all nodes,
   optionally runs the global-phase re-ranking expression.
6. Result-processing searchers run; summaries are fetched;
   the response is serialized and returned.
```

### Why Stateless + Stateful Separation?

- **Independent scaling**: query-processing CPU (container) scales separately from storage/index capacity (content).
- **Safe rolling upgrades**: stateless nodes restart cheaply; stateful nodes preserve data through controlled handoff.
- **Custom logic isolation**: your Java components live in the container, never destabilizing the data tier.

### Content Cluster Internals

A content cluster's processes are:

- **distributor** — routes documents to the right storage nodes using the distribution algorithm and tracks bucket ownership.
- **proton** — the search core: stores documents, builds the **memory index** + **disk index**, holds **attributes** in memory, serves matching and ranking.
- **cluster controller** — monitors node health and orchestrates state transitions (up/down/maintenance/retired).

### Data Distribution

Documents are grouped into **buckets** (by a hash of the document ID). Bucket placement uses a **variant of the CRUSH algorithm** to compute an *ideal state*. Key property: when nodes are added or removed, the algorithm moves the **minimal** number of documents needed to rebalance — no full reshuffle. **Redundancy** (number of replicas) and **searchable-copies** are configurable.

### Grouped Distribution (Topology)

Content nodes can be organized into **groups** (e.g., for fault-isolation or geographic placement). A query can be dispatched to **one group at a time** (each group holds a full copy of the corpus) rather than all nodes, reducing the per-query fan-out while preserving full recall.

```xml
<content id="main" version="1.0">
  <redundancy>2</redundancy>
  <documents>
    <document type="product" mode="index"/>
  </documents>
  <group>
    <distribution partitions="*"/>
    <group name="group0" distribution-key="0">
      <node hostalias="node0" distribution-key="0"/>
      <node hostalias="node1" distribution-key="1"/>
    </group>
    <group name="group1" distribution-key="1">
      <node hostalias="node2" distribution-key="2"/>
      <node hostalias="node3" distribution-key="3"/>
    </group>
  </group>
</content>
```

### Config Subsystem

The **config server** cluster is the source of truth: you `deploy` an application package to it, it validates and distributes generated config to every node. Config servers use ZooKeeper for consensus and are deployed in odd numbers (1 dev, 3 production) for quorum.

### Where Components Run

```
Container node:   searchers, document-processors, handlers,
                  embedders, ONNX (global-phase) models, your Java code
Content node:     proton (match + rank), attributes, indexes, HNSW,
                  ONNX models for first/second phase
```

This co-location of ranking with data is the architectural reason Vespa scales ranking horizontally: more content nodes means more parallel ranking throughput.

### Key Takeaways

- Three clusters: **container (stateless Java)**, **content (stateful C++/proton)**, **admin/config**.
- Queries **scatter** to content nodes and **gather/merge** at the container.
- Distribution uses a **CRUSH-variant** for minimal-movement rebalancing.
- Ranking is split across tiers: local **first/second phase** on content, **global phase** on container.

### References

- Architecture: https://vespa.ai/architecture/
- Content nodes: https://docs.vespa.ai/en/content/content-nodes.html
- Container clusters: https://docs.vespa.ai/en/applications/containers.html
