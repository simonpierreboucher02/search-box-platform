# CockroachDB
## 2. Distributed Architecture (Ranges, Replicas, Raft, KV)

CockroachDB's resilience and scalability come from a carefully layered architecture. This chapter goes under the hood: how data is stored as key-value pairs, split into **ranges**, replicated with **Raft**, and distributed automatically across nodes.

### The Layered Architecture

A request flows top-to-bottom through five layers:

| Layer | Job |
|-------|-----|
| **SQL** | Translate SQL into key-value operations |
| **Transactional** | ACID semantics, serializable isolation, transaction conflict resolution |
| **Distribution** | Present a single sorted keyspace; route to the correct range |
| **Replication** | Keep ranges consistent across nodes via Raft consensus |
| **Storage** | Read/write KV data on disk via the **Pebble** storage engine |

### Everything Is a Key-Value Map

CockroachDB stores all data in a single **monolithic, sorted map of key-value pairs**. SQL tables, secondary indexes, and individual rows are all encoded into this keyspace. For example, a row's key encodes the table ID, the index ID, and the primary key columns; the value encodes the remaining column data.

Because the keyspace is sorted, range scans (e.g., `WHERE id BETWEEN 100 AND 200`) map to contiguous reads, which is efficient.

### Ranges: The Unit of Data

The giant keyspace is divided into **ranges** — contiguous, non-overlapping chunks of the key-space. A range is the **lowest-level unit of replication and distribution**.

- Default target range size is around **512 MiB**.
- When a range grows too large, it **splits** into two ranges.
- When adjacent ranges are small, they may **merge**.
- A special set of **meta ranges** acts as a distributed index mapping keys to the ranges (and nodes) that hold them, so any node can find any key.

```sql
-- Inspect how a table is split into ranges
SHOW RANGES FROM TABLE accounts;

-- See ranges for a specific index
SHOW RANGES FROM INDEX accounts@accounts_pkey;
```

### Nodes, Stores, and Replicas

- A **node** is a single running `cockroach` process.
- Each node has one or more **stores** (typically one per physical disk).
- Each store holds many **replicas** — copies of ranges.

By default, every range is replicated to **3 nodes** (the `num_replicas` setting), so the cluster can lose one node and still serve all data. For surviving larger failures you increase the replication factor (e.g., 5 replicas to survive 2 simultaneous failures).

### Raft: Consensus per Range

Each range's replicas form a **Raft group**. Raft elects one replica as the **leader** that coordinates all writes for that range. The others are **followers**.

A write must be accepted by a **quorum (majority)** of replicas before it is committed:

- 3 replicas → quorum of **2** → survives **1** failure.
- 5 replicas → quorum of **3** → survives **2** failures.

This is why replication factors are odd numbers. Because consensus is **per range**, a single 10-node cluster runs thousands of independent Raft groups simultaneously, spreading leadership and load across the cluster.

### Leaseholders: Optimizing Reads

For each range, one replica holds the **leaseholder** role. The leaseholder:

- Serves all **reads** for the range without needing a Raft round-trip (it knows it has the latest committed data).
- Coordinates **writes**, proposing them to the Raft group.

The leaseholder and the Raft leader are usually **co-located** for efficiency, but they are distinct concepts. The leaseholder is the key concept for **latency**: placing leaseholders near your users reduces read latency, which is central to multi-region tuning.

```sql
-- See which node is the leaseholder for each range
SHOW RANGES FROM TABLE accounts WITH DETAILS;
```

### Distribution and Rebalancing

CockroachDB continuously rebalances replicas to:

- Keep load and storage balanced across nodes.
- Respect **replication zone constraints** (e.g., "keep replicas in region X").
- Recover from node failures by **up-replicating** ranges that lost a replica.

This is automatic. When you add a node, CockroachDB gradually moves replicas to it. When a node dies, after a timeout (`server.time_until_store_dead`, default 5 minutes) its replicas are re-created elsewhere.

### Replication Zones

You control placement with **zone configurations**, which can be applied at cluster, database, table, index, or partition level:

```sql
-- Increase replication factor for a critical table
ALTER TABLE accounts CONFIGURE ZONE USING num_replicas = 5;

-- Constrain replicas to specific regions
ALTER DATABASE bank CONFIGURE ZONE USING
    constraints = '{"+region=us-east": 1, "+region=us-west": 1}',
    num_replicas = 5;

-- View the effective zone config
SHOW ZONE CONFIGURATION FROM TABLE accounts;
```

### The DistSQL Execution Engine

For queries that touch data spread across many nodes, CockroachDB uses **Distributed SQL (DistSQL)**. Instead of pulling all rows to one node, it pushes computation (filters, aggregations, joins) **to the nodes that hold the data**, then combines partial results. This minimizes network traffic for large scans and aggregations.

### Time and Consistency: Hybrid Logical Clocks

Distributed transactions need a notion of order without a perfect global clock. CockroachDB uses **Hybrid Logical Clocks (HLC)** — a combination of physical wall-clock time and logical counters — to order events across nodes. A configured **maximum clock offset** (`--max-offset`, default 500ms) bounds clock skew; nodes that drift beyond it self-terminate to preserve consistency.

### Putting It Together: Anatomy of a Write

1. SQL layer turns an `UPDATE` into KV writes.
2. The transactional layer wraps them in a transaction with a timestamp from the HLC.
3. The distribution layer finds the **range(s)** and their **leaseholders**.
4. Each leaseholder proposes the write to its **Raft group**.
5. A **quorum** of replicas durably appends the write to their Raft logs.
6. The write is committed and acknowledged to the client.

### Key Takeaways

- All data lives in one **sorted KV map**, split into **~512 MiB ranges**.
- Each range is **replicated 3x by default** and kept consistent by its own **Raft group**.
- Writes need a **quorum**; odd replication factors determine fault tolerance (3 → survive 1, 5 → survive 2).
- The **leaseholder** serves fast reads and coordinates writes — its placement drives latency.
- CockroachDB **automatically distributes and rebalances** ranges; **zone configs** let you control placement.
- **DistSQL** pushes computation to data, and **HLC** clocks provide consistent ordering across nodes.
