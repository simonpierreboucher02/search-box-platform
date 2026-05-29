# LevelDB
## 1. Introduction & Fundamentals

LevelDB is a fast, lightweight, **embedded key-value storage library** written in C++ by Jeff Dean and Sanjay Ghemawat at Google. It provides an ordered mapping from string **keys** to string **values**, persisted to the local filesystem. It is not a server, not a relational database, and not a distributed system. It is a library you link directly into your process.

### What LevelDB Is

LevelDB stores arbitrary byte arrays for both keys and values. Keys are kept **sorted** according to a user-supplied **comparator** (lexicographic by default). The storage engine is built on a **Log-Structured Merge tree (LSM tree)**, which makes it write-optimized: incoming writes are batched in memory and flushed sequentially to disk, avoiding expensive in-place random updates.

The library is small (the core is a few thousand lines of C++) and has minimal dependencies. It powers the **IndexedDB** backend in Chromium, the original storage layer of **Bitcoin Core** (chainstate), and is the ancestor of Facebook's **RocksDB**.

### Core Characteristics

| Property | Behavior |
|---|---|
| Data model | Ordered `bytes -> bytes` map |
| Ordering | Sorted by comparator (default: byte-wise lexicographic) |
| Storage | LSM tree on local filesystem |
| Concurrency | One **process** at a time (OS file lock); threads share one `DB` object |
| Transactions | Atomic batches via `WriteBatch`; no multi-statement transactions |
| Consistency | Single-node; **snapshots** provide point-in-time reads |
| Compression | **Snappy** by default (per-block); also Zstd in recent builds |
| Network | None — purely in-process |

### A Minimal Example

```cpp
#include <cassert>
#include <iostream>
#include "leveldb/db.h"

int main() {
  leveldb::DB* db;
  leveldb::Options options;
  options.create_if_missing = true;

  leveldb::Status status = leveldb::DB::Open(options, "/tmp/demodb", &db);
  assert(status.ok());

  status = db->Put(leveldb::WriteOptions(), "name", "leveldb");
  assert(status.ok());

  std::string value;
  status = db->Get(leveldb::ReadOptions(), "name", &value);
  assert(status.ok());
  std::cout << "name = " << value << std::endl;   // name = leveldb

  delete db;   // closes the database and releases the lock
  return 0;
}
```

A LevelDB database is identified by a **filesystem directory name**. Opening creates (or reuses) that directory; all data files live inside it.

### Key Terminology

- **MemTable** — an in-memory sorted structure (a skip list) that absorbs recent writes.
- **SSTable (Sorted String Table)** — an immutable, sorted on-disk file of key/value entries. Files use the `.ldb` extension (older versions used `.sst`).
- **Write-Ahead Log (WAL)** — a `.log` file that records every write before it is applied, for crash recovery.
- **Compaction** — the background process that merges SSTables, discards overwritten/deleted entries, and pushes data down the level hierarchy.
- **Slice** — a lightweight `(pointer, length)` view over a byte buffer, used throughout the API to avoid copies.
- **Status** — the return type that reports success or a specific error.

### When LevelDB Fits

LevelDB is an excellent choice when you need:

- A persistent, ordered key-value store **inside a single application process**.
- High write throughput with reasonable read performance.
- Range scans and prefix iteration over sorted keys.
- A dependency-light embedded engine with no operational overhead (no daemon, no config server).

### When LevelDB Does Not Fit

- You need **multiple processes** writing to the same dataset concurrently — LevelDB locks the directory to one process.
- You need a **network-accessible** database, replication, or sharding out of the box.
- You need rich queries (secondary indexes, SQL, joins) — LevelDB only knows keys and values.
- You need multi-key ACID transactions spanning many operations with rollback semantics.

### Design Philosophy

LevelDB trades a small, focused feature set for **simplicity and predictable performance**. Every write becomes a sequential disk append plus an in-memory insert. Reads check memory first, then progressively older on-disk levels. The cost of keeping data sorted is paid lazily in the background via compaction, rather than eagerly on each write. Understanding this trade-off is the foundation for everything else in this knowledge base.

### Key Takeaways

- LevelDB is an **embedded, in-process** ordered key-value library built on an **LSM tree**.
- Keys and values are arbitrary byte arrays; keys are kept sorted by a comparator.
- A database is a directory; only **one process** may open it at a time.
- It is write-optimized: writes batch in memory and flush sequentially to immutable SSTables.
- It is the foundation for Chromium IndexedDB, Bitcoin Core, and RocksDB.
- Choose it for embedded, single-node, ordered storage — not for networked, multi-process, or richly-queried workloads.
