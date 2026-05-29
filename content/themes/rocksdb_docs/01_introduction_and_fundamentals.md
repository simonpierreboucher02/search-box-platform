# RocksDB
## 1. Introduction and Fundamentals

RocksDB is an **embeddable, persistent key-value store** for fast storage environments, developed and open-sourced by **Meta** (formerly Facebook). It is written in **C++** and is designed to exploit the full potential of high-speed storage such as **flash (SSD)** and **NVMe** drives, while also performing well on spinning disks and in pure RAM. RocksDB began as a **fork of Google's LevelDB** in 2012 and has since grown into one of the most widely deployed storage engines in the industry.

### What RocksDB Is (and Is Not)

RocksDB is a **library**, not a standalone database server. You link it directly into your application process; there is no network protocol, no SQL layer, and no separate daemon. This makes it an **embedded storage engine**: it lives in the same address space as your code and is called via function calls rather than over a socket.

- **It is**: a low-level ordered key-value storage engine based on a **Log-Structured Merge-tree (LSM-tree)**.
- **It is not**: a relational database, a distributed system, or a query engine. There is no SQL, no joins, and no built-in replication or sharding.

Many higher-level systems are *built on top of* RocksDB, including **MySQL (MyRocks)**, **CockroachDB** (historically), **TiKV/TiDB**, **YugabyteDB**, **Kafka Streams**, **Apache Flink** state backends, **Ceph (BlueStore)**, and **ArangoDB**.

### Core Data Model

RocksDB stores **arbitrary byte strings** as both keys and values. It imposes no schema and no type system.

- Keys are **uniquely ordered** using a configurable **comparator** (lexicographic byte order by default).
- The ordering enables efficient **range scans** and **iteration**.
- A single key maps to a single value; writing the same key again **overwrites** the previous value (logically — physically older versions linger until compaction).

| Property            | Description                                          |
|---------------------|------------------------------------------------------|
| Key type            | Arbitrary `byte[]` / `std::string` (`Slice`)         |
| Value type          | Arbitrary `byte[]` / `std::string` (`Slice`)         |
| Ordering            | Sorted by user comparator (byte-wise default)        |
| Persistence         | Durable on disk via SST files + WAL                  |
| Concurrency         | Multiple readers and writers, single process         |
| Transactions        | Optional (pessimistic / optimistic)                  |

### Why an LSM-Tree?

Traditional databases often use **B-trees**, which update data in place. In-place updates cause **random writes**, which were expensive on spinning disks and cause **write amplification** and wear on SSDs. RocksDB instead uses an **LSM-tree**, which:

1. Buffers writes in memory (the **memtable**).
2. Flushes them sequentially to immutable on-disk files (**SST files**).
3. Merges files in the background (**compaction**).

This converts random writes into **sequential writes**, giving very high write throughput. The trade-off is that reads may need to consult several files, and background compaction consumes I/O and CPU. RocksDB lets you tune these trade-offs explicitly.

### The Three Amplification Factors

Every LSM-tree design balances three competing costs. Understanding them is the foundation of all RocksDB tuning:

| Amplification         | Definition                                                       | Hurts        |
|-----------------------|------------------------------------------------------------------|--------------|
| **Write amplification** | Bytes written to disk / bytes written by the user              | SSD lifetime, write throughput |
| **Read amplification**  | Disk reads per logical read (files/blocks consulted)          | Read latency |
| **Space amplification** | Bytes on disk / bytes of live data                            | Disk cost    |

You cannot minimize all three simultaneously; tuning is about choosing the right balance for your workload. This is sometimes called the **RUM conjecture** (Read, Update, Memory).

### A Minimal C++ Example

```cpp
#include <rocksdb/db.h>
#include <iostream>

int main() {
  rocksdb::DB* db;
  rocksdb::Options options;
  options.create_if_missing = true;   // create the DB if it does not exist

  rocksdb::Status s = rocksdb::DB::Open(options, "/tmp/mydb", &db);
  if (!s.ok()) {
    std::cerr << "Open failed: " << s.ToString() << std::endl;
    return 1;
  }

  // Put a key-value pair
  s = db->Put(rocksdb::WriteOptions(), "hello", "world");

  // Read it back
  std::string value;
  s = db->Get(rocksdb::ReadOptions(), "hello", &value);
  if (s.ok()) std::cout << "hello -> " << value << std::endl;

  delete db;   // closes the database
  return 0;
}
```

Note the **`rocksdb::Status`** object: nearly every RocksDB call returns one, and idiomatic code always checks `s.ok()`. RocksDB does not throw exceptions for normal error handling in the C++ API.

### Key Concepts Glossary

- **Slice**: a lightweight, non-owning `(pointer, length)` view over bytes. Used for keys and values to avoid copies.
- **Memtable**: in-memory write buffer (default: a skip list).
- **WAL (Write-Ahead Log)**: on-disk log that guarantees durability before data is flushed.
- **SST (Sorted String Table)**: immutable, sorted on-disk data file.
- **Compaction**: background process that merges SST files and discards obsolete data.
- **Column Family**: an independent, named key space within a single DB sharing one WAL.
- **Snapshot**: a consistent, point-in-time read view of the database.

### When to Use RocksDB

**Good fits:**
- Write-heavy or mixed workloads needing high throughput.
- Applications wanting an embedded engine without a server process.
- Systems building their own storage/replication layer on top.
- State stores for stream processing, caches with persistence, metadata stores.

**Poor fits:**
- You need SQL, ad-hoc queries, or relational integrity out of the box.
- You need built-in clustering/replication/failover (build it yourself or use a system that wraps RocksDB).
- Tiny datasets where a simpler library (e.g., SQLite) is easier to operate.

### Licensing and Ecosystem

RocksDB is dual-licensed under **Apache 2.0** and **GPLv2**, making it freely usable in commercial products. It has official **C, C++, and Java (RocksJava)** APIs, plus mature third-party bindings for **Python, Go, Rust, Node.js**, and more. Active forks and derivatives include **Speedb** and **RocksDB-Cloud**.

### Key Takeaways

- RocksDB is an **embedded, persistent, ordered key-value store** built on an **LSM-tree**, forked from LevelDB by Meta.
- It is a **library** linked into your process — no server, no SQL, no built-in distribution.
- Keys and values are **arbitrary bytes**, stored in **sorted order** for efficient range scans.
- The LSM-tree turns **random writes into sequential writes** for high write throughput.
- All tuning revolves around balancing **write, read, and space amplification**.
- Almost every API call returns a **`Status`**; always check `s.ok()`.
- RocksDB powers many production systems (MyRocks, TiKV, Kafka Streams, Flink, Ceph).
