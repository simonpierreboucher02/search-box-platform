# TiDB
## 2. Architecture: TiDB Server, TiKV, TiFlash, and PD

TiDB's power comes from a clean separation of responsibilities across four component types. This chapter dissects each one, how they communicate, and how data is physically organized.

### The Big Picture

```
            +-------------------+    +-------------------+
 MySQL ---> |   TiDB server     |    |   TiDB server     |  (stateless SQL layer)
 client     |  (SQL / compute)  |    |  (SQL / compute)  |
            +---------+---------+    +---------+---------+
                      |                        |
        +-------------+------------+-----------+--------------+
        |                          |                          |
   +----v-----+  Raft        +-----v----+  Raft         +-----v----+
   |  TiKV    |<------------>|  TiKV    |<------------->|  TiKV    |   (row storage)
   | (rows)   |              | (rows)   |               | (rows)   |
   +----------+              +----------+               +----------+
        |   learner replicas (async Raft)                    |
        +----------------------+-----------------------------+
                               |
                        +------v------+    +------------+
                        |  TiFlash    |    |    PD      |  (3+ nodes,
                        | (columns)   |    | (metadata, |   Raft-replicated)
                        +-------------+    |  TSO, sched)
                                          +------------+
```

### 1. TiDB Server (SQL Layer)

The **TiDB server** is a **stateless** process that speaks the MySQL protocol. Its responsibilities:

- **Connection handling & authentication** over the MySQL wire protocol (port `4000`).
- **SQL parsing** into an abstract syntax tree.
- **Optimization** — both **rule-based (RBO)** and **cost-based (CBO)** optimization, producing a distributed physical plan and deciding whether to read from TiKV or TiFlash.
- **Execution** — coordinating coprocessor requests to storage nodes, performing joins/aggregations that cannot be pushed down, and managing transactions (2PC coordinator).
- **DDL management** — one TiDB node acts as the **DDL owner** to serialize schema changes via TiDB's online, asynchronous schema change protocol.

Because it holds no data, you scale reads/writes by adding TiDB servers behind a load balancer (HAProxy, F5, or a cloud LB). The status/metrics port is `10080`.

### 2. TiKV (Distributed Row Store)

**TiKV** is a **distributed, transactional key-value engine** and the default storage. Key facts:

- Built on **RocksDB** for local on-disk storage.
- The whole key space is range-partitioned into **Regions** (~96 MiB). Each Region is a **Raft group** with (by default) **three replicas** on different nodes.
- Implements **distributed ACID transactions** using a Percolator-inspired two-phase commit (2PC) with **MVCC** (multi-version concurrency control) — each row version is tagged with a timestamp.
- Provides the **coprocessor** framework: TiDB pushes predicates, projections, and partial aggregations *down* to TiKV so filtering happens close to the data.
- SQL tables and indexes are encoded into ordered keys. A row is stored under a key like `t{tableID}_r{rowID}`, and a secondary index entry under `t{tableID}_i{indexID}{indexValue}`.

TiKV 8.5 added an **MVCC In-Memory Engine (IME)** that caches the latest row versions in memory and skips older ones, cutting scan time for hot data.

### 3. TiFlash (Columnar Analytical Engine)

**TiFlash** is the columnar storage extension that turns TiDB into a true HTAP system:

- It stores data in a **column-oriented** format, ideal for scanning few columns over many rows (analytics).
- Data is kept in sync from TiKV as **Raft Learner** replicas: TiFlash asynchronously replicates Raft logs and applies them, so its data is **strongly consistent** at read time (reads wait for the required log index — the *learner read* / raft-index check). You enable a TiFlash replica per table with `ALTER TABLE ... SET TIFLASH REPLICA n`.
- Provides an **MPP (Massively Parallel Processing)** engine that distributes joins and aggregations across TiFlash nodes using `ExchangeSender`/`ExchangeReceiver` operators.
- Workload isolation: OLAP queries hit TiFlash, OLTP queries hit TiKV, so analytics do not steal resources from transactions.

### 4. PD (Placement Driver)

**PD** is the **brain** of the cluster. It is itself a small Raft-replicated cluster (typically 3 nodes for HA). PD provides:

- **Cluster metadata** — the mapping of Regions to TiKV/TiFlash nodes and overall topology.
- **TSO (Timestamp Oracle)** — PD hands out globally unique, monotonically increasing timestamps used for MVCC and transaction ordering. The PD **leader** allocates TSOs; in 8.5 followers can serve some Region requests and TSO RPC has parallel modes to reduce leader load.
- **Scheduling** — PD reads heartbeats from TiKV and issues commands to **balance Regions**, add/remove replicas, and split/merge Regions to keep load even and honor placement rules.
- **Dashboard** — the **TiDB Dashboard** UI is served by PD (default port `2379`).

### Communication and Ports

| Component | Default service port | Status/metrics port |
|-----------|----------------------|---------------------|
| TiDB server | 4000 (MySQL) | 10080 |
| PD | 2379 (client) / 2380 (peer) | 2379 |
| TiKV | 20160 | 20180 |
| TiFlash | 9000 / 3930 (coproc) | 8234 / 8123 |
| Prometheus | 9090 | — |
| Grafana | 3000 | — |

### Raft and Multi-Raft

A single Raft group elects a **leader** that handles reads/writes for its Region; **followers** replicate the log and can be promoted on failure. Because the cluster has thousands of Regions, TiDB runs **Multi-Raft**: every node is leader for some Regions and follower for others, spreading load evenly. A write is committed once a **majority** (e.g., 2 of 3) of replicas persist it, which is why three replicas tolerate one failure with no data loss.

### Placement and Scheduling Example

You can influence data placement with **placement rules** (e.g., keep replicas in specific regions/zones):

```sql
CREATE PLACEMENT POLICY eu_only CONSTRAINTS="[+region=eu-west-1]";
ALTER TABLE accounts PLACEMENT POLICY = eu_only;
```

Inspect Regions and stores directly:

```sql
SHOW TABLE accounts REGIONS;
```

```bash
# Using the PD control tool
tiup ctl:v8.5.4 pd -u http://127.0.0.1:2379 store
tiup ctl:v8.5.4 pd -u http://127.0.0.1:2379 region
```

### Why This Architecture Matters

- **Compute scales independently of storage** — add TiDB servers for more QPS, add TiKV for more capacity/throughput.
- **Failure is local** — a lost node only affects the Regions it led, and Raft re-elects leaders in seconds.
- **One copy of truth, two shapes** — TiKV (rows) and TiFlash (columns) stay consistent via Raft, enabling HTAP without ETL.

### Key Takeaways

- **TiDB server** = stateless SQL/compute; **TiKV** = transactional row storage; **TiFlash** = columnar analytical storage; **PD** = metadata, timestamps (TSO), and scheduling.
- Data is range-partitioned into **Regions**, each a **Raft group** with three replicas; thousands of groups run as **Multi-Raft**.
- TiFlash replicas are **Raft Learners** kept strongly consistent, enabling isolated, MPP-accelerated analytics.
- **PD** is a 3-node Raft cluster that is the brain: it allocates timestamps and continuously balances the cluster.
- Knowing the **ports** and **component roles** is essential for deployment, monitoring, and troubleshooting.
