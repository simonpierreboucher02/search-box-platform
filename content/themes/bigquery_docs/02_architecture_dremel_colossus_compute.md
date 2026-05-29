# Google BigQuery
## 2. Architecture: Dremel, Colossus & the Separation of Storage and Compute

### The Central Design Principle

BigQuery's architecture rests on one foundational idea: **the complete separation of storage and compute**. In a traditional warehouse, CPUs and disks are bolted together on the same machine, so scaling one forces you to scale (and pay for) the other. BigQuery decouples them entirely. **Storage** lives in one distributed system, **compute** in another, and they communicate over an extremely fast network. You can store dozens of petabytes without provisioning a single extra core, and you can throw thousands of cores at a single query without changing your storage footprint.

BigQuery is built on a stack of battle-tested Google internal technologies, each handling one layer:

| Layer | Technology | Role |
|-------|-----------|------|
| Compute / query engine | **Dremel** | Executes SQL queries via a distributed execution tree |
| Distributed storage | **Colossus** | Google's next-gen distributed file system |
| Columnar storage format | **Capacitor** | Proprietary columnar format (replaced ColumnIO in 2016) |
| Cluster orchestration | **Borg** | Allocates hardware (the precursor to Kubernetes) |
| Network fabric | **Jupiter** | Petabit-scale network connecting storage and compute |
| Data movement | **Shuffle** | In-memory layer that redistributes data between query stages |

### Dremel: The Query Engine

**Dremel** is the multi-tenant compute cluster that turns SQL into results. When you submit a query, Dremel compiles it into an **execution tree**:

- The **root server (mixer)** receives the query and breaks it into smaller pieces.
- **Intermediate mixers** further subdivide and aggregate.
- The **leaf nodes**, called **slots**, do the actual work: reading column data from Colossus and performing computation.

A **slot** is BigQuery's unit of compute — essentially a virtual CPU with associated memory. A single complex query can fan out across thousands of slots running in parallel. This **massively parallel processing (MPP)** model is why BigQuery can scan a terabyte in seconds.

```
                 ┌─────────────┐
                 │ Root Mixer  │   (receives SQL, plans tree)
                 └──────┬──────┘
            ┌───────────┼───────────┐
       ┌────▼───┐  ┌────▼───┐  ┌────▼───┐
       │ Mixer  │  │ Mixer  │  │ Mixer  │  (aggregate partial results)
       └───┬────┘  └───┬────┘  └───┬────┘
      ┌────┼────┐      │           │
   ┌──▼─┐ ┌─▼──┐ ... (thousands of slots / leaf nodes)
   │Slot│ │Slot│       read from Colossus, compute
   └────┘ └────┘
```

Because Dremel is **multi-tenant**, slots are dynamically shared across all of Google's customers (in the on-demand model) or reserved for you (in the capacity model).

### Colossus: The Storage Layer

**Colossus** is Google's distributed file system and the successor to GFS (Google File System). It handles:

- **Replication** — data is automatically replicated for durability across hardware.
- **Recovery** — failed disks/machines are transparently handled.
- **Distributed management** — files are spread across countless machines.

Crucially, because compute (Dremel) and storage (Colossus) are separate systems, **growing your data does not require adding compute**, and large queries do not require provisioning more storage. This is the economic core of BigQuery: you avoid paying the "compute tax" for simply storing data.

### Capacitor: Columnar Storage

Inside Colossus, BigQuery stores table data in **Capacitor**, a proprietary **columnar** format. Instead of storing rows together, each **column is stored separately**. This delivers two big wins:

1. **Better compression** — values within a column are similar (same type, often repetitive), so they compress extremely well.
2. **Less data read** — a query that touches 3 of 100 columns only reads those 3 columns from disk. This is precisely why `SELECT *` is expensive and `SELECT col1, col2` is cheap.

Capacitor also applies optimizations like dictionary encoding, run-length encoding, and reordering rows to improve compression.

### Jupiter: The Network

For separated storage and compute to work, the network between them must be extraordinarily fast — otherwise reading data would be the bottleneck. Google's **Jupiter** network provides **petabit-per-second** bandwidth across a data center, making it feasible for thousands of slots to stream column data from Colossus in real time. Jupiter is what makes "separated but fast" possible.

### Shuffle: Moving Data Between Stages

Many queries (joins, `GROUP BY`, `ORDER BY`) require redistributing data between stages of the execution tree. BigQuery's **shuffle** layer uses in-memory storage backed by the Jupiter network to move intermediate results between slots extremely quickly. Shuffle decouples the producers (one stage) from the consumers (the next stage), allowing the engine to scale stages independently and recover gracefully from stragglers.

### Borg: Orchestration

**Borg** is Google's large-scale cluster management system (the ancestor of Kubernetes). It allocates the physical hardware on which mixers and slots run, handling fault tolerance, scheduling, and resource isolation across Google's fleet.

### Putting It Together: The Life of a Query

1. You submit a SQL query through the API/Console/CLI.
2. The query reaches a **root mixer** in Dremel, which parses and plans it into an execution tree.
3. **Borg** allocates the needed slots.
4. **Slots** read only the relevant **columns** (Capacitor) of the relevant **partitions** from **Colossus**, over the **Jupiter** network.
5. Intermediate results pass through **shuffle** between tree stages.
6. Mixers aggregate partial results up the tree.
7. The final result is returned to you, and slots are released.

### Why This Architecture Wins

- **Elastic scale** — compute scales per query without pre-provisioning.
- **No storage/compute coupling** — store petabytes cheaply, query intensively only when needed.
- **High concurrency** — multi-tenant slot pools share Google's massive fleet.
- **Durability** — Colossus replication is automatic and invisible.
- **Cost transparency** — columnar storage makes "bytes scanned" predictable and controllable.

### Key Takeaways

- BigQuery's superpower is the **decoupling of storage (Colossus) and compute (Dremel)** connected by the **Jupiter** network.
- **Dremel** executes queries as a distributed tree; the leaf workers are **slots** (the unit of compute).
- **Capacitor** stores data **column-by-column**, enabling strong compression and read-only-what-you-need queries.
- **Shuffle** moves intermediate data between query stages in memory over Jupiter.
- **Borg** orchestrates hardware allocation behind the scenes.
- This architecture is why BigQuery is serverless, elastic, and bills storage and compute independently.
