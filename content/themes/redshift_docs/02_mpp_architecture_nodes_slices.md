# Amazon Redshift
## 2. MPP Architecture: Leader, Compute Nodes, Slices, RA3 and Serverless

### The MPP Model

Amazon Redshift is built on a **massively parallel processing (MPP)**
architecture. A query is decomposed into steps that run **simultaneously**
across many processing units (slices), each operating on a different shard of
the data. Throughput scales roughly linearly as you add compute, because each
unit does an independent slice of the work and results are merged at the end.

```text
                       ┌──────────────────┐
   Client / BI ───────▶│   Leader Node    │  (parses, optimizes, compiles,
                       │  (no client data)│   aggregates final results)
                       └─────────┬────────┘
              ┌──────────────────┼──────────────────┐
              ▼                  ▼                  ▼
        ┌───────────┐     ┌───────────┐     ┌───────────┐
        │ Compute 1 │     │ Compute 2 │     │ Compute N │
        │ slices... │     │ slices... │     │ slices... │
        └───────────┘     └───────────┘     └───────────┘
              │                  │                  │
              └──────── Redshift Managed Storage (S3) ───────┘
```

### Leader Node

The **leader node** is the brain of a provisioned cluster. It:

- Receives client connections (JDBC/ODBC/Data API) over the PostgreSQL wire
  protocol.
- **Parses** SQL and builds an optimized **query execution plan**.
- **Compiles** the plan into C++ machine code, **caches** that code, and
  **distributes** it to compute nodes.
- Coordinates execution and performs the **final aggregation/merge** of
  intermediate results returned by compute nodes.
- Stores catalog metadata and runs leader-only functions.

The leader node does **not** store user table data and is not directly billed
as a separate node in most node configurations (single-node clusters run
leader and compute roles on one machine).

### Compute Nodes

**Compute nodes** do the heavy lifting: scanning, filtering, joining,
aggregating, and sorting their portion of the data. They execute the compiled
query segments the leader sends, exchange intermediate data with each other
over a high-speed network when redistribution is required, and send partial
results back to the leader.

A cluster's processing power scales with the number and size of compute nodes.

### Slices

Each compute node is divided into **slices**. A slice receives a portion of
the node's **memory and disk**, and processes a portion of the workload in
parallel with the other slices. The number of slices per node depends on the
node type. **Data distribution (DISTKEY/DISTSTYLE) determines which slice owns
each row**, which is why distribution design directly impacts parallelism and
data movement.

```sql
-- Inspect node and slice topology
SELECT node, slice, type FROM stv_slices ORDER BY node, slice;

-- See how a table's rows are distributed across slices (skew check)
SELECT slice, COUNT(*) AS rows
FROM stv_blocklist b
JOIN stv_tbl_perm p ON b.tbl = p.id
WHERE p.name = 'sales'
GROUP BY slice ORDER BY slice;
```

### RA3 Nodes and Redshift Managed Storage

**RA3** is the current-generation provisioned node family. Its defining
feature is **Redshift Managed Storage (RMS)**, which **separates compute from
storage**:

- You size the cluster by **compute need** (number/size of RA3 nodes).
- You pay for **managed storage** based on how much you actually store, billed
  per GB-month, independent of node count.
- **Hot blocks** (frequently accessed) are cached on each node's local **SSD**;
  **cold blocks** live in an **S3-backed RMS layer** and are fetched on demand.

This decoupling means you can add storage without adding compute and vice
versa, eliminating the old DC2 tradeoff of paying for storage and compute as a
fixed bundle.

| RA3 node type   | vCPU | Memory  | Typical use                        |
|-----------------|------|---------|------------------------------------|
| ra3.xlplus      | 4    | 32 GiB  | Small/entry RA3 clusters           |
| ra3.4xlarge     | 12   | 96 GiB  | Mid-size production warehouses      |
| ra3.16xlarge    | 48   | 384 GiB | Large, high-concurrency workloads  |

(Exact specs evolve; always confirm current values in the AWS console/docs.)

> **DC2** nodes are the legacy family with storage fixed to local SSD; new
> deployments should use RA3 or Serverless.

### Redshift Serverless

**Redshift Serverless** removes cluster management entirely. Instead of nodes
you provision **capacity in RPUs (Redshift Processing Units)**, where each RPU
provides **16 GB of memory** and proportional compute. Key characteristics:

- **Base capacity** is configurable from **4 to 1024 RPUs** (a `Workgroup`
  setting). A **Namespace** holds your databases, snapshots, and security
  config.
- Compute **auto-scales** with workload demand up to an optional **MaxRPU**
  ceiling; higher MaxRPU can raise throughput for spiky loads.
- **Billing is per second of active RPU usage** (RPU-hours) with a **60-second
  minimum** per query session; **you are not billed when idle**.
- Capacity automatically **pauses** when there is no activity and resumes on
  the next query.
- **Serverless Reservations** can lower compute cost (up to ~24% for 1-year,
  up to ~45% for 3-year terms, depending on commitment).

```text
Namespace  = data + identity (databases, users, KMS keys, snapshots)
Workgroup  = compute config (base RPU, max RPU, VPC, security group)
```

### Concurrency Scaling (Provisioned)

For provisioned clusters, **concurrency scaling** transparently adds extra
"burst" cluster capacity during spikes in concurrent read (and, with auto
WLM, write) queries, then removes it when the spike subsides. You accrue free
credits and pay only for active burst time beyond them.

### Query Lifecycle Summary

1. Client sends SQL to the leader node.
2. Leader parses, optimizes, and compiles the plan into machine code.
3. Compiled segments are distributed to compute nodes.
4. Slices scan local data; nodes redistribute/broadcast as needed for joins.
5. Partial results stream back to the leader for final merge.
6. Leader returns the result set to the client.

### Choosing Provisioned vs. Serverless

| Factor                         | Provisioned (RA3)        | Serverless              |
|--------------------------------|--------------------------|-------------------------|
| Workload pattern               | Steady, predictable      | Spiky, intermittent     |
| Capacity control               | Fine-grained node sizing | Base/Max RPU            |
| Idle cost                      | Pay while running        | No charge when idle     |
| Operational overhead           | Some (sizing, WLM)       | Minimal                 |
| Best for                       | 24/7 BI, large estates   | Dev, bursty, new teams  |

### Key Takeaways

- Redshift's **MPP** design splits work across **compute nodes** and their
  **slices** for parallel, near-linear scaling.
- The **leader node** plans, compiles, and merges; it holds no user table data.
- **RA3 + RMS** decouples compute from storage, caching hot blocks on SSD and
  keeping cold data in S3-backed managed storage.
- **Serverless** abstracts nodes into **RPUs (16 GB each)**, auto-scaling and
  billing per second only while active.
- **Distribution design controls slice ownership**, so it is central to MPP
  performance and to minimizing cross-node data movement.
