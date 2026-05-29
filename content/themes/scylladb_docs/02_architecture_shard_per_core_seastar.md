# ScyllaDB
## 2. Architecture: Shard-per-Core, Seastar & Async I/O

ScyllaDB's performance edge comes from a single foundational decision: a **shared-nothing, shard-per-core architecture** built on the **Seastar** framework. This chapter explains how that design eliminates the contention that limits conventional databases.

### The Seastar Framework

**Seastar** is an open-source C++ framework for I/O-intensive asynchronous applications, created by the ScyllaDB team. Its core idea is the **thread-per-core (TPC)** model: instead of a pool of threads competing for shared data, Seastar runs **exactly one pinned thread per CPU core**, and each thread runs a **cooperative micro-task scheduler**.

Key Seastar mechanisms:

- **Futures and promises** — non-blocking continuations. A computation that must wait (for disk or network) returns a `future<>` and yields the core instead of blocking it.
- **Coroutines (C++20/C++23)** — modern syntactic sugar over futures, making async code read like sequential code.
- **Cooperative scheduling** — tasks are tiny and voluntarily yield; Seastar can run roughly **a million lambdas per core per second**.
- **Userspace I/O** — Seastar manages its own I/O scheduler and (where available) uses `io_uring`/AIO for direct, asynchronous disk access.

### Shard-per-Core (Shared-Nothing)

Each physical core is treated as an independent **shard** with its own private resources:

```
        ┌─────────────────────────────────────────────┐
        │                 ScyllaDB Node                 │
        │                                               │
        │  Core 0      Core 1      Core 2      Core N    │
        │  ┌──────┐    ┌──────┐    ┌──────┐    ┌──────┐  │
        │  │shard │    │shard │    │shard │    │shard │  │
        │  │cache │    │cache │    │cache │    │cache │  │
        │  │memtbl│    │memtbl│    │memtbl│    │memtbl│  │
        │  │ I/O  │    │ I/O  │    │ I/O  │    │ I/O  │  │
        │  └──────┘    └──────┘    └──────┘    └──────┘  │
        │     │ explicit message passing, no locks │     │
        └─────────────────────────────────────────────┘
```

Each shard owns a disjoint slice of the node's data and has its **own** cache, memtables, SSTables, and CPU/I/O schedulers. There is **no shared mutable state**, therefore **no locks** on the hot path. When one shard needs another shard's data, it sends an explicit **message** rather than touching shared memory.

This is the antithesis of Cassandra's multi-threaded, shared-everything JVM model where threads contend over data structures and the OS scheduler bounces work between cores, thrashing CPU caches.

### Data Placement Across Shards

A request enters at the node level, the **partition key is hashed**, and the resulting token determines:

1. Which **node(s)** hold the data (cluster-level routing).
2. Which **shard (core)** on that node owns the partition (intra-node routing).

**Shard-aware drivers** compute the owning shard client-side and open per-shard connections, so a query goes straight to the right core with zero internal hops. This is a major source of ScyllaDB's tail-latency advantage.

### Memory Management

ScyllaDB allocates the majority of node RAM at startup and partitions it across shards. Each shard manages its own memory with a custom allocator:

- **Row cache** — ScyllaDB's unified cache, replacing reliance on the OS page cache. It caches deserialized rows for fast reads.
- **Memtables** — in-memory write buffers, flushed to SSTables on disk.
- Memory is **dynamically rebalanced** between cache and memtables under pressure.

Because ScyllaDB controls its own cache, it avoids double-buffering and unpredictable page-cache eviction.

### The Unified I/O Scheduler

Seastar's I/O scheduler treats the disk as a shared resource budgeted across **scheduling groups** (compaction, query, commitlog, streaming, etc.). It measures disk capacity at setup time and **prioritizes** foreground reads over background compaction so that maintenance work never starves user queries. This is the foundation that later enables **workload prioritization** (Chapter 8).

### The Write Path (LSM-Tree)

ScyllaDB is a **log-structured merge-tree** store:

1. Write is appended to the **commitlog** (durability).
2. Write is applied to the in-memory **memtable**.
3. When the memtable fills, it is flushed to an immutable **SSTable** on disk.
4. **Compaction** later merges SSTables (see Chapter 6).

```
write → commitlog (durable) ─┐
                             ├→ memtable (RAM) ──flush──► SSTable (disk)
acknowledge to client ◄──────┘
```

### The Read Path

A read consults, in order: the **row cache**, then the **memtable**, then on-disk **SSTables** (using bloom filters, partition summaries, and index files to skip irrelevant SSTables). Modern releases (2025.4) introduce a **trie-based SSTable index format** (`ms`) that speeds lookups and reduces index memory overhead.

### Self-Tuning at Setup

The `scylla_setup` script and the iotune utility benchmark the machine and write tuned settings:

```bash
# Run once on a fresh node: tunes IRQ affinity, kernel params, disk, NIC
sudo scylla_setup

# Measure disk throughput/IOPS and write io_properties.yaml
sudo iotune --evaluation-directory /var/lib/scylla
```

### Verifying the Shard Layout

```bash
# Show CPU/shard topology and resource usage per shard
nodetool info

# Inspect how partitions distribute (per-shard cache, ops)
nodetool cfstats store.orders
```

### Key Takeaways

- ScyllaDB runs **one pinned thread per core** (Seastar TPC) with a cooperative, future/coroutine-based scheduler.
- The **shard-per-core, shared-nothing** design removes locks and cross-core contention; shards communicate by **explicit message passing**.
- Each shard owns its own **cache, memtables, SSTables, and I/O scheduler**; ScyllaDB manages memory and disk I/O directly instead of relying on the OS.
- **Shard-aware drivers** route requests straight to the owning core, cutting tail latency.
- The write path is an **LSM-tree** (commitlog → memtable → SSTable → compaction); reads use cache + bloom filters + trie-based indexes.
