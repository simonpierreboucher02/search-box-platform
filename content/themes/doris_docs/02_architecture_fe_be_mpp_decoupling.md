# Apache Doris
## 2. Architecture: Frontend, Backend, MPP, and Storage-Compute Decoupling

Apache Doris supports two deployment architectures: the classic
**compute-storage coupled** mode (two process types, FE and BE) and, since
**version 3.0**, a cloud-native **compute-storage decoupled** mode that adds a
shared storage layer and a stateless Meta Service.

### Coupled Architecture: Frontend and Backend

In the coupled mode there are exactly two core processes.

```text
        MySQL client / JDBC / BI
                  |
        +---------v----------+        Replicated edit log (BDB JE / Raft-like)
        |   FE (Java)        |<-------------------------------+
        |  Leader/Follower/  |                                |
        |  Observer          |---------------+----------------+
        +---------+----------+               |
                  |  query plan fragments     |  metadata
        +---------v----------+   +-----------v---------+   +-----------+
        |   BE (C++)         |   |   BE (C++)          |   |   BE      |
        |  tablets/replicas  |   |  tablets/replicas   |   |  tablets  |
        |  local storage     |   |  local storage      |   |  local    |
        +--------------------+   +---------------------+   +-----------+
```

#### Frontend (FE)

The **FE** is a Java process responsible for:

- **Request access** — Accepts MySQL-protocol connections.
- **Query parsing & planning** — The **Nereids** cost-based optimizer turns SQL
  into a distributed physical plan.
- **Metadata management** — Catalogs, databases, tables, schemas, partitions,
  and tablet locations. Metadata is persisted in an embedded **BDB JE** store and
  replicated via an edit log.
- **Cluster coordination** — Node management, load balancing, and scheduling.

FE nodes have three roles:

| FE Role | Participates in election | Receives metadata | Purpose |
|---------|--------------------------|-------------------|---------|
| **Leader (Master)** | Yes (is the elected leader) | Writes | Single writable metadata source |
| **Follower** | Yes | Synchronous replica | HA + can be elected leader |
| **Observer** | No | Asynchronous replica | Scale read/metadata throughput |

A production cluster typically runs **3 Followers** (an odd number for quorum)
and adds **Observers** to scale read concurrency without slowing metadata writes.

#### Backend (BE)

The **BE** is a C++ process responsible for:

- **Data storage** — Columnar data organized into tablets, rowsets, and segments
  on local disks (`storage_root_path`).
- **Query execution** — Runs plan fragments using the vectorized engine.
- **Replication & reliability** — Each tablet has multiple replicas across BEs,
  kept consistent via a multi-replica quorum protocol.

BEs are largely **stateless from the metadata perspective** — the FE owns the
authoritative metadata and tells each BE which tablets it holds.

### MPP Execution Model

A query flows through Doris as follows:

1. **Parse & analyze** — FE validates SQL against the catalog.
2. **Optimize** — Nereids applies rule-based and cost-based transformations
   (join reorder, predicate pushdown, MV rewrite, runtime filters).
3. **Fragment** — The plan is split into **plan fragments** that can run in
   parallel and across nodes; fragments are connected by **data exchange** nodes
   (shuffle, broadcast, gather).
4. **Schedule** — Fragments are dispatched to BEs holding the relevant tablets.
5. **Execute in parallel** — Each BE scans its tablets and runs operators
   (scan → filter → join → aggregate) in a vectorized pipeline.
6. **Exchange & merge** — Intermediate results are shuffled between BEs; the
   final fragment gathers results back to the FE, which returns them to the client.

This **scatter-gather, parallel-everywhere** model is what "MPP" means: more BEs
generally means more throughput and lower latency for large scans.

### Data Distribution: Partitions, Buckets, Tablets

- A table is divided into **partitions** (typically by date/range or list).
- Each partition is split into **buckets** by `DISTRIBUTED BY HASH(...)` or
  `RANDOM`.
- Each bucket is a **tablet** — the atomic unit of storage, replication, and
  scheduling.

```text
Table
 └─ Partition (p202605)
     └─ Bucket 0 ──► Tablet (replica on BE1, BE2, BE3)
     └─ Bucket 1 ──► Tablet (replica on BE2, BE3, BE4)
     └─ ...
```

### Compute-Storage Decoupled Architecture (3.0+)

Starting in **version 3.0**, Doris offers a cloud-native mode with **three logical
layers**:

```text
        +----------------------+   +----------------------+
        |  Compute Cluster A   |   |  Compute Cluster B   |   <- stateless BEs
        |  (BEs, local cache)  |   |  (BEs, local cache)  |
        +----------+-----------+   +----------+-----------+
                   |                          |
                   +------------+-------------+
                                |
                   +------------v-------------+
                   |     Meta Service (MS)    |   <- stateless metadata layer
                   |  schemas, rowset meta,   |
                   |  transactions            |
                   +------------+-------------+
                                |
                   +------------v-------------+
                   |   Shared Storage          |  <- S3/OSS object storage or HDFS
                   |   (full dataset, 1 copy)  |
                   +---------------------------+
```

Key properties of the decoupled mode:

- **Meta Service (MS)** — A new stateless, horizontally scalable module that
  serves metadata (database/table info, schemas, rowset meta, transactions). In
  3.0 all BE metadata and part of FE metadata moved here.
- **Stateless BEs** — BEs no longer persist the authoritative data; they execute
  plans and keep a **local cache** of hot data and tablet meta to accelerate
  queries.
- **Shared storage** — The full dataset lives once in **object storage (S3/OSS)
  or HDFS**, instead of as three local replicas.
- **Compute clusters** — Multiple independent BE pools can share the same data,
  enabling **read/write isolation** and **workload isolation** (e.g., separate
  clusters for ingestion vs. BI).

Because data is stored once in cheap shared storage rather than three local
replicas, Doris reports up to a **~90% storage cost reduction** versus the coupled
three-replica setup, with elastic, independent scaling of compute.

### Choosing an Architecture

| Factor | Coupled | Decoupled (3.0+) |
|--------|---------|------------------|
| Storage cost | Higher (3 replicas) | Lower (single copy in object store) |
| Elasticity | Scale FE/BE together | Scale compute independently |
| Operational complexity | Simplest (FE + BE only) | Adds Meta Service + object store |
| Workload isolation | Limited | Native via compute clusters |
| Best for | On-prem, simple clusters | Cloud, elastic, multi-tenant |

### Key Takeaways

- The classic Doris cluster has **two roles**: **FE (Java)** for SQL/metadata and
  **BE (C++)** for storage and execution — no external dependencies.
- **FE roles** are **Leader, Follower (electable, synchronous), and Observer
  (read-scaling, asynchronous)**; run 3 Followers for HA.
- Queries run as an **MPP scatter-gather** plan: fragments execute in parallel on
  BEs and exchange data via shuffle/broadcast.
- Data is sharded into **partitions → buckets → tablets**, the atomic units of
  replication and scheduling.
- **Version 3.0 adds a compute-storage decoupled mode** with a stateless
  **Meta Service** and **shared object/HDFS storage**, cutting storage cost up to
  ~90% and enabling independent compute scaling and workload isolation.
