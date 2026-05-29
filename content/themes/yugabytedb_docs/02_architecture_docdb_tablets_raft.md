# YugabyteDB
## 2. Architecture: DocDB, Tablets, Raft, YB-Master & YB-TServer

YugabyteDB's architecture is the source of its scalability, consistency, and resilience. This chapter dissects the storage engine (**DocDB**), how data is partitioned into **tablets**, how **Raft** keeps replicas consistent, and the roles of the two server processes: **YB-Master** and **YB-TServer**.

### Two Layers

Logically, the system has a **query layer** (parses and routes SQL/CQL) and a **storage layer** called **DocDB**. Both run inside every YB-TServer. DocDB is a distributed, transactional, document-oriented key-value store built on a heavily customized fork of **RocksDB** (an LSM-tree-based embedded KV store).

### DocDB Storage Engine

DocDB takes the open-source RocksDB and enhances it for distributed use:

- **Document model:** every SQL row or CQL row maps to a set of key-value entries. Composite keys encode the table, partition (hash), range columns, and column id.
- **MVCC with hybrid timestamps:** each write is versioned with a **HybridTime** (a combination of physical clock and logical Lamport counter), enabling consistent snapshots and distributed transactions without a global clock.
- **Custom compactions & TTL file expiry** for time-series workloads.
- **Block cache shared across tablets** in a TServer for memory efficiency.
- **Bloom filters and per-tablet WAL** (write-ahead log) replaced by the Raft log.

The internal encoding for a YSQL row looks conceptually like:

```
DocKey(hash, [primary key columns]) -> SubKey(column_id) -> { HybridTime: value }
```

### Tablets (Sharding)

A table's rows are automatically partitioned into **tablets** — contiguous, non-overlapping ranges of the key space. The mapping of a row to a tablet is **deterministic** based on the sharding strategy:

- **Hash sharding (default in YSQL & YCQL for the partition key):** a hash of the partition columns determines the tablet. Distributes load evenly; great for point lookups.
- **Range sharding:** rows are ordered by the key and split into ranges. Required for efficient range scans (`WHERE ts BETWEEN ...`, `ORDER BY`).

```sql
-- YSQL: force range sharding with ASC/DESC on the primary key
CREATE TABLE events (
    device_id INT,
    ts        TIMESTAMPTZ,
    payload   JSONB,
    PRIMARY KEY (device_id HASH, ts ASC)
);
```

Here `device_id` is hash-sharded across tablets while `ts` is range-ordered within each tablet — ideal for "all events for a device in a time window."

### Automatic Tablet Splitting

As tablets grow, YugabyteDB can split them automatically so load and storage stay balanced. Modes include:

- **Pre-splitting:** create N tablets up front via `SPLIT INTO n TABLETS` (hash) or `SPLIT AT VALUES (...)` (range).
- **Dynamic (automatic) splitting:** the YB-Master triggers a mid-point split when a tablet exceeds size thresholds.

```sql
CREATE TABLE big_table (id INT PRIMARY KEY, v TEXT)
  SPLIT INTO 24 TABLETS;        -- hash-sharded, pre-split

CREATE TABLE ordered_t (id INT, PRIMARY KEY (id ASC))
  SPLIT AT VALUES ((1000), (2000), (3000));  -- range-sharded
```

### Raft Replication

Each tablet has **R replicas** (R = replication factor) called **tablet peers**, hosted on different nodes/fault domains. These peers form a **Raft group**:

- They **elect a leader**; followers replicate the leader's log.
- A write is acknowledged once it is persisted to a **majority (quorum)** of peers.
- If the leader fails, a follower is elected leader within seconds — automatic failover.

Crucially, Raft is applied **per tablet**, not per cluster. A large cluster runs thousands of independent Raft groups, so leadership and write load spread across all nodes (unlike a single-Raft-group design).

**Write path:** client → tablet leader → append to Raft log → replicate to followers → quorum persists → apply to DocDB → ack client.

To tolerate **f** fault domains, set replication factor **RF = 2f + 1**:

| RF | Quorum | Failures tolerated |
|----|--------|--------------------|
| 3  | 2      | 1                  |
| 5  | 3      | 2                  |
| 7  | 4      | 3                  |

### YB-TServer (Tablet Server)

The **YB-TServer** is the data-plane workhorse:

- Hosts tablet peers (leaders and followers) and serves all reads/writes.
- Runs the YSQL (PostgreSQL backend) and YCQL query processes.
- Employs **cross-tablet intelligence**: shared block cache, shared throttled compactions, and shared log writes across tablets in the process.
- Reports heartbeats and tablet state to the YB-Masters.

Listens on `5433` (YSQL), `9042` (YCQL), `9000` (web UI), `9100` (RPC) by default.

### YB-Master

The **YB-Master** is the control plane and is **not on the data path**:

- Stores and replicates **system metadata** (tables, schemas, tablet-to-node mapping) — itself a Raft group of masters for HA.
- Coordinates **tablet assignment, load balancing, and automatic splitting**.
- Manages **DDL operations**, namespaces, roles, and cluster configuration.
- Runs background tasks like data placement enforcement and leader balancing.

A production cluster runs an **odd number of masters** (typically 3) for metadata HA, independent of how many TServers exist (often dozens to hundreds).

```bash
# Inspect cluster from the admin CLI
yb-admin --master_addresses m1:7100,m2:7100,m3:7100 list_all_tablet_servers
yb-admin --master_addresses m1:7100,m2:7100,m3:7100 list_tablets ysql.mydb mytable
```

### Consistency & Reads

By default reads are served by the **tablet leader**, guaranteeing **linearizable, strongly consistent** reads. For lower latency or scale, **follower reads** can be enabled to read slightly stale (bounded-staleness) data from local replicas — useful in multi-region setups.

```sql
-- Enable follower reads for a read-only transaction (YSQL)
SET yb_read_from_followers = true;
SET default_transaction_read_only = true;
SET yb_follower_read_staleness_ms = 30000;
```

### Putting It Together

```
        +-------------------+   +-------------------+   +-------------------+
        |     Node A        |   |     Node B        |   |     Node C        |
        | YB-Master (peer)  |   | YB-Master (peer)  |   | YB-Master (peer)  |
        | YB-TServer        |   | YB-TServer        |   | YB-TServer        |
        |  Tablet1 (Leader) |   |  Tablet1 (Follower)|  |  Tablet1 (Follower)|
        |  Tablet2 (Follower)|  |  Tablet2 (Leader) |   |  Tablet2 (Follower)|
        +-------------------+   +-------------------+   +-------------------+
```

Each tablet's three peers span three nodes; leadership is distributed so every node does useful work.

### Key Takeaways

- **DocDB** is a RocksDB-based, MVCC, document KV store using **HybridTime** for distributed consistency without a global clock.
- Tables are auto-sharded into **tablets** via **hash** or **range** sharding, with optional pre-splitting and automatic dynamic splitting.
- Replication uses **per-tablet Raft groups**; writes commit on a **majority quorum**, giving strong consistency and fast automatic failover.
- **YB-TServer** serves data and queries; **YB-Master** manages metadata and balancing off the data path.
- Set **RF = 2f + 1** to tolerate f fault-domain failures; default reads are linearizable, with optional bounded-staleness **follower reads**.
