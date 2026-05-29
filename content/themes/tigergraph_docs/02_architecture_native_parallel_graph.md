# TigerGraph
## 2. Architecture: Native Parallel Graph, MPP, and Storage

TigerGraph's performance comes from an architecture engineered for parallelism in **every layer**: storage, computation, and query execution. This chapter explains the **Native Parallel Graph (NPG)** design, the **Massively Parallel Processing (MPP)** model, and how data is physically stored and distributed.

### The Native Parallel Graph Model

TigerGraph stores nodes, edges, and their attributes in a **proprietary native graph store** implemented in C++. "Native" means the on-disk and in-memory layout is a graph, not tables or documents mapped to a graph. This avoids the JOIN overhead and pointer-chasing penalties of non-native designs.

Key engine characteristics:

- **C++ engine** focused on throughput via parallelism and a **compact data layout**.
- **Disk-backed** storage with aggressive in-memory caching of hot data.
- **Real-time updates**: vertices and edges can be inserted, updated, and deleted while queries run.
- **Compression and encoding** of vertex/edge IDs and attributes to minimize footprint and maximize cache efficiency.

### Massively Parallel Processing (MPP)

TigerGraph applies MPP at two levels:

1. **Intra-machine parallelism**: a single query is split across many CPU cores.
2. **Inter-machine parallelism**: in a cluster, work is split across machines that each process their local partition.

The computation engine follows the **Bulk Synchronous Parallel (BSP)** programming model. A graph computation proceeds in **supersteps**: each active vertex processes messages/state in parallel, then a synchronization barrier completes before the next superstep. This maps naturally onto graph traversals where a "frontier" of vertices expands one hop per step.

```text
Superstep N:    [vertices compute in parallel] -> [barrier sync] ->
Superstep N+1:  [next frontier computes]        -> [barrier sync] -> ...
```

### Distributed Topology

A TigerGraph cluster is a set of machines (nodes), each running engine services. Two factors control data layout:

| Factor | Description |
|--------|-------------|
| **Partitioning factor** | How many machines a single copy of the graph is spread across. Data is automatically and evenly partitioned. |
| **Replication factor** | How many copies of the data are maintained for High Availability (HA), typically 2 or 3. |

For example, a cluster with **partition factor 3** and **replication factor 2** spreads each copy of the data across 3 machines and keeps 2 such copies, requiring 6 machines. Replicas serve reads (load balancing) and provide failover.

### Automatic Data Partitioning

TigerGraph **hash-partitions** vertices across the partition machines. Edges are stored alongside their endpoint vertices so that most single-hop traversals are local. During a distributed query, each machine processes its local subgraph in parallel and exchanges only the messages required to continue the traversal across partition boundaries.

### Storage Engine Internals

- **GSE (Graph Storage Engine)**: manages the ID system that maps user-facing primary IDs to internal integer IDs, plus the topology and attribute storage.
- **GPE (Graph Processing Engine)**: the parallel compute engine that executes installed queries against the storage, applying the BSP model and accumulators.
- **RESTPP**: the REST query processing server; turns HTTP requests into engine calls and is how applications invoke installed queries and built-in endpoints.
- **GSQL server**: parses, compiles, and installs GSQL definitions (schema, loading jobs, queries).
- **Kafka**: used internally as a durable message bus for data ingestion/loading pipelines.
- **ZooKeeper / Dictionary**: distributed coordination and the system catalog (the "dictionary") that stores schema and configuration.
- **Nginx**: front-end gateway/reverse proxy for the API tier.
- **Admin / Controller / GUI**: management services and GraphStudio/Insights.

### Query Compilation and Installation

Unlike interpreters that parse a query on every call, GSQL queries are typically **compiled to native C++ and installed** as endpoints. Installation produces optimized machine code that the GPE executes, which is a major contributor to TigerGraph's traversal speed.

```sql
CREATE QUERY q(...) FOR GRAPH G { ... }
INSTALL QUERY q          # compiles to C++ and registers a REST endpoint
RUN QUERY q(...)         # executes the installed binary
```

Interpreted execution is also available for rapid iteration:

```sql
INTERPRET QUERY (...) FOR GRAPH G { ... }   # no install step, slower
```

### Real-Time Updates Alongside Analytics

Unlike batch-oriented graph processing frameworks, TigerGraph's storage engine supports **concurrent reads, writes, and deletes**. New vertices and edges become immediately queryable, and analytical queries run against a consistent view. This **HTAP-style** capability (hybrid transactional/analytical processing) is what allows use cases like real-time fraud scoring, where a transaction is written and then immediately traversed for ring detection.

### Memory and Cache Behavior

The engine keeps the graph **topology** (the connectivity structure) and frequently accessed **attributes** in memory for fast traversal, backed by SSD for durability and overflow. Because traversal performance depends heavily on the working set fitting in RAM, capacity planning (chapter 10) focuses on sizing memory to the active portion of the graph. Compact ID encoding and attribute compression reduce the memory needed per vertex/edge.

### Separation of Storage and Compute (Cloud-Native)

In **TigerGraph Savanna**, storage and compute scale **independently**. Compute resources (workspaces) can be sized, paused, resumed, and auto-scaled separately from the underlying stored data, which improves cost efficiency for spiky analytical workloads.

### Vector Search Integration (TigerVector)

Since v4.2, TigerGraph integrates **vector storage and similarity search** natively. Embeddings are attached to vertices and searched using the same MPP engine, enabling **hybrid queries** that combine graph traversal with semantic (vector) similarity, a foundation for **GraphRAG** pipelines.

### Architecture Summary Diagram

```text
        Applications / GraphStudio / Insights
                        |
                   Nginx / RESTPP        <- REST API tier
                        |
   GSQL Server  --->  GPE (compute, BSP, accumulators)
        |               |
       GSE (storage engine: IDs, topology, attributes, vectors)
        |
   Kafka (ingestion)  ZooKeeper (coordination)  Disk (SSD)
   ---- replicated & partitioned across cluster machines ----
```

### Key Takeaways

- TigerGraph is a **native** graph engine (C++), storing graphs physically as graphs for fast deep-link traversal.
- **MPP** parallelism operates both within a machine (cores) and across a cluster (machines), driven by the **BSP** superstep model.
- Data is **automatically hash-partitioned**; HA is achieved through a **replication factor** (commonly 2-3); the **partitioning factor** controls spread.
- Core services include **GSE** (storage), **GPE** (compute), **RESTPP**, the **GSQL server**, plus Kafka and ZooKeeper.
- GSQL queries are usually **compiled to C++ and installed** as REST endpoints; **Savanna** decouples storage and compute, and **TigerVector** adds native vector search for GraphRAG.
