# Memgraph
## 2. Architecture and Storage Modes

Memgraph is engineered as an **in-memory-first** graph engine. The entire working graph is held in RAM as native C++ data structures, while durability is layered on top through **snapshots** and a **write-ahead log (WAL)**. Understanding the architecture and the three storage modes is the key to choosing the right tradeoff between consistency, speed, and cost.

### High-Level Architecture

```
        Bolt clients (drivers, Lab, mgconsole)
                       |
                 +-----------+
                 |  Bolt /   |   port 7687
                 |  network  |
                 +-----------+
                       |
            +----------------------+
            |   Query engine       |  parse -> plan -> execute
            |  (Cypher, cost-based)|
            +----------------------+
                       |
            +----------------------+
            |   Storage engine     |  nodes, edges, indexes
            |  (in-memory graph)   |  skip lists, deltas (MVCC)
            +----------------------+
                  |            |
           +-----------+  +-----------+
           | Snapshots |  |   WAL     |   durability on disk
           +-----------+  +-----------+
```

Clients connect over **Bolt**. The **query engine** parses Cypher, builds a **cost-based query plan** (inspect it with `EXPLAIN` / `PROFILE`), and executes it against the **storage engine**. The storage engine keeps the graph in memory and writes durability artifacts to disk.

### In-Memory Data Structures

Memgraph stores nodes and relationships as in-memory objects connected by direct pointers, which is what makes traversals fast — following a relationship is a pointer dereference, not a JOIN. Indexes and unique constraints are backed by **skip lists**, a probabilistic, concurrent, ordered data structure that supports fast lookups and range scans while allowing concurrent reads and writes.

### MVCC and Deltas

In transactional mode, Memgraph implements **multi-version concurrency control (MVCC)**. Every modification creates a **Delta** object describing the change. Deltas let concurrent transactions see a consistent snapshot of the graph without blocking readers, and they are the basis for **ACID** guarantees and the write-ahead log. A background **garbage collector** reclaims deltas and objects that are no longer visible to any active transaction.

### The Three Storage Modes

Memgraph supports three storage modes. Switch at runtime with `STORAGE MODE`:

```cypher
STORAGE MODE IN_MEMORY_ANALYTICAL;
SHOW STORAGE INFO;
```

#### IN_MEMORY_TRANSACTIONAL (default)

The default mode. It favors **strongly consistent ACID transactions**, creating a Delta on every change and recording each modification in the WAL before applying it. Periodic snapshots and WAL are enabled. Use this for production OLTP, anything that needs durability and isolation, and concurrent writers.

#### IN_MEMORY_ANALYTICAL

This mode **drops per-transaction Deltas and automatic WAL/snapshots** to accelerate bulk import and analysis. There are no periodic snapshots and no write-ahead logging, so it offers no ACID guarantees beyond snapshots you create manually:

```cypher
CREATE SNAPSHOT;
```

It dramatically lowers memory overhead and speeds up large imports (no MVCC bookkeeping). Use it for **initial bulk loading** and **read-heavy analytics**, then switch back to transactional mode for serving. Because there is no isolation, avoid concurrent conflicting writes in this mode.

#### ON_DISK_TRANSACTIONAL

This mode provides the same ACID semantics as `IN_MEMORY_TRANSACTIONAL` but stores data on **disk (SSD/HDD)** via an embedded key-value store, trading performance for lower cost when the dataset exceeds available RAM. It remains **experimental** and lacks several production-grade features, so it is **not recommended for production**.

| Mode | ACID | WAL/Snapshots | Speed | Memory | Use case |
|------|------|---------------|-------|--------|----------|
| IN_MEMORY_TRANSACTIONAL | Yes | Automatic | High | High | Production serving / OLTP |
| IN_MEMORY_ANALYTICAL | No (manual snapshot) | Manual only | Highest | Lowest | Bulk import / analytics |
| ON_DISK_TRANSACTIONAL | Yes | On disk | Lower | Low RAM | Large data, cost-sensitive (experimental) |

### Durability: Snapshots and WAL

- **Snapshot** — a full point-in-time copy of the in-memory graph written to disk. On startup Memgraph recovers from the latest snapshot.
- **Write-ahead log (WAL)** — an append-only log of deltas applied since the last snapshot, replayed on recovery to bring the database up to date.

Relevant configuration flags:

```bash
--storage-snapshot-interval-sec=300        # periodic snapshot cadence
--storage-snapshot-on-exit=true            # snapshot when shutting down
--storage-wal-enabled=true                 # enable write-ahead logging
--storage-snapshot-retention-count=3       # how many snapshots to keep
--data-directory=/var/lib/memgraph         # where durability files live
```

### Memory Management

Because the graph lives in RAM, capacity planning is critical. Set a hard ceiling with:

```bash
--memory-limit=8192     # megabytes; 0 = auto (use most of system RAM)
```

When the limit is reached, allocations fail rather than letting the OS thrash or OOM-kill the process. The 3.x line added **per-database memory tracking**, attributing each allocation to one of three categories: **graph storage**, **vector index embeddings**, and **query execution**. You can also cap a single query's memory with `QUERY MEMORY LIMIT`.

```cypher
MATCH p=(a)-[*..5]-(b) RETURN p
QUERY MEMORY LIMIT 2GB;
```

### Workload Isolation in One Engine

A defining trait of Memgraph is running **transactional and analytical workloads in one database**. You can serve live queries in transactional mode while periodically switching to analytical mode (or using a read replica) for heavy graph analytics, avoiding a separate OLAP system.

### Key Takeaways

- Memgraph keeps the **entire graph in RAM** with pointer-connected nodes/edges; **skip lists** back indexes and constraints.
- **MVCC via Delta objects** provides ACID isolation in transactional mode and feeds the WAL.
- Three storage modes: **IN_MEMORY_TRANSACTIONAL** (default, durable), **IN_MEMORY_ANALYTICAL** (fast import/analytics, no auto-durability), **ON_DISK_TRANSACTIONAL** (experimental, low RAM).
- Durability is achieved with **snapshots + WAL**; configure interval, retention, and data directory.
- Always set **`--memory-limit`**; the 3.x line tracks memory by graph, vector, and query categories.
- Switch modes with `STORAGE MODE`; create manual snapshots in analytical mode with `CREATE SNAPSHOT`.
