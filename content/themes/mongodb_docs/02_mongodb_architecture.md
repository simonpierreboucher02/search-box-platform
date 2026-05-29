# MongoDB
## MongoDB Architecture

### High-Level Architecture Overview

The architecture of MongoDB is engineered around the principles of high availability, horizontal scalability, and pluggable storage engines. At the process level, a standard MongoDB deployment consists of one or more `mongod` daemon processes that handle data storage, query execution, and background administrative tasks. In a sharded cluster, the architecture expands to include `mongos` routing processes and dedicated configuration servers (`CSRS`), which collectively present a unified database interface to client applications.

### Pluggable Storage Engine Layer

MongoDB features a pluggable storage engine API, allowing different internal engines to manage how data is written to and read from physical storage. The storage engine is responsible for memory management, data compression, concurrency control, and durability.

#### WiredTiger Storage Engine

WiredTiger is the default and highly optimized storage engine for MongoDB [1]. It is designed to maximize throughput and minimize resource consumption on modern multi-core systems. WiredTiger utilizes a variety of sophisticated techniques to achieve high performance:

* **Document-Level Concurrency**: WiredTiger employs optimistic concurrency control, allowing multiple threads to write to different documents within the same collection simultaneously without blocking. It uses intent locks at the global, database, and collection levels, reserving exclusive locks only for structural operations like dropping collections.
* **Multi-Version Concurrency Control (MVCC)**: At the start of any read or write operation, WiredTiger provides a point-of-time snapshot of the data, ensuring consistent reads without acquiring heavy read locks.
* **Cache Management**: WiredTiger allocates a dedicated cache (by default, the larger of 50% of physical RAM minus 1 GB, or 256 MB) to hold uncompressed data pages. It uses a least-recently-used (LRU) eviction algorithm to manage memory pressure.
* **Compression**: WiredTiger supports block compression for collections (defaulting to Snappy, with options for zlib or zstd) and prefix compression for indexes, significantly reducing the storage footprint on disk.

#### In-Memory Storage Engine

For workloads requiring predictable, ultra-low latency, MongoDB Enterprise offers an In-Memory storage engine. Instead of writing data to non-volatile disk, this engine stores all data and indexes directly in RAM, eliminating disk I/O bottlenecks. While metadata and diagnostic logs are still written to disk, application data is volatile and does not persist across process restarts, making it ideal for transient caching layers or rapid testing environments.

### Query Router and Config Servers

In a distributed sharded cluster, the architecture is decoupled to separate query routing from data storage:

* **`mongos` (Query Router)**: This lightweight, stateless routing process acts as the intermediary between client drivers and the sharded cluster. It receives queries from applications, evaluates the cluster metadata to determine which shards hold the target data, routes the operations accordingly, and merges the results before returning them to the client.
* **Config Servers (CSRS)**: Deployed as a dedicated three-member replica set, configuration servers store the authoritative metadata of the cluster. This metadata includes the routing table, the mapping of shard key ranges (chunks) to specific shards, and authentication configurations. The `mongos` processes cache this metadata locally to ensure rapid query routing.

### Storage Architecture and Journaling

To guarantee data durability while maintaining high performance, MongoDB utilizes a write-ahead logging mechanism known as journaling. When a write operation occurs:

1. The write is applied to the in-memory data pages within the WiredTiger cache.
2. The transaction details are written to the WiredTiger journal, which is a compressed, sequential log file on non-volatile disk.
3. By default, WiredTiger flushes the journal to disk every 100 milliseconds, ensuring that even in the event of an abrupt power failure, the database can reconstruct its state upon reboot.
4. Periodically (by default, every 60 seconds), WiredTiger performs a **checkpoint**, writing all dirty data pages from the cache to the main data files on disk in a consistent state, after which old journal segments are safely reclaimed.

### Concurrency Control and Locking Model

MongoDB employs a multi-granular locking strategy to balance concurrency with data integrity. The database supports four locking modes: Shared (S), Exclusive (X), Intent Shared (IS), and Intent Exclusive (IX).

| Lock Level | Read Operation (S / IS) | Write Operation (X / IX) | Description |
| :--- | :--- | :--- | :--- |
| **Global** | Intent Shared (IS) | Intent Exclusive (IX) | Applied at the instance level to allow concurrent database access. |
| **Database** | Intent Shared (IS) | Intent Exclusive (IX) | Restricts access to a specific database during multi-collection operations. |
| **Collection** | Intent Shared (IS) | Intent Exclusive (IX) | Applied at the collection level; allows concurrent document-level writes. |
| **Document** | None (MVCC) | Exclusive (X) | WiredTiger handles document-level concurrency internally using optimistic lock-free writes. |

This locking hierarchy ensures that while administrative tasks (like dropping a database) acquire exclusive locks that block all other operations, standard CRUD operations run with maximum concurrency, leveraging WiredTiger's lock-free document-level engine.

### References

[1] [WiredTiger Storage Engine](https://www.mongodb.com/docs/manual/core/wiredtiger/) - Official MongoDB manual on WiredTiger internals.
